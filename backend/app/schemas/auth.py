"""Auth, user and API-key schemas."""
from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.consent import CHANNELS
from app.models.user import API_KEY_SCOPES

Role = Literal["admin", "dpo", "viewer"]
Locale = Literal["vi", "en", "ko", "zh"]


class _ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    # Plain string: the bootstrap admin may use an internal domain (e.g. admin@corp.local)
    # that strict e-mail validation rejects; the lookup is exact anyway.
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def _norm(cls, v: str) -> str:
        return v.strip().lower()


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(_ORM):
    id: UUID
    email: str
    full_name: Optional[str]
    role: str
    is_active: bool
    must_change_password: bool
    preferred_locale: Optional[str]
    last_login_at: Optional[datetime]
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., max_length=256)


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=255)
    preferred_locale: Optional[Locale] = None


class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    full_name: Optional[str] = Field(default=None, max_length=255)
    password: str = Field(..., max_length=256)
    role: Role = "dpo"
    preferred_locale: Optional[Locale] = None


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Role] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, max_length=256)
    preferred_locale: Optional[Locale] = None


class ApiKeyCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(..., min_length=2, max_length=128)
    channel: str = "api"
    scopes: List[str] = Field(default_factory=lambda: ["consent:read", "consent:write"])

    @field_validator("channel")
    @classmethod
    def _channel(cls, v: str) -> str:
        if v not in CHANNELS:
            raise ValueError(f"channel must be one of {list(CHANNELS)}")
        return v

    @field_validator("scopes")
    @classmethod
    def _scopes(cls, v: List[str]) -> List[str]:
        bad = [s for s in v if s not in API_KEY_SCOPES]
        if bad or not v:
            raise ValueError(f"scopes must be a non-empty subset of {list(API_KEY_SCOPES)}")
        return sorted(set(v))


class ApiKeyOut(_ORM):
    id: UUID
    name: str
    channel: str
    prefix: str
    scopes: List[str]
    is_active: bool
    last_used_at: Optional[datetime]
    created_at: datetime
    revoked_at: Optional[datetime]


class ApiKeyCreated(ApiKeyOut):
    api_key: str = Field(..., description="Shown once. Store it securely.")


class AuditLogOut(_ORM):
    id: UUID
    actor_type: str
    actor_id: Optional[str]
    actor_label: Optional[str]
    action: str
    resource_type: str
    resource_id: Optional[str]
    details: dict
    ip: Optional[str]
    created_at: datetime
