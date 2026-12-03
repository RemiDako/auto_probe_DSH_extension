"""Select a Pi Wi-Fi address at startup without opening a wildcard listener."""

import argparse
from ipaddress import IPv4Address, IPv4Network
import json
from pathlib import Path
import subprocess
import sys

from .pi_api import create_app

_PRIVATE = tuple(map(IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))


def select_address(links, wireless, interface=None):
    candidates = set()
    for link in links:
        name = link["ifname"]
        if (interface is not None and name != interface) or not wireless(name):
            continue
        for item in link.get("addr_info", []):
            if item.get("family") != "inet" or item.get("scope") != "global" or item.get("deprecated"):
                continue
            address = IPv4Address(item["local"])
            if any(address in network for network in _PRIVATE):
                candidates.add((name, str(address)))
    if not candidates:
        raise ValueError("No private IPv4 on the Wi-Fi interface. Connect the Pi to Wi-Fi and retry.")
    if len(candidates) != 1:
        names = ", ".join(sorted({name for name, _ in candidates}))
        raise ValueError(f"Multiple Wi-Fi IPv4 addresses found ({names}). Select a Wi-Fi interface with --interface and ensure it has only one private IPv4 address.")
    return candidates.pop()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--interface", help="Select a Wi-Fi interface by name if more than one has an IPv4 address")
    args = parser.parse_args(argv)

    try:
        links = json.loads(subprocess.check_output(
            ["ip", "-j", "-4", "address", "show", "up", "scope", "global"], text=True, timeout=5
        ))
        def wireless(name):
            path = Path("/sys/class/net") / name
            return (path / "wireless").is_dir() or (path / "phy80211").exists()
        name, address = select_address(links, wireless, args.interface)
        app = create_app()
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as exc:
        print(f"Pi HTTP startup failed: {exc}", file=sys.stderr)
        return 2

    import uvicorn

    print(f"Pi HTTP API on {name}: http://{address}:8766", flush=True)
    uvicorn.run(app, host=address, port=8766, workers=1, access_log=False)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
