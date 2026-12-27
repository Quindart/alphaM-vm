#!/usr/bin/env python3
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

CONFIG_DIR = Path(os.environ.get("CONFIG_DIR", "/etc/alpham-vm"))
TOKEN_FILE = Path(os.environ.get("GITHUB_TOKEN_FILE", "/var/lib/hermes-github/token"))
HERMES_CONFIG_FILE = Path(os.environ.get("HERMES_CONFIG_FILE", "/home/hermes/.hermes/config.yaml"))
GITHUB_API_URL = os.environ.get("GITHUB_API_URL", "https://api.github.com")
SLACK_NAMES = ["SLACK_FEEDBACK_BOT_TOKEN", "SLACK_FEEDBACK_CHANNEL_ID"]
SECRET_NAME = re.compile(r"TOKEN|SECRET|KEY$|\.pem$")
PULL_LIMIT = 30
TIMEOUT_SECONDS = 15


def read_env(name):
    lines = (CONFIG_DIR / name).read_text().splitlines()
    pairs = (line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    return {key.strip(): value.strip() for key, value in pairs if value.strip()}


def read_model():
    try:
        text = HERMES_CONFIG_FILE.read_text()
    except OSError:
        return {}
    block = re.search(r"^model:\n((?:[ \t]+.*\n?)+)", text, re.M)
    pairs = re.findall(r"^\s+(provider|default):\s*(\S+)", block.group(1), re.M) if block else []
    return {f"model.{key}": value for key, value in pairs}


def settings():
    app = read_env("app.env")
    slack = {name: app[name] for name in SLACK_NAMES if name in app}
    hermes = read_env("hermes.env")
    hermes.pop("FEEDBACK_API_URL", None)
    pem = {"github-app.pem": (CONFIG_DIR / "github-app.pem").read_text().strip()}
    phases = {
        "notified": slack,
        "fix": {**read_model(), **hermes},
        "checks": {**read_env("github-app.env"), **pem},
        "deploy": read_env("deployer.env"),
        "result": slack,
    }
    return [
        {"phase": phase, "name": name, "value": value, "secret": bool(SECRET_NAME.search(name))}
        for phase, values in phases.items()
        for name, value in values.items()
    ]


def request(url, token, body=None):
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json", "User-Agent": "alpham-vm"}
    data = None if body is None else json.dumps(body).encode()
    with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=TIMEOUT_SECONDS) as response:
        return response.read()


def state_of(run):
    if run is None:
        return None
    if run["status"] != "completed":
        return "running"
    return {"success": "success", "cancelled": None}.get(run["conclusion"], "failure")


def pulls():
    repo = read_env("github-app.env")["GITHUB_REPO"]
    token = TOKEN_FILE.read_text().strip()

    def get(path):
        return json.loads(request(f"{GITHUB_API_URL}/repos/{repo}/{path}", token))

    found = get(f"pulls?state=all&base=main&sort=updated&direction=desc&per_page={PULL_LIMIT}")
    runs = get("actions/runs?per_page=100")["workflow_runs"]
    ci = [run for run in runs if run["path"].endswith("/ci.yml")]
    releases = [run for run in runs if run["path"].endswith("/release.yml")]

    latest = {}
    for pull in found:
        branch = re.fullmatch(r"fix/FB-([1-9]\d{0,8})", pull["head"]["ref"])
        source = pull["head"]["repo"] or {}
        if not branch or source.get("full_name", "").lower() != repo.lower():
            continue
        feedback_id = int(branch.group(1))
        if feedback_id not in latest or pull["number"] > latest[feedback_id]["number"]:
            latest[feedback_id] = pull

    result = []
    for feedback_id, pull in latest.items():
        merged_at = pull["merged_at"]
        check = next((run for run in ci if run["head_sha"] == pull["head"]["sha"]), None)
        release = next((run for run in releases if merged_at and run["created_at"] >= merged_at), None)
        result.append({
            "feedbackId": feedback_id,
            "number": pull["number"],
            "url": pull["html_url"],
            "state": "merged" if merged_at else pull["state"],
            "ci": state_of(check),
            "build": state_of(release),
        })
    return result


def main():
    snapshot = {"settings": settings(), "pulls": None}
    try:
        snapshot["pulls"] = pulls()
    except (OSError, ValueError, KeyError) as error:
        print(f"Không đọc được GitHub: {type(error).__name__}: {error}", file=sys.stderr)
    deployer = read_env("deployer.env")
    request(f"{deployer['APP_URL']}/internal/workflow-snapshots", deployer["INTERNAL_DEPLOYER_TOKEN"], snapshot)


if __name__ == "__main__":
    main()
