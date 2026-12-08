"""Pydantic schemas for cookie consent (forked from PrivaGuard cookie_service v2)."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Dict, List, Optional
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class _ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# The SDK renders policy_url as a link and the banner colours into a <style>
# block on the customer's website, so both are checked here (V17).
_HEX_COLOR = re.compile(r"^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")


def _http_url(v: Optional[str]) -> Optional[str]:
    if v is None or not v.strip():
        return None
    v = v.strip()
    parts = urlsplit(v)
    if len(v) > 2048 or parts.scheme.lower() not in ("http", "https") or not parts.netloc:
        raise ValueError("policy_url must be an http(s) URL")
    return v


_ENUMS = {
    "layout": ("bar", "modal", "popup", "sidebar"),
    "position": ("bottom", "top", "center", "bottom-left", "bottom-right"),
    "theme": ("light", "dark", "custom"),
    "share_scope": ("host_only", "subdomains"),
    "status": ("active", "paused", "archived"),
    "action": ("accept_all", "reject_all", "custom", "withdraw", "update"),
}


def _enum(field: str, v: Optional[str]) -> Optional[str]:
    """Enumerations are plain strings in the database, so they are checked here."""
    if v is not None and v not in _ENUMS[field]:
        raise ValueError(f"{field} must be one of {list(_ENUMS[field])}")
    return v


def _hex_color(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    if not _HEX_COLOR.match(v.strip()):
        raise ValueError("colour must be a hex value such as #1f6feb")
    return v.strip()


# ===== Domains =====
class CookieDomainCreate(BaseModel):
    # Unknown fields are rejected so a client cannot write other columns.
    model_config = ConfigDict(extra="forbid")

    domain: str = Field(..., min_length=3, max_length=255)
    display_name: Optional[str] = None
    allowed_origins: List[str] = Field(default_factory=list)
    default_locale: str = "vi"
    policy_url: Optional[str] = None
    auto_block: bool = True
    gcm_enabled: bool = False
    consent_ttl_days: int = 365
    share_scope: str = "host_only"
    region_default: Optional[str] = None
    respect_gpc: bool = True

    @field_validator("policy_url")
    @classmethod
    def _policy_url(cls, v: Optional[str]) -> Optional[str]:
        return _http_url(v)

    @field_validator("share_scope")
    @classmethod
    def _share_scope(cls, v: Optional[str]) -> Optional[str]:
        return _enum("share_scope", v)


class CookieDomainUpdate(BaseModel):
    domain: Optional[str] = None
    display_name: Optional[str] = None
    allowed_origins: Optional[List[str]] = None
    default_locale: Optional[str] = None
    policy_url: Optional[str] = None
    auto_block: Optional[bool] = None
    gcm_enabled: Optional[bool] = None
    consent_ttl_days: Optional[int] = None
    force_renew: Optional[bool] = None
    share_scope: Optional[str] = None
    region_default: Optional[str] = None
    respect_gpc: Optional[bool] = None
    status: Optional[str] = None

    @field_validator("policy_url")
    @classmethod
    def _policy_url(cls, v: Optional[str]) -> Optional[str]:
        return _http_url(v)

    @field_validator("share_scope")
    @classmethod
    def _share_scope(cls, v: Optional[str]) -> Optional[str]:
        return _enum("share_scope", v)

    @field_validator("status")
    @classmethod
    def _status(cls, v: Optional[str]) -> Optional[str]:
        return _enum("status", v)


class CookieDomainOut(_ORM):
    id: UUID
    domain: str
    display_name: Optional[str]
    domain_key: UUID
    allowed_origins: List[str] = []
    default_locale: str
    policy_url: Optional[str]
    auto_block: bool
    gcm_enabled: bool
    consent_ttl_days: int
    force_renew: bool
    share_scope: str
    region_default: Optional[str]
    respect_gpc: bool
    status: str
    created_at: datetime
    updated_at: datetime


# ===== Categories =====
class CookieCategoryCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    label_i18n: Dict[str, str] = Field(default_factory=dict)
    description_i18n: Dict[str, str] = Field(default_factory=dict)
    is_required: bool = False
    default_opt_in: bool = False
    sort_order: int = 0
    gcm_signal: Optional[str] = None

    @field_validator("gcm_signal")
    @classmethod
    def _gcm(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        allowed = {
            "ad_storage",
            "analytics_storage",
            "ad_user_data",
            "ad_personalization",
            "functionality_storage",
            "personalization_storage",
            "security_storage",
        }
        if v not in allowed:
            raise ValueError(f"gcm_signal must be one of {sorted(allowed)}")
        return v


class CookieCategoryUpdate(BaseModel):
    code: Optional[str] = None
    label_i18n: Optional[Dict[str, str]] = None
    description_i18n: Optional[Dict[str, str]] = None
    is_required: Optional[bool] = None
    default_opt_in: Optional[bool] = None
    sort_order: Optional[int] = None
    gcm_signal: Optional[str] = None


class CookieCategoryOut(_ORM):
    id: UUID
    domain_id: UUID
    code: str
    label_i18n: Dict[str, str] = {}
    description_i18n: Dict[str, str] = {}
    is_required: bool
    default_opt_in: bool
    sort_order: int
    gcm_signal: Optional[str]
    created_at: datetime
    updated_at: datetime


# ===== Cookie Definitions =====
class CookieDefinitionCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    provider: Optional[str] = None
    purpose_i18n: Dict[str, str] = Field(default_factory=dict)
    duration: Optional[str] = None
    is_third_party: bool = False
    script_pattern: Optional[str] = None


class CookieDefinitionUpdate(BaseModel):
    name: Optional[str] = None
    provider: Optional[str] = None
    purpose_i18n: Optional[Dict[str, str]] = None
    duration: Optional[str] = None
    is_third_party: Optional[bool] = None
    script_pattern: Optional[str] = None


class CookieDefinitionOut(_ORM):
    id: UUID
    category_id: UUID
    name: str
    provider: Optional[str]
    purpose_i18n: Dict[str, str] = {}
    duration: Optional[str]
    is_third_party: bool
    script_pattern: Optional[str]
    discovered_by_scan: bool
    created_at: datetime
    updated_at: datetime


# ===== Banner config =====
class CookieBannerConfigUpsert(BaseModel):
    is_default: Optional[bool] = None
    weight: Optional[int] = None
    variant_label: Optional[str] = None
    layout: Optional[str] = "modal"
    position: Optional[str] = "bottom"
    theme: Optional[str] = "light"
    primary_color: Optional[str] = "#1f6feb"
    text_color: Optional[str] = "#0f172a"
    background_color: Optional[str] = "#ffffff"
    title_i18n: Dict[str, str] = Field(default_factory=dict)
    body_i18n: Dict[str, str] = Field(default_factory=dict)
    btn_accept_i18n: Dict[str, str] = Field(default_factory=dict)
    btn_reject_i18n: Dict[str, str] = Field(default_factory=dict)
    btn_prefs_i18n: Dict[str, str] = Field(default_factory=dict)
    btn_save_i18n: Dict[str, str] = Field(default_factory=dict)
    show_reject_all: bool = True
    show_prefs_btn: bool = True
    show_floating_button: bool = True

    @field_validator("primary_color", "text_color", "background_color")
    @classmethod
    def _colors(cls, v: Optional[str]) -> Optional[str]:
        return _hex_color(v)

    @field_validator("layout", "position", "theme")
    @classmethod
    def _enums(cls, v: Optional[str], info) -> Optional[str]:
        return _enum(info.field_name, v)


class CookieBannerConfigOut(_ORM):
    id: UUID
    domain_id: UUID
    is_default: bool
    weight: int
    variant_label: Optional[str]
    layout: str
    position: str
    theme: str
    primary_color: str
    text_color: str
    background_color: str
    title_i18n: Dict[str, str] = {}
    body_i18n: Dict[str, str] = {}
    btn_accept_i18n: Dict[str, str] = {}
    btn_reject_i18n: Dict[str, str] = {}
    btn_prefs_i18n: Dict[str, str] = {}
    btn_save_i18n: Dict[str, str] = {}
    show_reject_all: bool
    show_prefs_btn: bool
    show_floating_button: bool
    version: int
    published_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


# ===== Consent Records =====
class CookieConsentRecordOut(_ORM):
    id: UUID
    domain_id: UUID
    visitor_id: str
    subject_id_hash: str
    banner_version: int
    banner_variant_id: Optional[UUID]
    policy_version: Optional[str]
    choices: Dict[str, Any] = {}
    action: str
    locale: Optional[str]
    ip_truncated: Optional[str]
    user_agent: Optional[str]
    origin: Optional[str]
    proof_hash: str
    platform: str
    app_version: Optional[str]
    country_code: Optional[str]
    gpc_signal: bool
    expires_at: Optional[datetime]
    created_at: datetime


class CookieConsentSubmit(BaseModel):
    visitor_id: Optional[str] = None
    choices: Dict[str, bool] = Field(default_factory=dict)
    action: str = "custom"
    locale: Optional[str] = None
    policy_version: Optional[str] = None
    # mobile-specific (ignored for web)
    platform: Optional[str] = None  # web|ios|android|amp|cms
    app_version: Optional[str] = None
    country_code: Optional[str] = None

    @field_validator("action")
    @classmethod
    def _action(cls, v: str) -> str:
        return _enum("action", v)


class CookieConsentSubmitResult(BaseModel):
    record_id: UUID
    visitor_id: str
    banner_version: int
    banner_variant_id: Optional[UUID] = None
    recorded_at: datetime
    proof_hash: str
    expires_at: Optional[datetime] = None
    action: str


# ===== Public payload =====
class CookiePublicConfig(BaseModel):
    domain_key: UUID
    domain: str
    default_locale: str
    policy_url: Optional[str]
    auto_block: bool
    gcm_enabled: bool
    consent_ttl_days: int
    share_scope: str
    respect_gpc: bool
    region_applied: Optional[str] = None
    region_default_action: Optional[str] = None
    banner_version: int
    banner_variant_id: Optional[UUID] = None
    banner: Dict[str, Any]
    categories: List[Dict[str, Any]]


# ===== Analytics =====
class CookieAnalyticsOut(BaseModel):
    domain_id: UUID
    total_records: int
    accept_all: int
    reject_all: int
    custom: int
    withdraw: int
    update: int
    accept_rate: float
    reject_rate: float
    by_locale: Dict[str, int] = {}
    by_action: Dict[str, int] = {}
    by_platform: Dict[str, int] = {}
    by_country: Dict[str, int] = {}
    by_variant: Dict[str, int] = {}
