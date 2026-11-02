"""Monthly spend ledger and budget enforcement for paid model calls."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from backend.app.core.logging import log_event
from backend.app.database import database_connection
from backend.app.models.provider import ChatModelResponse, DeltaCallback


class BudgetExceededError(RuntimeError):
    """Raised before a paid call when the monthly budget is used up."""


def current_month() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m")


class SpendLedger:
    def __init__(self, database_path=None, database_url=None):
        self.database_path = database_path
        self.database_url = database_url

    def _connection(self):
        return database_connection(self.database_path, self.database_url)

    def initialize(self):
        with self._connection() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS model_spend (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    month TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL,
                    prompt_tokens INTEGER NOT NULL, completion_tokens INTEGER NOT NULL,
                    cost_usd REAL NOT NULL, created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_model_spend_month ON model_spend (month);
                """
            )

    def record(self, provider: str, model: str, prompt_tokens: int, completion_tokens: int, cost_usd: float):
        with self._connection() as connection:
            connection.execute(
                """INSERT INTO model_spend
                (month, provider, model, prompt_tokens, completion_tokens, cost_usd, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (current_month(), provider, model, int(prompt_tokens), int(completion_tokens),
                 float(cost_usd), datetime.now(timezone.utc).isoformat()),
            )

    def month_total(self, month: str | None = None) -> float:
        with self._connection() as connection:
            row = connection.execute(
                "SELECT COALESCE(SUM(cost_usd), 0) AS total FROM model_spend WHERE month = ?",
                (month or current_month(),),
            ).fetchone()
        return float(row["total"] or 0)

    def month_breakdown(self, month: str | None = None) -> list[dict]:
        with self._connection() as connection:
            rows = connection.execute(
                """SELECT provider, model, COUNT(*) AS calls,
                SUM(prompt_tokens) AS prompt_tokens, SUM(completion_tokens) AS completion_tokens,
                SUM(cost_usd) AS cost_usd
                FROM model_spend WHERE month = ? GROUP BY provider, model ORDER BY cost_usd DESC""",
                (month or current_month(),),
            ).fetchall()
        return [dict(row) for row in rows]


def call_cost(usage: dict | None, prompt_price: float, completion_price: float) -> tuple[int, int, float]:
    """Cost in USD from token usage and per-million-token prices (provider-reported cost wins)."""
    usage = usage or {}
    prompt_tokens = int(usage.get("prompt_tokens") or 0)
    completion_tokens = int(usage.get("completion_tokens") or 0)
    reported = usage.get("cost")
    if isinstance(reported, (int, float)) and not isinstance(reported, bool) and reported >= 0:
        return prompt_tokens, completion_tokens, float(reported)
    cost = (prompt_tokens * prompt_price + completion_tokens * completion_price) / 1_000_000
    return prompt_tokens, completion_tokens, cost


class MeteredChatModel:
    """Wraps a paid model client: refuses calls over budget and records each call's cost."""

    def __init__(self, client, ledger: SpendLedger, budget_usd: float,
                 prompt_price: float, completion_price: float):
        self.client = client
        self.ledger = ledger
        self.budget_usd = budget_usd
        self.prompt_price = prompt_price
        self.completion_price = completion_price
        self.provider_name = client.provider_name
        self.model = client.model

    def _check_budget(self):
        spent = self.ledger.month_total()
        if spent >= self.budget_usd:
            log_event("model_budget_blocked", provider=self.provider_name, model=self.model)
            raise BudgetExceededError(
                f"Monthly paid-model budget of ${self.budget_usd:.2f} is used up "
                f"(${spent:.2f} spent); raise NEXUS_PAID_MONTHLY_BUDGET_USD or use a free model"
            )

    def _record(self):
        usage = getattr(self.client, "last_usage", None)
        prompt_tokens, completion_tokens, cost = call_cost(usage, self.prompt_price, self.completion_price)
        self.ledger.record(self.provider_name, self.model, prompt_tokens, completion_tokens, cost)
        log_event("model_spend_recorded", provider=self.provider_name, model=self.model,
                  cost_usd=round(cost, 6), metered=usage is not None)

    async def chat(self, messages: list[dict[str, Any]], tools: list[object]) -> ChatModelResponse:
        self._check_budget()
        response = await self.client.chat(messages, tools)
        self._record()
        return response

    async def chat_stream(self, messages, tools, on_delta: DeltaCallback) -> ChatModelResponse:
        self._check_budget()
        response = await self.client.chat_stream(messages, tools, on_delta)
        self._record()
        return response
