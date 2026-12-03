import json

import pytest
import uvicorn

from bridge import pi_wifi


def link(name, *addresses):
    return {"ifname": name, "addr_info": [
        {"family": "inet", "scope": "global", "local": address} for address in addresses
    ]}


def test_startup_binds_only_wifi_ipv4(monkeypatch):
    links = [link("eth0", "10.10.103.40"), link("wlan0", "10.10.103.50")]
    monkeypatch.setattr(pi_wifi.subprocess, "check_output", lambda *args, **kwargs: json.dumps(links))
    monkeypatch.setattr(pi_wifi.Path, "is_dir", lambda self: self.as_posix().endswith("wlan0/wireless"))
    monkeypatch.setattr(pi_wifi.Path, "exists", lambda self: False)
    config = {}
    monkeypatch.setattr(uvicorn, "run", lambda app, **options: config.update(options))
    assert pi_wifi.main([]) == 0
    assert config["host"] == "10.10.103.50"
    assert config["port"] == 8766


def test_only_private_wifi_address_is_eligible():
    links = [link("eth0", "192.168.1.10"), link("wlan0", "169.254.1.10", "8.8.8.8")]
    with pytest.raises(ValueError, match="No private IPv4"):
        pi_wifi.select_address(links, lambda name: name == "wlan0")


def test_ambiguous_address_requires_selection():
    links = [link("wlan0", "192.168.1.10"), link("wlan1", "172.16.0.4")]
    with pytest.raises(ValueError, match="Multiple Wi-Fi IPv4"):
        pi_wifi.select_address(links, lambda _: True)
    assert pi_wifi.select_address(links, lambda _: True, "wlan1") == ("wlan1", "172.16.0.4")
    with pytest.raises(ValueError, match="Multiple Wi-Fi IPv4"):
        pi_wifi.select_address([link("wlan0", "192.168.1.10", "192.168.1.11")], lambda _: True, "wlan0")
