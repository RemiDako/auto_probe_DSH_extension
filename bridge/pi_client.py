"""Fixed-route HTTP client shared by the PC API and read-only MCP server."""

import asyncio
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from .models import (
    LED_PATH, PAD_SELECTION_PATH, PING_PATH, STATUS_PATH,
    LedState, LedUpdate, PadSelection, PadSelectionReceipt, Ping, Status,
)
from .settings import UpstreamSettings

_MAX_RESPONSE_BYTES = 16 * 1024
Document = TypeVar("Document", bound=BaseModel)

_WRITE_ERRORS = {
    403: "Pi LED writes are disabled or not permitted",
    409: "Pi LED is disabled or unavailable",
    503: "Pi could not apply the LED setting",
}


class UpstreamError(Exception):
    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def open_client(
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
        timeout=settings.timeout_seconds,
        trust_env=False,
        follow_redirects=False,
        transport=transport,
    )


class PiClient:
    def __init__(self, client: httpx.AsyncClient, timeout_seconds: float) -> None:
        self._client = client
        self._deadline = timeout_seconds

    async def _request(
        self, method: str, path: str, model: type[Document], body: BaseModel | None = None,
        *, status_errors: dict[int, str] | None = None,
    ) -> Document:
        async def fetch() -> Document:
            kwargs = {"json": body.model_dump()} if body is not None else {}
            async with self._client.stream(method, path, **kwargs) as response:
                if response.status_code != 200:
                    if status_errors and response.status_code in status_errors:
                        raise UpstreamError(response.status_code, status_errors[response.status_code])
                    raise UpstreamError(502, "Pi returned an unexpected HTTP status")
                if (
                    response.headers.get("content-type", "").partition(";")[0].strip().lower()
                    != "application/json"
                    or response.headers.get("content-encoding", "identity").lower() != "identity"
                ):
                    raise UpstreamError(502, "Pi returned an unexpected response format")
                buffer = bytearray()
                async for chunk in response.aiter_bytes():
                    if len(buffer) + len(chunk) > _MAX_RESPONSE_BYTES:
                        raise UpstreamError(502, "Pi response exceeded the size limit")
                    buffer.extend(chunk)
                return model.model_validate_json(buffer)

        try:
            return await asyncio.wait_for(fetch(), timeout=self._deadline)
        except (asyncio.TimeoutError, httpx.TimeoutException):
            raise UpstreamError(504, "Pi request timed out") from None
        except httpx.RequestError:
            raise UpstreamError(502, "Could not reach the Pi API") from None
        except ValidationError:
            raise UpstreamError(502, "Pi returned an invalid API response") from None

    async def ping(self) -> Ping:
        return await self._request("GET", PING_PATH, Ping)

    async def status(self) -> Status:
        return await self._request("GET", STATUS_PATH, Status)

    async def led(self) -> LedState:
        return await self._request("GET", LED_PATH, LedState)

    async def set_led(self, update: LedUpdate) -> LedState:
        return await self._request("PUT", LED_PATH, LedState, update, status_errors=_WRITE_ERRORS)

    async def select_pad(self, selection: PadSelection) -> PadSelectionReceipt:
        receipt = await self._request("POST", PAD_SELECTION_PATH, PadSelectionReceipt, selection)
        if (receipt.pad_id, receipt.x_mm, receipt.y_mm) != (selection.pad_id, selection.x_mm, selection.y_mm):
            raise UpstreamError(502, "Pi acknowledged a different pad selection")
        return receipt
