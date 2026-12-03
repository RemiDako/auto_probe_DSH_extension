"""Fail-closed, role-specific environment configuration."""

from collections.abc import Mapping
from dataclasses import dataclass
import ipaddress
import math
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

_LAN_NETWORKS = tuple(map(ipaddress.IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))
_SYSFS_PATH = re.compile(r"/sys/class/leds/[^/]+/brightness")


@dataclass(frozen=True)
class UpstreamSettings:
    base_url: str
    timeout_seconds: float = 3.0

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "UpstreamSettings":
        env = os.environ if env is None else env
        raw_url = env.get("BRIDGE_PI_BASE_URL", "").strip()
        try:
            if not re.fullmatch(r"http://[0-9.]+:[0-9]+/?", raw_url, re.ASCII):
                raise ValueError
            parts = urlsplit(raw_url)
            address = ipaddress.IPv4Address(parts.hostname or "")
            port = parts.port
            if not port or not (address.is_loopback or any(address in net for net in _LAN_NETWORKS)):
                raise ValueError
        except ValueError:
            raise ValueError(
                "Set BRIDGE_PI_BASE_URL to http://<Pi Wi-Fi private IPv4>:<port> "
                "(loopback is allowed for local tests; no path, credentials, query or fragment)"
            ) from None
        try:
            timeout = float(env.get("BRIDGE_TIMEOUT_SECONDS", "3"))
            if not math.isfinite(timeout) or not 0 < timeout <= 30:
                raise ValueError
        except ValueError:
            raise ValueError("BRIDGE_TIMEOUT_SECONDS must be between 0 (exclusive) and 30") from None
        return cls(f"http://{address}:{port}", timeout)


@dataclass(frozen=True)
class PcSettings:
    upstream: UpstreamSettings

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "PcSettings":
        return cls(UpstreamSettings.from_env(env))


@dataclass(frozen=True)
class PiSettings:
    led_mode: str = "disabled"
    led_path: Path | None = None
    allow_led_write: bool = False

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> "PiSettings":
        env = os.environ if env is None else env
        mode = env.get("BRIDGE_LED_MODE", "disabled")
        if mode not in {"disabled", "sysfs", "mock"}:
            raise ValueError("BRIDGE_LED_MODE must be disabled, sysfs, or mock")
        raw_path = env.get("BRIDGE_LED_PATH", "")
        if mode == "sysfs":
            if (
                not _SYSFS_PATH.fullmatch(raw_path)
                or raw_path.split("/")[-2] in {".", ".."}
                or any(ord(char) < 32 or ord(char) == 127 for char in raw_path)
            ):
                raise ValueError("BRIDGE_LED_PATH must be /sys/class/leds/<name>/brightness")
        elif raw_path:
            raise ValueError("BRIDGE_LED_PATH is only valid in sysfs mode")
        write = env.get("BRIDGE_LED_ALLOW_WRITE", "false")
        if write not in {"true", "false"}:
            raise ValueError("BRIDGE_LED_ALLOW_WRITE must be true or false")
        if write == "true" and mode == "disabled":
            raise ValueError("BRIDGE_LED_ALLOW_WRITE=true requires sysfs or mock mode")
        return cls(mode, Path(raw_path) if raw_path else None, write == "true")
