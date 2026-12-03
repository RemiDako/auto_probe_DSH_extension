"""Read-only PC MCP server backed by the local FastAPI bridge."""

import asyncio
from collections.abc import Mapping
from contextlib import asynccontextmanager
import os
import sys
from typing import TypeVar

import httpx
from mcp.server.fastmcp import Context, FastMCP
from mcp.server.fastmcp.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import BaseModel, ValidationError

from .models import LED_PATH, PING_PATH, STATUS_PATH, LedState, Ping, Status

_LOCAL_TIMEOUT_SECONDS = 11.0
_MAX_RESPONSE_BYTES = 16 * 1024
_INSTANCE_HEADER = "X-DSH-Pi-Bridge-Instance"
Document = TypeVar("Document", bound=BaseModel)


def pc_port_from_env(env: Mapping[str, str] | None = None) -> int:
    env = os.environ if env is None else env
    raw_port = env.get("BRIDGE_PC_PORT") or "8765"
    if (
        not (raw_port.isascii() and raw_port.isdecimal() and len(raw_port) <= 5)
        or not 1 <= int(raw_port) <= 65535
    ):
        raise ValueError("BRIDGE_PC_PORT must be an integer between 1 and 65535")
    return int(raw_port)


async def _read_bridge(
    client: httpx.AsyncClient, path: str, model: type[Document], expected_instance: str | None,
) -> Document:
    try:
        async with asyncio.timeout(_LOCAL_TIMEOUT_SECONDS), client.stream("GET", path) as response:
            if expected_instance and response.headers.get(_INSTANCE_HEADER) != expected_instance:
                raise ToolError("The local PC bridge instance is unavailable or has changed.")
            if response.status_code == 424:
                raise ToolError("Check the Pi Wi-Fi address in the DSH Raspberry Pi sidebar and the PC bridge timeout setting.")
            if response.status_code == 502:
                raise ToolError("The PC bridge could not reach the Pi API or received an invalid response (HTTP 502).")
            if response.status_code == 504:
                raise ToolError("The PC bridge timed out waiting for the Pi API (HTTP 504).")
            if response.status_code != 200:
                raise ToolError(f"The PC bridge returned an unexpected HTTP status ({response.status_code}).")
            if (
                response.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/json"
                or response.headers.get("content-encoding", "identity").lower() != "identity"
            ):
                raise ToolError("The PC bridge returned an unexpected response format.")
            body = bytearray()
            async for chunk in response.aiter_bytes():
                if len(body) + len(chunk) > _MAX_RESPONSE_BYTES:
                    raise ToolError("The PC bridge response exceeded the size limit.")
                body.extend(chunk)
            return model.model_validate_json(body)
    except (TimeoutError, httpx.TimeoutException):
        raise ToolError("Timed out waiting for the local PC bridge.") from None
    except httpx.RequestError:
        raise ToolError("Could not reach the local PC bridge. Check that PC FastAPI is running.") from None
    except ValidationError:
        raise ToolError("The PC bridge returned an invalid API response.") from None


def create_server(port: int | None = None) -> FastMCP:
    port = pc_port_from_env() if port is None else port
    expected_instance = os.environ.get("BRIDGE_PC_INSTANCE")
    if type(port) is not int or not 1 <= port <= 65535:
        raise ValueError("PC bridge port must be an integer between 1 and 65535")

    @asynccontextmanager
    async def lifespan(_server: FastMCP):
        # Opening the client does not contact FastAPI; tool discovery works offline.
        async with httpx.AsyncClient(
            base_url=f"http://127.0.0.1:{port}",
            headers={"Accept": "application/json", "Accept-Encoding": "identity"},
            timeout=_LOCAL_TIMEOUT_SECONDS,
            trust_env=False,
            follow_redirects=False,
        ) as client:
            yield client

    server = FastMCP("pi5-usb-bridge", lifespan=lifespan)
    read_only = ToolAnnotations(
        readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False
    )

    @server.tool(annotations=read_only)
    async def get_status(ctx: Context) -> Status:
        """Read the configured Pi's hostname, hardware model and system uptime in seconds."""
        return await _read_bridge(ctx.request_context.lifespan_context, STATUS_PATH, Status, expected_instance)

    @server.tool(annotations=read_only)
    async def get_led(ctx: Context) -> LedState:
        """Read LED availability and current state. This tool cannot change the LED."""
        return await _read_bridge(ctx.request_context.lifespan_context, LED_PATH, LedState, expected_instance)

    @server.tool(annotations=read_only)
    async def ping(ctx: Context) -> Ping:
        """Check the configured Pi's API through the PC bridge and read its PI_PONG reply."""
        return await _read_bridge(ctx.request_context.lifespan_context, PING_PATH, Ping, expected_instance)

    return server


def main() -> int:
    try:
        server = create_server()
    except ValueError as exc:
        print(f"Bridge MCP configuration error: {exc}", file=sys.stderr)
        return 2
    server.run(transport="stdio")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
