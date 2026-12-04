"""Pi-side HTTP API. This process has no MCP or proxy responsibilities."""

from collections.abc import Callable
from dataclasses import dataclass
import os
from pathlib import Path
import platform
import socket
import threading
import time
from typing import Protocol

from fastapi import FastAPI, HTTPException

from .device_api import create_device_router
from .http_api import api_app
from .models import (
    HEALTH_PATH, LED_PATH, PAD_SELECTION_PATH, PING_PATH, STATUS_PATH,
    Health, LedState, LedUpdate, PadSelection, PadSelectionReceipt, Ping, Status,
)
from .settings import PiSettings


@dataclass(frozen=True)
class LedFailure(Exception):
    status_code: int
    detail: str


class LedBackend(Protocol):
    def read(self) -> LedState: ...
    def update(self, on: bool) -> LedState: ...


def _unavailable() -> LedState:
    return LedState(available=False, writable=False, on=None)


class DisabledLed:
    def read(self) -> LedState:
        return _unavailable()

    def update(self, on: bool) -> LedState:
        raise LedFailure(409, "LED is disabled")


class MockLed:
    def __init__(self, allow_write: bool) -> None:
        self._allow_write = allow_write
        self._on = False
        self._lock = threading.Lock()

    def _state(self) -> LedState:
        return LedState(available=True, writable=self._allow_write, on=self._on)

    def read(self) -> LedState:
        with self._lock:
            return self._state()

    def update(self, on: bool) -> LedState:
        if not self._allow_write:
            raise LedFailure(403, "LED writes are disabled")
        with self._lock:
            self._on = on
            return self._state()


class SysfsLed:
    def __init__(self, brightness: Path, allow_write: bool) -> None:
        self._brightness = brightness
        self._allow_write = allow_write
        self._lock = threading.Lock()

    def _read(self) -> LedState:
        try:
            value = int(self._brightness.read_text(encoding="ascii").strip())
            if value < 0:
                return _unavailable()
        except (OSError, ValueError):
            return _unavailable()
        return LedState(
            available=True,
            writable=self._allow_write and os.access(self._brightness, os.W_OK),
            on=value > 0,
        )

    def read(self) -> LedState:
        with self._lock:
            return self._read()

    def update(self, on: bool) -> LedState:
        if not self._allow_write:
            raise LedFailure(403, "LED writes are disabled")
        with self._lock:
            state = self._read()
            if not state.available:
                raise LedFailure(409, "LED is unavailable")
            if not state.writable:
                raise LedFailure(403, "LED is not writable by the Pi service")
            try:
                self._brightness.write_text("1\n" if on else "0\n", encoding="ascii")
            except PermissionError:
                raise LedFailure(403, "LED is not writable by the Pi service") from None
            except OSError:
                raise LedFailure(503, "LED write failed") from None
            state = self._read()
            if not state.available or state.on != on:
                raise LedFailure(503, "LED did not report the requested state")
            return state


def _led_from_settings(settings: PiSettings) -> LedBackend:
    if settings.led_mode == "sysfs" and settings.led_path is not None:
        return SysfsLed(settings.led_path, settings.allow_led_write)
    if settings.led_mode == "mock":
        return MockLed(settings.allow_led_write)
    return DisabledLed()


def read_status() -> Status:
    for path in (Path("/proc/device-tree/model"), Path("/sys/firmware/devicetree/base/model")):
        try:
            model = path.read_bytes().rstrip(b"\x00").decode("utf-8", "replace").strip()
        except OSError:
            continue
        if model:
            break
    else:
        model = platform.machine() or "unknown"
    try:
        uptime_seconds = float(Path("/proc/uptime").read_text(encoding="ascii").split()[0])
    except (OSError, ValueError, IndexError):
        uptime_seconds = time.clock_gettime(time.CLOCK_BOOTTIME) if hasattr(time, "CLOCK_BOOTTIME") else time.monotonic()
    return Status(hostname=socket.gethostname() or "unknown", model=model, uptime_seconds=uptime_seconds)


def create_app(
    settings: PiSettings | None = None,
    *,
    status_reader: Callable[[], Status] = read_status,
) -> FastAPI:
    settings = settings if settings is not None else PiSettings.from_env()
    led = _led_from_settings(settings)
    app = api_app("Pi USB bridge API")

    @app.get(HEALTH_PATH, response_model=Health)
    def health() -> Health:
        return Health(ok=True)

    @app.get(PING_PATH, response_model=Ping)
    def ping() -> Ping:
        return Ping(value="PI_PONG")

    @app.get(STATUS_PATH, response_model=Status)
    def status() -> Status:
        return status_reader()

    @app.get(LED_PATH, response_model=LedState)
    def get_led() -> LedState:
        return led.read()

    @app.put(LED_PATH, response_model=LedState)
    def put_led(update: LedUpdate) -> LedState:
        try:
            return led.update(update.on)
        except LedFailure as exc:
            raise HTTPException(exc.status_code, exc.detail) from None

    @app.post(PAD_SELECTION_PATH, response_model=PadSelectionReceipt)
    def select_pad(selection: PadSelection) -> PadSelectionReceipt:
        return PadSelectionReceipt(received=True, **selection.model_dump())

    # autoprobe-device/1 lives in this same process and port, next to the
    # bridge routes. It currently only records the target coordinates.
    app.include_router(create_device_router())

    return app
