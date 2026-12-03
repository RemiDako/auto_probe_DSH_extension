"""PC loopback HTTP API for the DSH Host."""

from contextlib import asynccontextmanager
import os
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request, Response
import httpx

from .http_api import api_app
from .models import HEALTH_PATH, LED_PATH, PING_PATH, STATUS_PATH, Health, LedState, LedUpdate, Ping, Status
from .pi_client import PiClient, UpstreamError, open_client
from .settings import PcSettings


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
        async with open_client(settings.upstream, transport=transport) as client:
            app.state.pi = PiClient(client, settings.upstream.timeout_seconds)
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
