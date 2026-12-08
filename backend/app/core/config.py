"""PrivaGuard Community — settings.

Every value comes from the environment (or a local `.env`). Nothing secret has a
usable default: SECRET_KEY must be set in production, and the bootstrap admin
password is generated at first start when ADMIN_PASSWORD is empty.
"""
from __future__ import annotations

import logging
import secrets
from functools import lru_cache
from typing import Annotated, List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

logger = logging.getLogger("pg_community.config")

EDITION = "community"
VERSION = "1.0.0"

# Values that must never sign tokens in production (copied from .env.example / docs).
_WEAK_SECRETS = {
    "",
    "changeme",
    "change-me",
    "secret",
    "please-change-me",
    "your-secret-key-here",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    PROJECT_NAME: str = "PrivaGuard Community"
    API_V1_STR: str = "/api/v1"
    APP_ENV: str = "development"  # development | production | test

    # --- Security -----------------------------------------------------------
    SECRET_KEY: str = ""
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    LOGIN_MAX_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    PASSWORD_MIN_LENGTH: int = 10

    # --- Bootstrap admin (created once, when the users table is empty) -----
    ADMIN_EMAIL: str = "admin@example.com"
    ADMIN_PASSWORD: str = ""
    ADMIN_FULL_NAME: str = "PrivaGuard Administrator"

    # --- Database -------------------------------------------------------------
    DATABASE_URL: str = "sqlite:///./pg_community.db"

    # --- HTTP -------------------------------------------------------------------
    BACKEND_CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(default_factory=lambda: ["http://localhost:3000"])
    PUBLIC_BASE_URL: str = ""  # e.g. https://privacy.example.com — used in embed snippets

    # --- Product defaults -----------------------------------------------------
    DEFAULT_LOCALE: str = "vi"
    SUPPORTED_LOCALES: Annotated[List[str], NoDecode] = Field(default_factory=lambda: ["vi", "en", "ko", "zh"])
    DEFAULT_CONSENT_TTL_DAYS: int = 365
    DSAR_DEFAULT_SLA_HOURS: int = 72
    UPGRADE_CONTACT_EMAIL: str = "xinchao@cyeyes.io"
    UPGRADE_URL: str = "https://cyeyes.io"

    @field_validator("BACKEND_CORS_ORIGINS", "SUPPORTED_LOCALES", mode="before")
    @classmethod
    def _split_csv(cls, v):
        if isinstance(v, str):
            return [p.strip() for p in v.split(",") if p.strip()]
        return v

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if s.SECRET_KEY.strip().lower() in _WEAK_SECRETS or len(s.SECRET_KEY) < 32:
        if s.is_production:
            raise RuntimeError(
                "SECRET_KEY is missing or weak. Generate one with "
                "`python -c \"import secrets; print(secrets.token_urlsafe(48))\"` and set it in .env"
            )
        s.SECRET_KEY = secrets.token_urlsafe(48)
        if s.APP_ENV.lower() != "test":
            logger.warning("SECRET_KEY not set: using an ephemeral key (tokens die on restart).")
    return s


settings = get_settings()
