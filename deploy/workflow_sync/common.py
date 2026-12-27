import json
import os
import urllib.request
from pathlib import Path

CONFIG_DIR = Path(os.environ.get("CONFIG_DIR", "/etc/alpham-vm"))
HERMES_HOME = Path(os.environ.get("HERMES_HOME", "/home/hermes/.hermes"))
TIMEOUT_SECONDS = 15


def read_env(name):
    lines = (CONFIG_DIR / name).read_text().splitlines()
    pairs = (line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    return {key.strip(): value.strip() for key, value in pairs if value.strip()}


def request(url, token, body=None):
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json", "User-Agent": "alpham-vm"}
    data = None if body is None else json.dumps(body).encode()
    with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=TIMEOUT_SECONDS) as response:
        return response.read()
