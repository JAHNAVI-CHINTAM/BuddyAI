from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List


def _load_dotenv_file(path: Path) -> None:
    if not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        os.environ.setdefault(key, value)


BACKEND_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = BACKEND_DIR.parent
_load_dotenv_file(ROOT_DIR / ".env")
_load_dotenv_file(BACKEND_DIR / ".env")


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        self.env: str = os.getenv("BUDDYAI_ENV", "development")
        self.debug: bool = os.getenv("BUDDYAI_DEBUG", "true").lower() in ("1", "true", "yes")
        self.secret_key: str = os.getenv(
            "BUDDYAI_SECRET_KEY",
            "dev-only-buddyai-secret-change-in-production-min-64-chars-abcdef0123456789",
        )
        if self.env == "production" and self.secret_key.startswith("dev-only-"):
            raise RuntimeError(
                "BUDDYAI_SECRET_KEY must be set to a secure random value when BUDDYAI_ENV=production."
            )
        self.jwt_algorithm: str = os.getenv("BUDDYAI_JWT_ALGORITHM", "HS256")
        self.access_token_expire_minutes: int = int(
            os.getenv("BUDDYAI_ACCESS_TOKEN_EXPIRE_MINUTES", "120")
        )
        self.refresh_token_expire_days: int = int(
            os.getenv("BUDDYAI_REFRESH_TOKEN_EXPIRE_DAYS", "14")
        )

        # Default to local SQLite file if DATABASE_URL isn't provided
        default_db = f"sqlite:///{(BACKEND_DIR / 'buddyai.db').as_posix()}"
        raw_db_url = os.getenv("DATABASE_URL", default_db).strip()
        # Render / Heroku / Railway often supply postgres:// or postgresql:// URLs
        if raw_db_url.startswith("postgres://"):
            raw_db_url = raw_db_url.replace("postgres://", "postgresql+psycopg://", 1)
        elif raw_db_url.startswith("postgresql://") and "+psycopg" not in raw_db_url:
            raw_db_url = raw_db_url.replace("postgresql://", "postgresql+psycopg://", 1)
        self.database_url: str = raw_db_url

        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001",
        )
        self.cors_origins: List[str] = [o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()]
        self.cors_origin_regex: str = os.getenv("CORS_ORIGIN_REGEX", "").strip()

        self.upload_dir: Path = Path(os.getenv("UPLOAD_DIR", str(BACKEND_DIR / "uploads")))
        self.max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "8"))
        self.redis_url: str = os.getenv("REDIS_URL", "")

        # AI & Real-Time Voice (server-side only — never returned to browser)
        self.openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_realtime_model: str = os.getenv("OPENAI_REALTIME_MODEL", "gpt-4o-realtime-preview")
        self.openai_realtime_voice: str = os.getenv("OPENAI_REALTIME_VOICE", "coral")
        self.openai_chat_model: str = os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini")
        self.elevenlabs_api_key: str = os.getenv("ELEVENLABS_API_KEY", "").strip()

        # Authorized music API integrations (server-side only)
        self.spotify_client_id: str = os.getenv("SPOTIFY_CLIENT_ID", "").strip()
        self.spotify_client_secret: str = os.getenv("SPOTIFY_CLIENT_SECRET", "").strip()
        self.youtube_api_key: str = os.getenv("YOUTUBE_API_KEY", "").strip()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
