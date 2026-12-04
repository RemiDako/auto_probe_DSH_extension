"""Raw JSON client for the autoprobe-device protocol on the Pi FastAPI."""

from __future__ import annotations

import asyncio
import httpx

from .pi_client import UpstreamError
from .settings import UpstreamSettings

#: autoprobe itself allows a waveform answer of a few MB; keep the same ceiling.
MAX_DEVICE_RESPONSE_BYTES = 32 * 1024 * 1024
DEFAULT_DEVICE_TIMEOUT_SECONDS = 8.0


def open_device_client(
    settings: UpstreamSettings,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> httpx.AsyncClient:
    return httpx.AsyncClient(
        base_url=settings.base_url,
        headers={
            "Accept": "application/json",
            "Accept-Encoding": "identity",
        },
        timeout=DEFAULT_DEVICE_TIMEOUT_SECONDS,
        trust_env=False,
        follow_redirects=False,
        transport=transport,
    )


class PiDeviceClient:
    """Pass-through client for ``/status``, ``/jobs``, ``/estop`` and friends."""

    def __init__(self, client: httpx.AsyncClient, timeout: float = DEFAULT_DEVICE_TIMEOUT_SECONDS) -> None:
        self._client = client
        self._timeout = timeout

    async def request(self, method: str, path: str, body: dict | None = None) -> tuple[int, str, bytes]:
        async def fetch() -> tuple[int, str, bytes]:
            kwargs = {"json": body} if body is not None else {}
            async with self._client.stream(method, path, **kwargs) as response:
                buffer = bytearray()
                async for chunk in response.aiter_bytes():
                    if len(buffer) + len(chunk) > MAX_DEVICE_RESPONSE_BYTES:
                        raise UpstreamError(502, "Pi device response exceeded the size limit")
                    buffer.extend(chunk)
                return response.status_code, response.headers.get("content-type", ""), bytes(buffer)

        # A refused/timed-out connect means the request never reached the Pi, so
        # a short retry is safe even for POST /jobs. Read timeouts and broken
        # responses are not retried: the request may already have been applied.
        for attempt in range(3):
            try:
                return await asyncio.wait_for(fetch(), timeout=self._timeout)
            except (httpx.ConnectError, httpx.ConnectTimeout):
                if attempt == 2:
                    raise UpstreamError(502, "Could not reach the Pi device API") from None
                await asyncio.sleep(0.35 * (attempt + 1))
            except (asyncio.TimeoutError, httpx.TimeoutException):
                raise UpstreamError(504, "Pi device request timed out") from None
            except httpx.RequestError:
                raise UpstreamError(502, "Could not reach the Pi device API") from None
        raise UpstreamError(502, "Could not reach the Pi device API")
