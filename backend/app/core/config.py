from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="NEXUS_", extra="ignore")

    model_provider: str = "ollama"
    model_name: str = "qwen3:4b"
    ollama_url: str = "http://localhost:11434"
    gemini_api_key: str | None = None
    gemini_model_name: str = "gemini-3.1-flash-lite"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta"
    database_path: Path = Path("data/nexus.db")
    database_url: str | None = None
    project_root: Path = Path(".")
    mcp_servers: str = "[]"
    github_token: str | None = None
    github_repository: str | None = None
    voice_stt_provider: str = "browser"
    voice_tts_provider: str = "browser"
    voice_model: str = "base"
    automation_enabled: bool = True
    access_token: str | None = None
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    serve_frontend: bool = False
    frontend_dist_path: Path = Path("frontend/dist")


@lru_cache
def get_settings() -> Settings:
    return Settings()
