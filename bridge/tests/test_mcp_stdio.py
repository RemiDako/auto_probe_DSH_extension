"""Exercise MCP through the real loopback PC FastAPI and a Pi HTTP stub."""

import asyncio
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import socket
import sys
from threading import Event, Thread

import anyio
import httpx
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.shared.memory import create_connected_server_and_client_session
import pytest
import uvicorn

from bridge.mcp_server import create_server, pc_port_from_env
from bridge.models import PING_PATH
from bridge.pc_api import create_app
from bridge.settings import PcSettings, UpstreamSettings

STATUS = {"hostname": "test-pi", "model": "Raspberry Pi 5", "uptime_seconds": 10.5}
LED = {"available": True, "writable": True, "on": False}
PING = {"value": "PI_PONG"}
READ_TOOLS = {"get_status": STATUS, "get_led": LED, "ping": PING}


@contextmanager
def run_pc_api(app):
    ready = Event()

    class Server(uvicorn.Server):
        async def startup(self, sockets=None):
            await super().startup(sockets=sockets)
            ready.set()

    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
        server = Server(uvicorn.Config(app, log_level="error", ws="none", timeout_graceful_shutdown=2))
        thread = Thread(target=server.run, kwargs={"sockets": [listener]}, daemon=True)
        thread.start()
        try:
            assert ready.wait(timeout=5) and server.started, "PC FastAPI did not start"
            yield port
        finally:
            server.should_exit = True
            thread.join(timeout=5)
            assert not thread.is_alive(), "PC FastAPI did not shut down"


async def verify_read_tools(session):
    tools = {tool.name: tool for tool in (await session.list_tools()).tools}
    assert tools.keys() == READ_TOOLS.keys()
    for name, want in READ_TOOLS.items():
        assert tools[name].annotations.readOnlyHint is True
        assert tools[name].inputSchema.get("properties", {}) == {}
        assert set(tools[name].outputSchema["properties"]) == want.keys()
        result = await session.call_tool(name)
        assert not result.isError
        assert result.structuredContent == want
    assert (await session.call_tool("set_led", {"on": True})).isError


@pytest.mark.parametrize("transport", ["memory", "stdio"])
def test_lists_and_calls_only_read_tools(transport, monkeypatch):
    monkeypatch.setenv("BRIDGE_PC_INSTANCE", "real-pc-bridge-test-instance")
    requests = []
    pc_requests = []

    class PiStub(BaseHTTPRequestHandler):
        def do_GET(self):
            requests.append((self.command, self.path, self.headers.get("Authorization")))
            data = {"/api/v1/status": STATUS, "/api/v1/led": LED, PING_PATH: PING}.get(self.path)
            if data is None:
                self.send_error(404)
                return
            body = json.dumps(data).encode("ascii")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_args):
            pass

    async def client(port: int):
        env = {
            "BRIDGE_PC_PORT": str(port),
            "BRIDGE_PC_INSTANCE": "real-pc-bridge-test-instance",
            # Deliberately unreachable; only the PC API has the stub's address.
            "BRIDGE_PI_BASE_URL": "http://127.0.0.1:1",
        }
        with anyio.fail_after(15):
            if transport == "memory":
                server = create_server(pc_port_from_env(env))
                async with create_connected_server_and_client_session(server) as session:
                    await verify_read_tools(session)
                return
            params = StdioServerParameters(
                command=sys.executable,
                args=["-m", "bridge.mcp_server"],
                cwd=str(Path(__file__).resolve().parents[2]),
                env=env,
            )
            async with stdio_client(params) as (read, write):
                async with ClientSession(read, write) as session:
                    await session.initialize()
                    await verify_read_tools(session)

    with ThreadingHTTPServer(("127.0.0.1", 0), PiStub) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            app = create_app(PcSettings(UpstreamSettings(f"http://127.0.0.1:{server.server_port}")))

            @app.middleware("http")
            async def track_request(request, call_next):
                pc_requests.append((request.method, request.url.path))
                return await call_next(request)

            with run_pc_api(app) as port:
                asyncio.run(client(port))
        finally:
            server.shutdown()
            thread.join(timeout=5)
    assert pc_requests == [("GET", "/api/v1/status"), ("GET", "/api/v1/led"), ("GET", PING_PATH)]
    assert requests == [(method, path, None) for method, path in pc_requests]


async def verify_tool_error(port: int, message: str, tool_name: str = "get_status"):
    with anyio.fail_after(15):
        async with create_connected_server_and_client_session(create_server(port)) as session:
            assert {tool.name for tool in (await session.list_tools()).tools} == READ_TOOLS.keys()
            result = await session.call_tool(tool_name)
            assert result.isError
            assert any(message in getattr(block, "text", "") for block in result.content)


def test_parallel_tool_discovery_still_works_when_pc_bridge_is_down():
    with socket.socket() as unavailable:
        unavailable.bind(("127.0.0.1", 0))
        asyncio.run(verify_tool_error(unavailable.getsockname()[1], "Could not reach the local PC bridge"))


@pytest.mark.parametrize("actual_instance", [None, "wrong-instance"])
def test_rejects_missing_or_wrong_bridge_instance(monkeypatch, actual_instance):
    monkeypatch.setenv("BRIDGE_PC_INSTANCE", "expected-instance")
    app = create_app(PcSettings(UpstreamSettings("http://127.0.0.1:1")))

    @app.middleware("http")
    async def set_instance(_request, _call_next):
        from fastapi.responses import JSONResponse

        headers = {} if actual_instance is None else {"X-DSH-Pi-Bridge-Instance": actual_instance}
        return JSONResponse(STATUS, headers=headers)

    with run_pc_api(app) as port:
        asyncio.run(verify_tool_error(port, "local PC bridge instance is unavailable"))


@pytest.mark.parametrize("failure, message", [
    (httpx.ConnectError, "HTTP 502"),
    (httpx.ReadTimeout, "HTTP 504"),
])
def test_pi_error_is_distinct_from_local_bridge_unreachable(failure, message):
    def fail(_request):
        raise failure("stubbed Pi failure")

    app = create_app(PcSettings(UpstreamSettings("http://127.0.0.1:1")), transport=httpx.MockTransport(fail))
    with run_pc_api(app) as port:
        asyncio.run(verify_tool_error(port, message))
        asyncio.run(verify_tool_error(port, message, "ping"))


def test_missing_pi_wifi_configuration_is_reported(monkeypatch):
    monkeypatch.delenv("BRIDGE_PI_BASE_URL", raising=False)
    with run_pc_api(create_app()) as port:
        asyncio.run(verify_tool_error(port, "DSH Raspberry Pi sidebar"))


def test_pc_port_defaults_and_accepts_override():
    assert pc_port_from_env({}) == 8765
    assert pc_port_from_env({"BRIDGE_PC_PORT": "10001"}) == 10001


@pytest.mark.parametrize("port", ["0", "65536", "http://127.0.0.1:1", "1.5"])
def test_pc_port_rejects_invalid_values(port):
    with pytest.raises(ValueError, match="BRIDGE_PC_PORT"):
        pc_port_from_env({"BRIDGE_PC_PORT": port})
