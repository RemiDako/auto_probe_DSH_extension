import json

from fastapi.testclient import TestClient
import httpx
from pydantic import ValidationError
import pytest

from bridge import pc_api, pi_api
from bridge.models import PAD_SELECTION_PATH, PadSelection
from bridge.settings import PcSettings, PiSettings

SETTINGS = PcSettings.from_env({"BRIDGE_PI_BASE_URL": "http://192.168.1.42:8766"})
SELECTION = {"pad_id": "U1-焊盘 1", "x_mm": 12.25, "y_mm": -7}


def test_pc_forwards_pad_selection_once_to_fixed_pi_route():
    upstream = httpx.ASGITransport(app=pi_api.create_app(PiSettings()))
    requests = []

    class TrackingTransport(httpx.AsyncBaseTransport):
        async def handle_async_request(self, request):
            requests.append((request.method, request.url.path, request.url.query, json.loads(await request.aread())))
            return await upstream.handle_async_request(request)

    with TestClient(pc_api.create_app(SETTINGS, transport=TrackingTransport())) as client:
        assert client.get(PAD_SELECTION_PATH).status_code == 405
        response = client.post(f"{PAD_SELECTION_PATH}?x_mm=999", json=SELECTION)
        assert response.status_code == 200
        assert response.json() == {**SELECTION, "received": True}
    assert requests == [("POST", PAD_SELECTION_PATH, b"", SELECTION)]


@pytest.mark.parametrize("patch", [
    {"pad_id": ""}, {"pad_id": " "}, {"pad_id": "a" * 129}, {"pad_id": "U1\n2"},
    {"pad_id": "U1\u007f2"}, {"pad_id": "U1\u202e2"}, {"pad_id": 1},
    {"x_mm": "12.25"}, {"y_mm": True}, {"x_mm": 1_000_000.1}, {"y_mm": -1_000_001},
    {"extra": True}, {"received": True},
])
@pytest.mark.parametrize("role", ["pi", "pc"])
def test_rejects_invalid_selection_without_forwarding(role, patch):
    def never_forward(_request):
        pytest.fail("Invalid pad selection was sent to Pi")

    app = (pi_api.create_app(PiSettings()) if role == "pi" else
           pc_api.create_app(SETTINGS, transport=httpx.MockTransport(never_forward)))
    with TestClient(app) as client:
        assert client.post(PAD_SELECTION_PATH, json={**SELECTION, **patch}).status_code == 422


@pytest.mark.parametrize("coordinate", [float("inf"), float("-inf"), float("nan"), 1e999])
def test_rejects_non_finite_coordinate(coordinate):
    with pytest.raises(ValidationError):
        PadSelection(pad_id="U1-1", x_mm=coordinate, y_mm=0)


@pytest.mark.parametrize("outcome, expected", [
    ("missing", 502), ("redirect", 502), ("bad_format", 502), ("mismatched", 502),
    ("numeric_received", 502), ("rejected", 502), ("timeout", 504),
])
def test_pc_rejects_unsuccessful_or_mismatched_receipts_without_retry(outcome, expected):
    calls = 0

    def reply(request):
        nonlocal calls
        calls += 1
        assert request.url.path == PAD_SELECTION_PATH and request.method == "POST"
        if outcome == "timeout":
            raise httpx.ReadTimeout("stub", request=request)
        if outcome == "redirect":
            return httpx.Response(307, headers={"Location": "/another-path"})
        if outcome == "missing":
            return httpx.Response(404)
        if outcome == "bad_format":
            return httpx.Response(200, text="OK")
        if outcome == "mismatched":
            return httpx.Response(200, json={**SELECTION, "x_mm": 100, "received": True})
        return httpx.Response(200, json={**SELECTION, "received": 1 if outcome == "numeric_received" else False})

    with TestClient(pc_api.create_app(SETTINGS, transport=httpx.MockTransport(reply))) as client:
        response = client.post(PAD_SELECTION_PATH, json=SELECTION)
        assert response.status_code == expected
        assert "received" not in response.json()
    assert calls == 1


def test_pc_reports_unconfigured_upstream(monkeypatch):
    monkeypatch.delenv("BRIDGE_PI_BASE_URL", raising=False)
    with TestClient(pc_api.create_app()) as client:
        assert client.post(PAD_SELECTION_PATH, json=SELECTION).status_code == 424
