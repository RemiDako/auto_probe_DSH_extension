import asyncio
from pathlib import Path

from fastapi.testclient import TestClient
import httpx
import pytest

from bridge import pc_api, pi_api
from bridge.models import PING_PATH, Status
from bridge.settings import PcSettings, PiSettings, UpstreamSettings

LAN_ENV = {"BRIDGE_PI_BASE_URL": "http://192.168.1.42:8766"}
UPSTREAM_DETAIL = "internal-upstream-test-detail"
STATUS = {"hostname": "test-pi", "model": "Raspberry Pi 5", "uptime_seconds": 5.25}


def mock_pi(*, writable: bool):
    return pi_api.create_app(
        PiSettings("mock", allow_led_write=writable),
        status_reader=lambda: Status(**STATUS),
    )


def test_pi_health_status_and_led_require_no_token():
    with TestClient(mock_pi(writable=True)) as client:
        assert client.get("/health").json() == {"ok": True}
        assert client.get("/api/v1/status").json() == STATUS
        malformed = {"Content-Type": "application/json"}
        assert client.put("/api/v1/led", headers=malformed, content="{").status_code == 422
        assert client.get("/api/v1/led").json() == {"available": True, "writable": True, "on": False}
        for on in (True, False):
            response = client.put("/api/v1/led", json={"on": on})
            assert response.status_code == 200
            assert response.json()["on"] is on
            assert client.get("/api/v1/led").json()["on"] is on
        assert client.get("/docs").status_code == 404


@pytest.mark.parametrize("bad", [{}, {"on": 1}, {"on": "true"}, {"on": None}, {"on": True, "path": "/tmp/test"}])
def test_led_requires_only_a_strict_boolean(bad):
    with TestClient(mock_pi(writable=True)) as client:
        assert client.put("/api/v1/led", json=bad).status_code == 422
        assert client.get("/api/v1/led").json()["on"] is False


def test_default_and_read_only_led_modes():
    with TestClient(pi_api.create_app(PiSettings.from_env({}))) as client:
        assert client.get("/api/v1/led").json() == {"available": False, "writable": False, "on": None}
        assert client.put("/api/v1/led", json={"on": True}).status_code == 409
    with TestClient(mock_pi(writable=False)) as client:
        assert client.get("/api/v1/led").json()["writable"] is False
        assert client.put("/api/v1/led", json={"on": True}).status_code == 403


def test_sysfs_backend_reads_and_writes_only_on_opt_in(monkeypatch):
    brightness = Path("/sys/class/leds/test-led/brightness")
    values = {}

    def read(path, *, encoding):
        assert path == brightness and encoding == "ascii"
        if path not in values:
            raise FileNotFoundError(path)
        return values[path]

    def write(path, value, *, encoding):
        assert path == brightness and encoding == "ascii"
        values[path] = value

    def access(path, mode):
        assert path == brightness and mode == pi_api.os.W_OK
        return True

    monkeypatch.setattr(Path, "read_text", read)
    monkeypatch.setattr(Path, "write_text", write)
    monkeypatch.setattr(pi_api.os, "access", access)
    with TestClient(pi_api.create_app(PiSettings("sysfs", brightness, True))) as client:
        assert client.get("/api/v1/led").json()["available"] is False
        assert client.put("/api/v1/led", json={"on": True}).status_code == 409
    values[brightness] = "0\n"
    with TestClient(pi_api.create_app(PiSettings("sysfs", brightness))) as client:
        assert client.get("/api/v1/led").json()["writable"] is False
        assert client.put("/api/v1/led", json={"on": True}).status_code == 403
        assert values[brightness] == "0\n"
    with TestClient(pi_api.create_app(PiSettings("sysfs", brightness, True))) as client:
        assert client.put("/api/v1/led", json={"on": True}).json()["on"] is True
        assert values[brightness] == "1\n"


def test_pc_routes_through_pi_without_tokens():
    upstream = httpx.ASGITransport(app=mock_pi(writable=True))
    with TestClient(pc_api.create_app(PcSettings.from_env(LAN_ENV), transport=upstream)) as client:
        assert client.get("/health").json() == {"ok": True}
        assert client.get("/api/v1/status").json() == STATUS
        assert client.put("/api/v1/led", json={"on": "true"}).status_code == 422
        assert client.put("/api/v1/led", json={"on": True}).json()["on"] is True
        assert client.get("/api/v1/led").json()["on"] is True
        assert client.get("/api/v1/proxy").status_code == 404


def test_pi_and_pc_ping_use_fixed_read_only_route():
    requests = []
    upstream = httpx.ASGITransport(app=mock_pi(writable=False))

    class TrackingTransport(httpx.AsyncBaseTransport):
        async def handle_async_request(self, request):
            requests.append((request.method, request.url.path, request.url.query))
            return await upstream.handle_async_request(request)

    with TestClient(pc_api.create_app(PcSettings.from_env(LAN_ENV), transport=TrackingTransport())) as client:
        response = client.get(PING_PATH + "?value=ignored")
        assert response.status_code == 200
        assert response.json() == {"value": "PI_PONG"}
        assert client.post(PING_PATH).status_code == 405
    assert requests == [("GET", PING_PATH, b"")]


@pytest.mark.parametrize("failure, expected", [
    ("offline", 502), ("timeout", 504), ("missing", 502), ("invalid", 502), ("extra", 502),
])
def test_pc_ping_never_synthesizes_success(failure, expected):
    def respond(request):
        assert request.method == "GET" and request.url.path == PING_PATH
        if failure == "offline":
            raise httpx.ConnectError("offline", request=request)
        if failure == "timeout":
            raise httpx.ReadTimeout("timeout", request=request)
        if failure == "missing":
            return httpx.Response(404, json={"detail": "not found"})
        if failure == "extra":
            return httpx.Response(200, json={"value": "PI_PONG", "extra": True})
        return httpx.Response(200, json={"value": "WRONG"})

    with TestClient(pc_api.create_app(PcSettings.from_env(LAN_ENV), transport=httpx.MockTransport(respond))) as client:
        response = client.get(PING_PATH)
        assert response.status_code == expected
        assert "value" not in response.json()


def test_pc_fixed_route_without_auth_and_no_redirects():
    requests = []

    def respond(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(307, headers={"Location": "http://127.0.0.1:54504/other"})

    transport = httpx.MockTransport(respond)
    with TestClient(pc_api.create_app(PcSettings.from_env(LAN_ENV), transport=transport)) as client:
        assert client.get("/health").json() == {"ok": True}
        assert requests == []
        assert client.get("/api/v1/status?url=http://foo").status_code == 502
    assert [(request.method, str(request.url)) for request in requests] == [
        ("GET", LAN_ENV["BRIDGE_PI_BASE_URL"] + "/api/v1/status")
    ]
    assert "authorization" not in requests[0].headers


@pytest.mark.parametrize("status", [403, 409, 503])
def test_pc_surfaces_known_write_failures_without_upstream_details(status):
    transport = httpx.MockTransport(lambda _: httpx.Response(status, json={"detail": UPSTREAM_DETAIL}))
    with TestClient(pc_api.create_app(PcSettings.from_env(LAN_ENV), transport=transport)) as client:
        response = client.put("/api/v1/led", json={"on": True})
        assert response.status_code == status
        assert UPSTREAM_DETAIL not in response.text
        assert client.get("/api/v1/led").status_code == 502


@pytest.mark.parametrize("failure,expected", [
    ("timeout", 504), ("network", 502), ("validation", 502), ("unexpected_status", 502), ("size", 502),
])
def test_pc_handles_upstream_failures(failure, expected):
    async def respond(request: httpx.Request) -> httpx.Response:
        if failure == "timeout":
            await asyncio.sleep(1)
        if failure == "network":
            raise httpx.ConnectError(UPSTREAM_DETAIL, request=request)
        if failure == "unexpected_status":
            return httpx.Response(500, json={"detail": UPSTREAM_DETAIL})
        if failure == "size":
            return httpx.Response(200, json={"hostname": "a" * 16_384})
        return httpx.Response(200, json={**STATUS, "uptime_seconds": "bad"})

    settings = PcSettings.from_env({**LAN_ENV, "BRIDGE_TIMEOUT_SECONDS": "0.05"})
    with TestClient(pc_api.create_app(settings, transport=httpx.MockTransport(respond))) as client:
        response = client.get("/api/v1/status")
        assert response.status_code == expected
        assert UPSTREAM_DETAIL not in response.text


@pytest.mark.parametrize("url", [
    "", "https://192.168.7.2:8766", "http://example.net:8766", "http://192.168.7.2",
    "http://192.168.7.2:8766/other", "http://192.168.7.2:8766?x=1", "http://192.168.7.2:8766#x",
    "http://x@192.168.7.2:8766", "http://192.168.7.2:99999", "http://0.0.0.0:8766",
    "http://8.8.8.8:8766", "http://169.254.1.2:8766", "http://100.64.0.1:8766",
])
def test_upstream_url_validation(url):
    with pytest.raises(ValueError, match="BRIDGE_PI_BASE_URL"):
        UpstreamSettings.from_env({"BRIDGE_PI_BASE_URL": url})


@pytest.mark.parametrize("timeout", ["0", "-1", "nan", "inf", "30.1", "bad"])
def test_upstream_timeout_validation(timeout):
    with pytest.raises(ValueError, match="BRIDGE_TIMEOUT_SECONDS"):
        UpstreamSettings.from_env({**LAN_ENV, "BRIDGE_TIMEOUT_SECONDS": timeout})


def test_wifi_configuration_and_unconfigured_bridge(monkeypatch):
    assert PcSettings.from_env(LAN_ENV).upstream.base_url == LAN_ENV["BRIDGE_PI_BASE_URL"]
    assert PiSettings.from_env({}) == PiSettings()
    with pytest.raises(ValueError, match="BRIDGE_PI_BASE_URL"):
        UpstreamSettings.from_env({})
    monkeypatch.delenv("BRIDGE_PI_BASE_URL", raising=False)
    with TestClient(pc_api.create_app()) as client:
        assert client.get("/health").json() == {"ok": True}
        for response in (client.get("/api/v1/status"), client.get("/api/v1/led"), client.put("/api/v1/led", json={"on": True})):
            assert response.status_code == 424
            assert "BRIDGE_PI_BASE_URL" in response.json()["detail"]


def test_sysfs_configuration_is_fail_closed():
    with pytest.raises(ValueError, match="BRIDGE_LED_PATH"):
        PiSettings.from_env({"BRIDGE_LED_MODE": "sysfs", "BRIDGE_LED_PATH": "/tmp/brightness"})
    with pytest.raises(ValueError, match="BRIDGE_LED_ALLOW_WRITE"):
        PiSettings.from_env({"BRIDGE_LED_ALLOW_WRITE": "true"})
