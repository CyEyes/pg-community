"""Consent management schemas."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.consent import CHANNELS, CONSENT_STATUSES, LEGAL_BASES

_CODE = re.compile(r"^[a-z0-9][a-z0-9_.-]{1,63}$")
LOCALES = ("vi", "en", "ko", "zh")


def _check_i18n(v: Optional[Dict[str, str]]) -> Optional[Dict[str, str]]:
    if v is None:
        return v
    bad = [k for k in v if k not in LOCALES]
    if bad:
        raise ValueError(f"language keys must be among {list(LOCALES)}")
    return {k: (s or "").strip() for k, s in v.items()}


def _check_channel(v: Optional[str]) -> Optional[str]:
    if v is not None and v not in CHANNELS:
        raise ValueError(f"channel must be one of {list(CHANNELS)}")
    return v


class _ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------- purposes
class PurposeBase(BaseModel):
    name_i18n: Dict[str, str] = Field(default_factory=dict)
    description_i18n: Dict[str, str] = Field(default_factory=dict)
    legal_basis: str = "consent"
    data_categories: List[str] = Field(default_factory=list)
    is_sensitive: bool = False
    retention_days: Optional[int] = Field(default=None, ge=1, le=36500)
    is_active: bool = True

    @field_validator("name_i18n", "description_i18n")
    @classmethod
    def _i18n(cls, v):
        return _check_i18n(v)

    @field_validator("legal_basis")
    @classmethod
    def _basis(cls, v):
        if v not in LEGAL_BASES:
            raise ValueError(f"legal_basis must be one of {list(LEGAL_BASES)}")
        return v


class PurposeCreate(PurposeBase):
    model_config = ConfigDict(extra="forbid")
    code: str

    @field_validator("code")
    @classmethod
    def _code(cls, v: str) -> str:
        v = v.strip().lower()
        if not _CODE.match(v):
            raise ValueError("code must be 2-64 chars: a-z, 0-9, _ . -")
        return v

    @field_validator("name_i18n")
    @classmethod
    def _name_required(cls, v):
        if not any((v or {}).values()):
            raise ValueError("name_i18n needs at least one language")
        return v


class PurposeUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name_i18n: Optional[Dict[str, str]] = None
    description_i18n: Optional[Dict[str, str]] = None
    legal_basis: Optional[str] = None
    data_categories: Optional[List[str]] = None
    is_sensitive: Optional[bool] = None
    retention_days: Optional[int] = Field(default=None, ge=1, le=36500)
    is_active: Optional[bool] = None

    @field_validator("name_i18n", "description_i18n")
    @classmethod
    def _i18n(cls, v):
        return _check_i18n(v)

    @field_validator("legal_basis")
    @classmethod
    def _basis(cls, v):
        if v is not None and v not in LEGAL_BASES:
            raise ValueError(f"legal_basis must be one of {list(LEGAL_BASES)}")
        return v


class PurposeOut(_ORM):
    id: UUID
    code: str
    name_i18n: Dict[str, str]
    description_i18n: Dict[str, str]
    legal_basis: str
    data_categories: List[str]
    is_sensitive: bool
    retention_days: Optional[int]
    is_active: bool
    version: int
    created_at: datetime
    updated_at: datetime


class PurposePublic(BaseModel):
    """Localised purpose as shown to data subjects by an integrating channel."""
    code: str
    name: str
    description: str
    legal_basis: str
    data_categories: List[str]
    is_sensitive: bool
    retention_days: Optional[int]
    version: int


# ---------------------------------------------------------------- consents
class ConsentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    subject_ref: str = Field(..., min_length=1, max_length=128)
    subject_name: Optional[str] = Field(default=None, max_length=255)
    subject_email: Optional[EmailStr] = None
    subject_phone: Optional[str] = Field(default=None, max_length=32)
    purpose_id: Optional[UUID] = None
    purpose_code: Optional[str] = None
    status: str = "granted"
    channel: str = "web"
    source_system: Optional[str] = Field(default=None, max_length=128)
    policy_version: Optional[str] = Field(default=None, max_length=32)
    locale: Optional[str] = None
    expires_at: Optional[datetime] = None
    extra: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("status")
    @classmethod
    def _status(cls, v):
        if v not in ("granted", "denied"):
            raise ValueError("status must be granted or denied")
        return v

    @field_validator("channel")
    @classmethod
    def _channel(cls, v):
        return _check_channel(v)


class ConsentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    subject_name: Optional[str] = Field(default=None, max_length=255)
    subject_email: Optional[EmailStr] = None
    subject_phone: Optional[str] = Field(default=None, max_length=32)
    status: Optional[str] = None
    policy_version: Optional[str] = Field(default=None, max_length=32)
    expires_at: Optional[datetime] = None
    extra: Optional[Dict[str, Any]] = None
    reason: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("status")
    @classmethod
    def _status(cls, v):
        if v is not None and v not in CONSENT_STATUSES:
            raise ValueError(f"status must be one of {list(CONSENT_STATUSES)}")
        return v


class WithdrawRequest(BaseModel):
    reason: Optional[str] = Field(default=None, max_length=1000)
    channel: Optional[str] = None

    @field_validator("channel")
    @classmethod
    def _channel(cls, v):
        return _check_channel(v)


class ConsentHistoryOut(_ORM):
    id: UUID
    action: str
    from_status: Optional[str]
    to_status: Optional[str]
    channel: Optional[str]
    actor: Optional[str]
    reason: Optional[str]
    proof_hash: Optional[str]
    created_at: datetime


class ConsentOut(_ORM):
    id: UUID
    subject_ref: str
    subject_name: Optional[str]
    subject_email: Optional[str]
    subject_phone: Optional[str]
    purpose_id: UUID
    purpose_code: Optional[str] = None
    purpose_version: int
    status: str
    channel: str
    source_system: Optional[str]
    policy_version: Optional[str]
    locale: Optional[str]
    granted_at: Optional[datetime]
    withdrawn_at: Optional[datetime]
    expires_at: Optional[datetime]
    extra: Dict[str, Any]
    proof_hash: str
    created_by: Optional[str]
    created_at: datetime
    updated_at: datetime


class ConsentPage(BaseModel):
    total: int
    items: List[ConsentOut]


class SubjectConsentState(BaseModel):
    """Latest state per purpose for one subject (what a channel needs to render)."""
    subject_ref: str
    consents: Dict[str, Dict[str, Any]]


class IntegrationConsentBatch(BaseModel):
    """One call records the subject's choice for several purposes at once."""
    model_config = ConfigDict(extra="forbid")
    subject_ref: str = Field(..., min_length=1, max_length=128)
    subject_name: Optional[str] = Field(default=None, max_length=255)
    subject_email: Optional[EmailStr] = None
    subject_phone: Optional[str] = Field(default=None, max_length=32)
    choices: Dict[str, bool] = Field(..., description="purpose_code -> granted?")
    channel: Optional[str] = None
    source_system: Optional[str] = Field(default=None, max_length=128)
    policy_version: Optional[str] = Field(default=None, max_length=32)
    locale: Optional[str] = None
    extra: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("channel")
    @classmethod
    def _channel(cls, v):
        return _check_channel(v)

    @field_validator("choices")
    @classmethod
    def _choices(cls, v):
        if not v:
            raise ValueError("choices must not be empty")
        return v


class IntegrationWithdraw(BaseModel):
    model_config = ConfigDict(extra="forbid")
    subject_ref: str = Field(..., min_length=1, max_length=128)
    purpose_codes: Optional[List[str]] = Field(default=None, description="Omit to withdraw every purpose")
    reason: Optional[str] = Field(default=None, max_length=1000)
    channel: Optional[str] = None

    @field_validator("channel")
    @classmethod
    def _channel(cls, v):
        return _check_channel(v)


class ConsentStats(BaseModel):
    total: int
    by_status: Dict[str, int]
    by_channel: Dict[str, int]
    by_purpose: Dict[str, int]
    subjects: int
    expiring_30d: int
