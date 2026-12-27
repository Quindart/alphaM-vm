import sys

from common import read_env, request
from github import pulls
from hermes import workflows
from settings import settings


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
