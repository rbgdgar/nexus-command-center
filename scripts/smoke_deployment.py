"""Safe production smoke test that never prints credentials or private data."""

from __future__ import annotations

import argparse
import json
import os
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def request_json(base_url: str, path: str, token: str | None = None):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = Request(f"{base_url.rstrip('/')}{path}", headers=headers)
    try:
        with urlopen(request, timeout=90) as response:
            return response.status, json.loads(response.read())
    except HTTPError as error:
        try:
            payload = json.loads(error.read())
        except (ValueError, TypeError):
            payload = {}
        return error.code, payload


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("base_url")
    args = parser.parse_args()
    token = os.getenv("NEXUS_ACCESS_TOKEN")

    health_status, health = request_json(args.base_url, "/health")
    config_status, config = request_json(args.base_url, "/api/config")
    private_status, _ = request_json(args.base_url, "/api/system")
    ready_status, ready = request_json(args.base_url, "/ready")

    checks = {
        "health": health_status == 200 and health.get("status") == "healthy",
        "config": config_status == 200 and bool(config.get("version")),
        "authentication": private_status == 401 if config.get("authentication_required") else True,
        "readiness": ready_status == 200 and ready.get("status") == "ready",
    }
    if token:
        authenticated_status, _ = request_json(args.base_url, "/api/system", token)
        checks["authenticated_api"] = authenticated_status == 200

    print(json.dumps({"target": args.base_url, "checks": checks}, indent=2))
    return 0 if all(checks.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
