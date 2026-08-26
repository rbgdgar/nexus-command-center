from __future__ import annotations

from dataclasses import asdict, dataclass

from backend.app.core.config import Settings
from backend.app.models.gemini import GeminiModel
from backend.app.models.ollama import OllamaModel
from backend.app.models.openai_compatible import OpenAICompatibleModel
from backend.app.models.router import FallbackChatModel


@dataclass(frozen=True)
class ModelProfile:
    provider: str
    model: str
    label: str
    cost_tier: str
    capabilities: tuple[str, ...]
    configured: bool = False
    allowed: bool = True

    @property
    def id(self) -> str:
        return f"{self.provider}:{self.model}"

    def public(self) -> dict:
        return {"id": self.id, **asdict(self), "capabilities": list(self.capabilities)}


class ModelRegistry:
    def __init__(self, settings: Settings):
        self.settings = settings

    def profiles(self) -> list[ModelProfile]:
        gemini_ready = bool(self.settings.gemini_api_key)
        openrouter_ready = bool(self.settings.openrouter_api_key)
        groq_ready = bool(self.settings.groq_api_key)
        openai_ready = bool(self.settings.openai_api_key)
        paid_allowed = self.settings.allow_paid_models
        profiles = [
            ModelProfile("gemini", "gemini-3.7-flash", "Gemini 3.7 Flash", "free_tier", ("text", "vision", "tools"), gemini_ready),
            ModelProfile("gemini", "gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite", "free_tier", ("text", "vision", "tools"), gemini_ready),
            ModelProfile("gemini", "gemini-3.1-flash-lite", "Gemini 3.1 Flash-Lite", "free_tier", ("text", "vision", "tools"), gemini_ready),
            ModelProfile("openrouter", "openrouter/free", "OpenRouter Free Router", "free", ("text", "vision", "tools"), openrouter_ready),
            ModelProfile("groq", "openai/gpt-oss-120b", "GPT-OSS 120B on Groq", "free_tier", ("text", "tools"), groq_ready),
            ModelProfile("groq", "qwen/qwen3.6-27b", "Qwen 3.6 27B on Groq", "free_tier", ("text", "tools"), groq_ready),
            ModelProfile("openai", "gpt-5.6-sol", "GPT-5.6 Sol", "paid", ("text", "vision", "tools"), openai_ready, paid_allowed),
            ModelProfile("openai", "gpt-5.6-terra", "GPT-5.6 Terra", "paid", ("text", "vision", "tools"), openai_ready, paid_allowed),
            ModelProfile("openai", "gpt-5.6-luna", "GPT-5.6 Luna", "paid", ("text", "vision", "tools"), openai_ready, paid_allowed),
        ]
        profiles.append(ModelProfile(
            "ollama",
            self.settings.model_name,
            f"Ollama {self.settings.model_name}",
            "local",
            ("text", "tools"),
            self.settings.model_provider == "ollama" or self.settings.ollama_enabled,
        ))
        if self.settings.compatible_base_url and self.settings.compatible_model_name:
            cost_tier = self.settings.compatible_cost_tier.strip().lower()
            if cost_tier not in {"local", "free", "free_tier", "paid", "unknown"}:
                cost_tier = "unknown"
            profiles.append(ModelProfile(
                "compatible",
                self.settings.compatible_model_name,
                self.settings.compatible_label,
                cost_tier,
                ("text", "tools"),
                True,
                cost_tier not in {"paid", "unknown"} or paid_allowed,
            ))
        return profiles

    def public_catalog(self) -> dict:
        return {
            "default_provider": self.settings.model_provider,
            "default_model": self._default_model(self.settings.model_provider),
            "free_first": True,
            "paid_models_allowed": self.settings.allow_paid_models,
            "models": [profile.public() for profile in self.profiles()],
        }

    def routed(self, provider: str | None = None, model: str | None = None):
        selected_provider = (provider or self.settings.model_provider).strip().lower()
        selected_model = model or self._default_model(selected_provider)
        primary_profile = self._profile(selected_provider, selected_model)
        clients = [self._client(primary_profile)]
        if provider is None and self.settings.model_fallback_enabled:
            for fallback_provider in self.settings.model_fallbacks.split(","):
                fallback_provider = fallback_provider.strip().lower()
                if not fallback_provider or fallback_provider == selected_provider:
                    continue
                try:
                    profile = self._profile(fallback_provider, self._default_model(fallback_provider))
                except ValueError:
                    continue
                if profile.configured and profile.allowed:
                    clients.append(self._client(profile))
        return clients[0] if len(clients) == 1 else FallbackChatModel(clients)

    def provider_ready(self, provider: str | None = None) -> bool:
        selected = provider or self.settings.model_provider
        try:
            profile = self._profile(selected, self._default_model(selected))
        except ValueError:
            return False
        return profile.configured and profile.allowed

    def select_profile(self, provider: str | None, model: str | None) -> ModelProfile:
        selected_provider = (provider or self.settings.model_provider).strip().lower()
        selected_model = model or self._default_model(selected_provider)
        return self._profile(selected_provider, selected_model)

    def _profile(self, provider: str, model: str) -> ModelProfile:
        profile = next(
            (item for item in self.profiles() if item.provider == provider and item.model == model),
            None,
        )
        if not profile:
            raise ValueError(f"Model is not in the NEXUS catalog: {provider}:{model}")
        if not profile.configured:
            raise ValueError(f"Provider is not configured: {provider}")
        if not profile.allowed:
            raise ValueError("Paid or unknown-cost models are disabled by policy")
        return profile

    def _client(self, profile: ModelProfile):
        if profile.provider == "gemini":
            return GeminiModel(
                self.settings.gemini_api_key or "",
                profile.model,
                self.settings.gemini_base_url,
            )
        if profile.provider == "ollama":
            return OllamaModel(profile.model, self.settings.ollama_url)
        configurations = {
            "openrouter": (
                self.settings.openrouter_base_url,
                self.settings.openrouter_api_key,
                {"HTTP-Referer": self.settings.public_url, "X-OpenRouter-Title": "NEXUS"},
            ),
            "groq": (self.settings.groq_base_url, self.settings.groq_api_key, {}),
            "openai": (self.settings.openai_base_url, self.settings.openai_api_key, {}),
            "compatible": (
                self.settings.compatible_base_url or "",
                self.settings.compatible_api_key,
                {},
            ),
        }
        base_url, api_key, headers = configurations[profile.provider]
        return OpenAICompatibleModel(
            profile.provider, profile.model, base_url, api_key, headers=headers
        )

    def _default_model(self, provider: str) -> str:
        defaults = {
            "gemini": self.settings.gemini_model_name,
            "ollama": self.settings.model_name,
            "openrouter": self.settings.openrouter_model_name,
            "groq": self.settings.groq_model_name,
            "openai": self.settings.openai_model_name,
            "compatible": self.settings.compatible_model_name or "",
        }
        if provider not in defaults:
            raise ValueError(f"Unsupported model provider: {provider}")
        return defaults[provider]
