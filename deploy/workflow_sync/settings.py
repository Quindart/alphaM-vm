import re

from common import CONFIG_DIR, HERMES_HOME, read_env

SLACK_NAMES = ["SLACK_FEEDBACK_BOT_TOKEN", "SLACK_FEEDBACK_CHANNEL_ID"]
SECRET_NAME = re.compile(r"TOKEN|SECRET|KEY$|\.pem$")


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
