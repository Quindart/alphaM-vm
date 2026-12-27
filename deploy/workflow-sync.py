#!/usr/bin/env python3
import hashlib
import json
import os
import re
import shutil
import socket
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

CONFIG_DIR = Path(os.environ.get("CONFIG_DIR", "/etc/alpham-vm"))
TOKEN_FILE = Path(os.environ.get("GITHUB_TOKEN_FILE", "/var/lib/hermes-github/token"))
HERMES_HOME = Path(os.environ.get("HERMES_HOME", "/home/hermes/.hermes"))
HERMES_TEMPLATE = Path(os.environ.get("HERMES_TEMPLATE", "/opt/alpham-vm/current/hermes/config.yaml"))
HERMES_USER = "hermes"
WAIT_SECONDS = int(os.environ.get("WAIT_SECONDS", "40"))
GITHUB_API_URL = os.environ.get("GITHUB_API_URL", "https://api.github.com")
SLACK_NAMES = ["SLACK_FEEDBACK_BOT_TOKEN", "SLACK_FEEDBACK_CHANNEL_ID"]
SECRET_NAME = re.compile(r"TOKEN|SECRET|KEY$|\.pem$")
PULL_LIMIT = 30
TIMEOUT_SECONDS = 15
SETTLE_SECONDS = 60
CONNECT_SECONDS = 120
DIGEST_FILE = ".workflow-digest"
READY_FILE = ".workflow-ready"
PARKED_FILE = "gateway.parked"
NOT_CONNECTED = "Hermes chưa nối được Slack. Xem ./vm.sh log-slack"
PROVIDERS = {
    "anthropic": ("anthropic", "ANTHROPIC_API_KEY"),
    "openrouter": ("openrouter", "OPENROUTER_API_KEY"),
    "openai": ("openai-api", "OPENAI_API_KEY"),
}


def read_env(name):
    lines = (CONFIG_DIR / name).read_text().splitlines()
    pairs = (line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))
    return {key.strip(): value.strip() for key, value in pairs if value.strip()}


def read_model():
    try:
        text = (HERMES_HOME / "config.yaml").read_text()
    except OSError:
        return {}
    block = re.search(r"^model:\n((?:[ \t]+.*\n?)+)", text, re.M)
    pairs = re.findall(r"^\s+(provider|default):\s*\"?([^\s\"]+)", block.group(1), re.M) if block else []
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


def feedback_api_url():
    if "FEEDBACK_API_URL" in os.environ:
        return os.environ["FEEDBACK_API_URL"]
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        probe.connect(("1.1.1.1", 80))
        return f"http://{probe.getsockname()[0]}:3000"


def home_of(workflow):
    return HERMES_HOME if workflow["isDefault"] else HERMES_HOME / "profiles" / f"w{int(workflow['id'])}"


def render(workflow):
    config = workflow["config"]
    if any(not value.isprintable() or not value for value in config.values()):
        raise ValueError("Cấu hình có ký tự không hợp lệ")
    provider, key_name = PROVIDERS[config["provider"]]
    env = {
        "SLACK_BOT_TOKEN": config["hermesBotToken"],
        "SLACK_APP_TOKEN": config["hermesAppToken"],
        "SLACK_ALLOWED_USERS": config["allowedUsers"],
        "SLACK_ALLOWED_CHANNELS": config["channelId"],
        "SLACK_DISABLE_DMS": "true",
        key_name: config["apiKey"],
        "FEEDBACK_API_URL": feedback_api_url(),
        "FEEDBACK_API_TOKEN": read_env("hermes.env")["FEEDBACK_API_TOKEN"],
    }
    values = {
        "PROVIDER": provider,
        "MODEL": config["model"],
        "CHANNEL": config["channelId"],
        "REPO": read_env("github-app.env")["GITHUB_REPO"],
    }
    lines = [line for line in HERMES_TEMPLATE.read_text().splitlines(keepends=True) if not line.startswith("#")]
    yaml = re.sub(r"@([A-Z]+)@", lambda match: values[match.group(1)], "".join(lines))
    return {".env": "".join(f"{name}={value}\n" for name, value in env.items()), "config.yaml": yaml}


def give(path):
    if os.geteuid() == 0:
        shutil.chown(path, HERMES_USER, HERMES_USER)


def write(path, text):
    draft = path.with_name(f".{path.name}.new")
    draft.unlink(missing_ok=True)
    with open(os.open(draft, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as file:
        file.write(text)
    give(draft)
    draft.replace(path)


def read_text(path):
    try:
        return path.read_text()
    except OSError:
        return ""


def apply(workflow):
    home = home_of(workflow)
    files = render(workflow)
    digest = hashlib.sha256(json.dumps([files, workflow["enabled"]]).encode()).hexdigest()
    if read_text(home / DIGEST_FILE) == digest:
        return False
    target = home
    if not home.exists():
        home.parent.mkdir(mode=0o700, exist_ok=True)
        give(home.parent)
        target = HERMES_HOME / f".{home.name}.new"
        shutil.rmtree(target, ignore_errors=True)
        target.mkdir(mode=0o700)
        give(target)
    if not workflow["enabled"]:
        write(target / PARKED_FILE, "")
    for name, text in files.items():
        write(target / name, text)
    write(target / DIGEST_FILE, digest)
    if target != home:
        target.rename(home)
    if workflow["enabled"]:
        (home / PARKED_FILE).unlink(missing_ok=True)
    return True


def last_connection(workflow):
    if workflow["isDefault"]:
        try:
            state = json.loads((HERMES_HOME / "gateway_state.json").read_text())
            slack = state["platforms"]["slack"]
            return slack["state"] == "connected", datetime.fromisoformat(slack["updated_at"]).timestamp()
        except (OSError, ValueError, KeyError):
            return None
    pattern = re.compile(rf"^(\S+ \S+),\d+ .*(✓ slack (?:re)?connected|slack .*(?:failed|error)).*\(profile: w{workflow['id']}\)", re.I)
    for line in reversed(read_text(HERMES_HOME / "logs" / "gateway.log").splitlines()):
        found = pattern.match(line)
        if found:
            return "✓" in found.group(2), time.mktime(time.strptime(found.group(1), "%Y-%m-%d %H:%M:%S"))
    return None


def result_of(workflow):
    home = home_of(workflow)
    result = {"id": workflow["id"], "revision": workflow["revision"], "error": None}
    if not workflow["enabled"]:
        return result
    written_at = (home / DIGEST_FILE).stat().st_mtime
    age = time.time() - written_at
    connection = last_connection(workflow)
    if connection is None and read_text(home / READY_FILE) == read_text(home / DIGEST_FILE):
        return result
    if connection and connection[0] and (connection[1] >= int(written_at) or age > SETTLE_SECONDS):
        if read_text(home / READY_FILE) != read_text(home / DIGEST_FILE):
            write(home / READY_FILE, read_text(home / DIGEST_FILE))
        return result
    return {**result, "error": NOT_CONNECTED} if age > CONNECT_SECONDS else None


def workflows(app_url, token):
    try:
        found = json.loads(request(f"{app_url}/internal/workflow-configs", token))["workflows"]
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return []
        raise
    results, applied, changed = [], [], False
    for workflow in found:
        try:
            changed = apply(workflow) or changed
            applied.append(workflow)
        except (OSError, ValueError, KeyError) as error:
            print(f"Không áp dụng được workflow {workflow['id']}: {type(error).__name__}", file=sys.stderr)
            results.append({"id": workflow["id"], "revision": workflow["revision"], "error": "Máy ảo không ghi được cấu hình. Xem ./vm.sh log-sync"})
    deadline = time.time() + (WAIT_SECONDS if changed else 0)
    while True:
        states = [result_of(workflow) for workflow in applied]
        if None not in states or time.time() >= deadline:
            return results + [state for state in states if state]
        time.sleep(3)


def main():
    deployer = read_env("deployer.env")
    app_url, token = deployer["APP_URL"], deployer["INTERNAL_DEPLOYER_TOKEN"]
    snapshot = {"settings": settings(), "pulls": None, "workflows": workflows(app_url, token)}
    try:
        snapshot["pulls"] = pulls()
    except (OSError, ValueError, KeyError) as error:
        print(f"Không đọc được GitHub: {type(error).__name__}: {error}", file=sys.stderr)
    request(f"{app_url}/internal/workflow-snapshots", token, snapshot)


if __name__ == "__main__":
    main()
