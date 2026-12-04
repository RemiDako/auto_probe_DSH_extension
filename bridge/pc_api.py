"""PC loopback HTTP API for the DSH Host."""

from contextlib import asynccontextmanager
import os
import re
from typing import Annotated

from fastapi import Body, Depends, FastAPI, HTTPException, Request, Response
import httpx

from .device_api import device_error
from .device_client import PiDeviceClient, open_device_client
from .http_api import api_app
from .models import (
    HEALTH_PATH, LED_PATH, PAD_SELECTION_PATH, PING_PATH, STATUS_PATH,
    Health, LedState, LedUpdate, PadSelection, PadSelectionReceipt, Ping, Status,
)
from .pi_client import PiClient, UpstreamError, open_client
from .settings import PcSettings

_JOB_ID = re.compile(r"[A-Za-z0-9_.:-]{1,64}\Z")


def create_app(
    settings: PcSettings | None = None,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    configuration_error = None
    if settings is None:
        try:
            settings = PcSettings.from_env()
        except ValueError as exc:
            configuration_error = str(exc)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if settings is None:
            yield
            return
        async with open_client(settings.upstream, transport=transport) as client, \
                open_device_client(settings.upstream, transport=transport) as device_http:
            app.state.pi = PiClient(client, settings.upstream.timeout_seconds)
            app.state.device = PiDeviceClient(device_http)
            yield

    app = api_app("PC Raspberry Pi LAN bridge", lifespan=lifespan)
    instance = os.environ.get("BRIDGE_PC_INSTANCE")
    if instance:
        @app.middleware("http")
        async def identify_instance(request: Request, call_next) -> Response:
            response = await call_next(request)
            response.headers["X-DSH-Pi-Bridge-Instance"] = instance
            return response

    async def pi_client(request: Request) -> PiClient:
        if configuration_error is not None:
            raise HTTPException(424, configuration_error)
        return request.app.state.pi

    @app.get(HEALTH_PATH, response_model=Health)
    def health() -> Health:
        return Health(ok=True)

    @app.get(PING_PATH, response_model=Ping)
    async def ping(pi: Annotated[PiClient, Depends(pi_client)]) -> Ping:
        try:
            return await pi.ping()
        except UpstreamError as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    @app.get(STATUS_PATH, response_model=Status)
    async def status(pi: Annotated[PiClient, Depends(pi_client)]) -> Status:
        try:
            return await pi.status()
        except UpstreamError as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    @app.get(LED_PATH, response_model=LedState)
    async def get_led(pi: Annotated[PiClient, Depends(pi_client)]) -> LedState:
        try:
            return await pi.led()
        except UpstreamError as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    @app.put(LED_PATH, response_model=LedState)
    async def put_led(update: LedUpdate, pi: Annotated[PiClient, Depends(pi_client)]) -> LedState:
        try:
            return await pi.set_led(update)
        except UpstreamError as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    @app.post(PAD_SELECTION_PATH, response_model=PadSelectionReceipt)
    async def select_pad(selection: PadSelection, pi: Annotated[PiClient, Depends(pi_client)]) -> PadSelectionReceipt:
        try:
            return await pi.select_pad(selection)
        except UpstreamError as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    # ---------------------------------------------------------- device relay
    # autoprobe points its --device at this loopback process. These fixed root
    # routes forward the autoprobe-device/1 protocol to the Pi FastAPI, which
    # hosts the same protocol in its own process.
    def device_client(request: Request) -> PiDeviceClient | None:
        return getattr(request.app.state, "device", None)

    async def proxy_device(
        device: PiDeviceClient | None, method: str, path: str, body: dict | None = None,
    ) -> Response:
        if configuration_error is not None or device is None:
            return device_error(
                424, "pi_not_configured", configuration_error or "Pi device upstream is not configured",
            )
        try:
            status_code, content_type, raw = await device.request(method, path, body)
        except UpstreamError as exc:
            code = "device_timeout" if exc.status_code == 504 else "device_unreachable"
            return device_error(exc.status_code, code, exc.detail, True)
        if content_type.partition(";")[0].strip().lower() != "application/json":
            return device_error(502, "device_protocol", "Pi device API returned a non-JSON response", True)
        return Response(content=raw, status_code=status_code, media_type="application/json")

    @app.get("/status")
    async def device_status(device: PiDeviceClient | None = Depends(device_client)) -> Response:
        return await proxy_device(device, "GET", "/status")

    @app.post("/jobs")
    async def device_submit(
        spec: dict = Body(...), device: PiDeviceClient | None = Depends(device_client),
    ) -> Response:
        return await proxy_device(device, "POST", "/jobs", spec)

    @app.get("/jobs/{job_id}")
    async def device_job(
        job_id: str, device: PiDeviceClient | None = Depends(device_client),
    ) -> Response:
        if not _JOB_ID.fullmatch(job_id):
            return device_error(404, "unknown_job", f"unknown job: {job_id}")
        return await proxy_device(device, "GET", f"/jobs/{job_id}")

    @app.post("/jobs/{job_id}/cancel")
    async def device_cancel(
        job_id: str, device: PiDeviceClient | None = Depends(device_client),
    ) -> Response:
        if not _JOB_ID.fullmatch(job_id):
            return device_error(404, "unknown_job", f"unknown job: {job_id}")
        return await proxy_device(device, "POST", f"/jobs/{job_id}/cancel")

    @app.post("/estop")
    async def device_estop(device: PiDeviceClient | None = Depends(device_client)) -> Response:
        return await proxy_device(device, "POST", "/estop")

    @app.post("/reset")
    async def device_reset(device: PiDeviceClient | None = Depends(device_client)) -> Response:
        return await proxy_device(device, "POST", "/reset")

    return app


def main() -> int:
    import uvicorn

    try:
        port = int(os.environ.get("BRIDGE_PC_PORT", "8765"))
        if not 1 <= port <= 65535:
            raise ValueError("BRIDGE_PC_PORT must be between 1 and 65535")
        app = create_app()
    except ValueError as exc:
        import sys

        print(f"PC FastAPI configuration error: {exc}", file=sys.stderr)
        return 2
    uvicorn.run(app, host="127.0.0.1", port=port, workers=1, access_log=False)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
