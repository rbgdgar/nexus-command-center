"""Synced model catalogs from OpenRouter and OpenAI-compatible gateways.

Network fetches happen only on an explicit or startup sync, never while serving
the model list; results are cached in the database so restarts keep the catalog.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, timezone

import httpx
from urllib.parse import urlsplit

from backend.app.core.logging import log_event
from backend.app.database import database_connection


# Labs whose paid models are shown under "Frontier" in the model picker.
FRONTIER_ORGS = frozenset({"anthropic", "openai", "google", "x-ai", "deepseek", "moonshotai"})
MAX_SYNCED_MODELS = 600


@dataclass(frozen=True)
class DiscoveredModel:
    model: str
    label: str
    free: bool
    prompt_price: float = 0.0  # USD per million tokens
    completion_price: float = 0.0
    context_length: int | None = None
    vision: bool = False
    tools: bool = True
    frontier: bool = False

    def as_dict(self) -> dict:
        return self.__dict__.copy()


def is_allowed_model_endpoint(url: str) -> bool:
    """Same rule as model clients: HTTPS anywhere, plain HTTP only on loopback."""
    parsed = urlsplit(url)
    if parsed.scheme == "https" and parsed.hostname:
        return True
    return parsed.scheme == "http" and parsed.hostname in {"127.0.0.1", "::1", "localhost"}


def _per_million(value) -> float | None:
    """USD per million tokens; None when pricing is missing, invalid, or variable (negative)."""
    try:
        price = float(value)
    except (TypeError, ValueError):
        return None
    return price * 1_000_000 if price >= 0 else None


def parse_openrouter_models(payload: dict) -> list[DiscoveredModel]:
    models = []
    for item in payload.get("data") or []:
        if not isinstance(item, dict) or not isinstance(item.get("id"), str):
            continue
        architecture = item.get("architecture") or {}
        outputs = architecture.get("output_modalities") or ["text"]
        if "text" not in outputs:
            continue
        pricing = item.get("pricing") or {}
        prompt_price = _per_million(pricing.get("prompt"))
        completion_price = _per_million(pricing.get("completion"))
        model_id = item["id"]
        if prompt_price is None or completion_price is None:
            continue  # unknown or variable pricing cannot be budgeted safely
        free = prompt_price == 0 and completion_price == 0
        organization = model_id.split("/", 1)[0].lower()
        parameters = item.get("supported_parameters")
        models.append(DiscoveredModel(
            model=model_id,
            label=str(item.get("name") or model_id)[:120],
            free=free,
            prompt_price=prompt_price,
            completion_price=completion_price,
            context_length=item.get("context_length") if isinstance(item.get("context_length"), int) else None,
            vision="image" in (architecture.get("input_modalities") or []),
            tools=("tools" in parameters) if isinstance(parameters, list) else False,
            frontier=organization in FRONTIER_ORGS and not free,
        ))
    models.sort(key=lambda entry: (not entry.frontier, not entry.free, entry.label.lower()))
    return models[:MAX_SYNCED_MODELS]


def parse_openai_models(payload: dict) -> list[DiscoveredModel]:
    """Generic /v1/models listing (OmniRoute, FreeLLMAPI, AirLLM sidecar). Treated as free."""
    models = []
    for item in payload.get("data") or []:
        if isinstance(item, dict) and isinstance(item.get("id"), str) and item["id"].strip():
            models.append(DiscoveredModel(model=item["id"], label=item["id"][:120], free=True))
    models.sort(key=lambda entry: entry.label.lower())
    return models[:MAX_SYNCED_MODELS]


class ModelDiscovery:
    def __init__(self, database_path=None, database_url=None):
        self.database_path = database_path
        self.database_url = database_url
        self._cache: dict[str, dict] = {}

    def _connection(self):
        return database_connection(self.database_path, self.database_url)

    def initialize(self):
        with self._connection() as connection:
            connection.execute(
                """CREATE TABLE IF NOT EXISTS model_catalog_cache (
                    provider TEXT PRIMARY KEY, fetched_at TEXT NOT NULL, payload TEXT NOT NULL
                )"""
            )
            rows = connection.execute("SELECT * FROM model_catalog_cache").fetchall()
        for row in rows:
            try:
                models = [DiscoveredModel(**item) for item in json.loads(row["payload"])]
            except (TypeError, ValueError):
                continue
            self._cache[row["provider"]] = {"fetched_at": row["fetched_at"], "models": models, "error": None}

    def models(self, provider: str) -> list[DiscoveredModel]:
        return list(self._cache.get(provider, {}).get("models", []))

    def find(self, provider: str, model: str) -> DiscoveredModel | None:
        return next((item for item in self.models(provider) if item.model == model), None)

    def status(self) -> dict:
        return {
            provider: {
                "fetched_at": entry.get("fetched_at"),
                "model_count": len(entry.get("models", [])),
                "error": entry.get("error"),
            }
            for provider, entry in self._cache.items()
        }

    def sync(self, provider: str, url: str, parser, headers: dict | None = None,
             timeout: float = 15.0) -> dict:
        try:
            response = httpx.get(url, headers=headers or {}, timeout=timeout)
            response.raise_for_status()
            models = parser(response.json())
        except (httpx.HTTPError, ValueError, TypeError) as error:
            reason = error.__class__.__name__
            entry = self._cache.setdefault(provider, {"fetched_at": None, "models": []})
            entry["error"] = reason
            log_event("model_catalog_sync_failed", provider=provider, error=reason)
            return {"provider": provider, "synced": False, "error": reason,
                    "model_count": len(entry.get("models", []))}
        fetched_at = datetime.now(timezone.utc).isoformat()
        self._cache[provider] = {"fetched_at": fetched_at, "models": models, "error": None}
        payload = json.dumps([item.as_dict() for item in models])
        with self._connection() as connection:
            connection.execute("DELETE FROM model_catalog_cache WHERE provider = ?", (provider,))
            connection.execute(
                "INSERT INTO model_catalog_cache (provider, fetched_at, payload) VALUES (?, ?, ?)",
                (provider, fetched_at, payload),
            )
        log_event("model_catalog_synced", provider=provider, model_count=len(models))
        return {"provider": provider, "synced": True, "model_count": len(models), "fetched_at": fetched_at}
