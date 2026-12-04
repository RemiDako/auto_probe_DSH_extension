"""Autoprobe device protocol routes hosted by the Pi FastAPI process.

The Pi does not drive a motion mechanism yet. A device job is accepted, its
target coordinates are stored, and the job is reported ``done`` with the
received coordinates. This lets autoprobe use its normal device protocol while
the actual kinematics/measurement implementation is still a separate concern.
"""

from __future__ import annotations

import logging
import math
import re
import threading
import time
from typing import Any

from fastapi import APIRouter, Body
from fastapi.responses import JSONResponse

DEVICE_PROTOCOL = "autoprobe-device/1"
_MEASUREMENTS = ("dc_voltage", "waveform", "frequency", "continuity", "uart", "i2c", "spi")
_JOB_ID = re.compile(r"[A-Za-z0-9_.:-]{1,64}\Z")
_MAX_JOBS = 200
_log = logging.getLogger("bridge.device")


class DeviceRequestError(Exception):
    """A device-protocol error that is safe to return to autoprobe."""

    def __init__(self, status_code: int, code: str, message: str, retryable: bool = False) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.retryable = retryable

    def response(self) -> JSONResponse:
        return JSONResponse(
            status_code=self.status_code,
            content={"error": {"code": self.code, "message": self.message, "retryable": self.retryable}},
        )


def device_error(status_code: int, code: str, message: str, retryable: bool = False) -> JSONResponse:
    return DeviceRequestError(status_code, code, message, retryable).response()


def _number(value: Any, what: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise DeviceRequestError(400, "bad_request", f"{what} must be a finite number")
    number = float(value)
    if not math.isfinite(number) or not -1_000_000 <= number <= 1_000_000:
        raise DeviceRequestError(400, "bad_request", f"{what} must be a finite number within ±1,000,000 mm")
    return number


def _targets(spec: dict) -> list[dict]:
    channels = spec.get("channels")
    if not isinstance(channels, list) or not channels:
        raise DeviceRequestError(400, "bad_request", "channels must be a non-empty list")
    targets: list[dict] = []
    for index, channel in enumerate(channels):
        if not isinstance(channel, dict):
            raise DeviceRequestError(400, "bad_request", f"channels[{index}] must be an object")
        x = _number(channel.get("x_mm"), f"channels[{index}].x_mm")
        y = _number(channel.get("y_mm"), f"channels[{index}].y_mm")
        targets.append({
            "role": str(channel.get("role") or ""),
            "via": str(channel.get("via") or ""),
            "net": str(channel.get("net") or ""),
            "ref": str(channel.get("ref") or ""),
            "pin": str(channel.get("pin") or ""),
            "x_mm": x,
            "y_mm": y,
            "side": str(channel.get("side") or ""),
        })
    return targets


class DeviceStub:
    """In-memory, no-motion device protocol implementation."""

    def __init__(self) -> None:
        self._jobs: dict[str, dict] = {}
        self._order: list[str] = []
        self._cancelled_unseen: set[str] = set()
        self._estop = False
        self._lock = threading.Lock()

    def status(self) -> dict:
        with self._lock:
            return {
                "protocol": DEVICE_PROTOCOL,
                "name": "pi-fastapi-device",
                "simulated": True,
                "state": "estop" if self._estop else "idle",
                "board_registered": True,
                "probes": [
                    {"id": "probe", "type": "flying"},
                    {"id": "clip:1", "type": "clip"},
                    {"id": "clip:2", "type": "clip"},
                ],
                "measurements": list(_MEASUREMENTS),
            }

    def submit(self, spec: Any) -> dict:
        if not isinstance(spec, dict):
            raise DeviceRequestError(400, "bad_request", "job spec must be a JSON object")
        if spec.get("protocol") not in (None, DEVICE_PROTOCOL):
            raise DeviceRequestError(400, "bad_request", f"protocol must be {DEVICE_PROTOCOL}")
        job_id = spec.get("job_id")
        if not isinstance(job_id, str) or not _JOB_ID.fullmatch(job_id):
            raise DeviceRequestError(400, "bad_request", "job_id must be 1-64 safe characters")
        targets = _targets(spec)
        with self._lock:
            if self._estop:
                raise DeviceRequestError(409, "estop", "device is in emergency stop; reset it first")
            if job_id in self._jobs:
                raise DeviceRequestError(409, "duplicate_job", "a job with this job_id already exists")
            if job_id in self._cancelled_unseen:
                raise DeviceRequestError(409, "cancelled", "this job_id was cancelled before it arrived")
            self._jobs[job_id] = {
                "id": job_id,
                "created": time.time(),
                "targets": targets,
            }
            self._order.append(job_id)
            while len(self._order) > _MAX_JOBS:
                old = self._order.pop(0)
                self._jobs.pop(old, None)
        _log.info("device job %s received targets: %s", job_id, targets)
        return {"job_id": job_id, "state": "queued"}

    def job(self, job_id: str) -> dict:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                raise DeviceRequestError(404, "unknown_job", f"unknown job: {job_id}")
            return self._report(job)

    def cancel(self, job_id: str) -> dict:
        with self._lock:
            job = self._jobs.get(job_id)
            if job is None:
                self._cancelled_unseen.add(job_id)
                raise DeviceRequestError(404, "unknown_job", f"unknown job: {job_id}")
            return self._report(job)

    def estop(self) -> dict:
        with self._lock:
            self._estop = True
        return self.status()

    def reset(self) -> dict:
        with self._lock:
            self._estop = False
        return self.status()

    @staticmethod
    def _report(job: dict) -> dict:
        targets = job["targets"]
        result = {
            "simulated": True,
            "received": True,
            "coordinates": targets,
            "note": "Target coordinates received by the Pi FastAPI device stub; motion is not implemented.",
        }
        return {
            "job_id": job["id"],
            "state": "done",
            "progress": [{"t": 0.0, "state": "done", "message": "目标坐标已接收"}],
            "result": result,
        }


def create_device_router(device: DeviceStub | None = None) -> APIRouter:
    stub = device or DeviceStub()
    router = APIRouter()

    def guarded(call):
        try:
            return call()
        except DeviceRequestError as exc:
            return exc.response()

    @router.get("/status")
    def status() -> dict:
        return stub.status()

    @router.post("/jobs")
    def submit(spec: dict = Body(...)):
        return guarded(lambda: stub.submit(spec))

    @router.get("/jobs/{job_id}")
    def job(job_id: str):
        return guarded(lambda: stub.job(job_id))

    @router.post("/jobs/{job_id}/cancel")
    def cancel(job_id: str):
        return guarded(lambda: stub.cancel(job_id))

    @router.post("/estop")
    def estop() -> dict:
        return stub.estop()

    @router.post("/reset")
    def reset() -> dict:
        return stub.reset()

    return router
