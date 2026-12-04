import asyncio

import httpx
from fastapi.testclient import TestClient

from bridge import pc_api, pi_api
from bridge.device_api import DEVICE_PROTOCOL
from bridge.device_client import PiDeviceClient
from bridge.settings import PcSettings, PiSettings

SETTINGS = PcSettings.from_env({"BRIDGE_PI_BASE_URL": "http://192.168.1.42:8766"})
JOB_ID = "abc123def456"
JOB = {
    "protocol": DEVICE_PROTOCOL,
    "job_id": JOB_ID,
    "board": {"name": "demo", "thickness_mm": 1.6, "side_up": "top", "bbox_mm": [0, 0, 10, 10]},
    "measurement": {"type": "dc_voltage", "params": {"samples": 16}},
    "channels": [{
        "role": "signal", "via": "probe", "net": "3V3", "ref": "P1", "pin": "40",
        "x_mm": 1.25, "y_mm": 2.5, "side": "top", "pad_size_mm": [1, 1], "pad_angle_deg": 0,
    }],
}


def test_pi_fastapi_hosts_device_status_in_same_process():
    with TestClient(pi_api.create_app(PiSettings())) as client:
        response = client.get("/status")
        assert response.status_code == 200
        body = response.json()
        assert body["protocol"] == DEVICE_PROTOCOL
        assert body["state"] == "idle"
        assert body["simulated"] is True
        assert body["probes"][0] == {"id": "probe", "type": "flying"}
        assert "dc_voltage" in body["measurements"]
        # The existing bridge route is still present and separate.
        assert client.get("/health").json() == {"ok": True}


def test_pi_device_receives_and_reports_target_coordinates():
    with TestClient(pi_api.create_app(PiSettings())) as client:
        submitted = client.post("/jobs", json=JOB)
        assert submitted.status_code == 200
        assert submitted.json() == {"job_id": JOB_ID, "state": "queued"}

        report = client.get(f"/jobs/{JOB_ID}")
        assert report.status_code == 200
        body = report.json()
        assert body["job_id"] == JOB_ID
        assert body["state"] == "done"
        target = body["result"]["coordinates"][0]
        assert (target["ref"], target["pin"], target["x_mm"], target["y_mm"]) == ("P1", "40", 1.25, 2.5)
        assert body["result"]["received"] is True
        assert body["result"]["simulated"] is True

        cancelled = client.post(f"/jobs/{JOB_ID}/cancel")
        assert cancelled.status_code == 200
        assert cancelled.json()["state"] == "done"


def test_pi_device_estop_refuses_jobs_until_reset():
    with TestClient(pi_api.create_app(PiSettings())) as client:
        stopped = client.post("/estop")
        assert stopped.status_code == 200
        assert stopped.json()["state"] == "estop"
        refused = client.post("/jobs", json={**JOB, "job_id": "deadbeef0001"})
        assert refused.status_code == 409
        assert refused.json()["error"]["code"] == "estop"
        assert client.post("/reset").json()["state"] == "idle"
        assert client.post("/jobs", json={**JOB, "job_id": "deadbeef0002"}).status_code == 200


def test_pi_device_errors_use_the_autoprobe_device_shape():
    with TestClient(pi_api.create_app(PiSettings())) as client:
        missing = client.get("/jobs/deadbeef9999")
        assert missing.status_code == 404
        assert missing.json()["error"]["code"] == "unknown_job"
        bad = client.post("/jobs", json={**JOB, "channels": [{"ref": "P1", "pin": "1", "x_mm": 1}]})
        assert bad.status_code == 400
        assert bad.json()["error"]["code"] == "bad_request"
        duplicate = client.post("/jobs", json=JOB)
        assert duplicate.status_code == 200
        again = client.post("/jobs", json=JOB)
        assert again.status_code == 409
        assert again.json()["error"]["code"] == "duplicate_job"


def test_pc_fastapi_relays_device_protocol_to_pi():
    upstream = httpx.ASGITransport(app=pi_api.create_app(PiSettings()))
    with TestClient(pc_api.create_app(SETTINGS, transport=upstream)) as client:
        status = client.get("/status")
        assert status.status_code == 200
        assert status.json()["protocol"] == DEVICE_PROTOCOL

        submitted = client.post("/jobs", json=JOB)
        assert submitted.status_code == 200
        assert submitted.json() == {"job_id": JOB_ID, "state": "queued"}

        report = client.get(f"/jobs/{JOB_ID}")
        assert report.status_code == 200
        assert report.json()["result"]["coordinates"][0]["x_mm"] == 1.25

        assert client.post(f"/jobs/{JOB_ID}/cancel").status_code == 200
        assert client.post("/estop").json()["state"] == "estop"
        assert client.post("/reset").json()["state"] == "idle"

        bad = client.post("/jobs", json={**JOB, "channels": []})
        assert bad.status_code == 400
        assert bad.json()["error"]["code"] == "bad_request"


def test_pc_device_relay_is_unconfigured_without_pi_url():
    with TestClient(pc_api.create_app()) as client:
        response = client.get("/status")
        assert response.status_code == 424
        assert response.json()["error"]["code"] == "pi_not_configured"


def test_device_client_retries_a_refused_connection():
    calls = 0

    def handler(request):
        nonlocal calls
        calls += 1
        if calls < 3:
            raise httpx.ConnectError("not listening yet", request=request)
        return httpx.Response(200, json={"ok": True}, headers={"content-type": "application/json"})

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler), base_url="http://pi.test") as client:
            return await PiDeviceClient(client).request("GET", "/status")

    status, content_type, body = asyncio.run(run())
    assert status == 200
    assert content_type == "application/json"
    assert body == b'{"ok":true}'
    assert calls == 3
