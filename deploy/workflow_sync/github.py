import json
import os
import re
from pathlib import Path

from common import read_env, request

GITHUB_API_URL = os.environ.get("GITHUB_API_URL", "https://api.github.com")
TOKEN_FILE = Path(os.environ.get("GITHUB_TOKEN_FILE", "/var/lib/hermes-github/token"))
PULL_LIMIT = 30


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
