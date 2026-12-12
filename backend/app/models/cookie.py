"""Cookie Consent Management — ORM models (forked from PrivaGuard cookie_service v2).

Community edition keeps domains, categories, cookie definitions, the banner
designer and consent records. A/B variants, region rules, webhooks and the
cookie scanner are Enterprise features.

Legal mapping (see changenotes/2026-05-10-cookie-service-split-brd.md):
- Bộ Quy định nội bộ Đ.16, Đ.17, Đ.18, Đ.19, Đ.20
- PDP Law 91/2025/QH15 and NĐ 356/2025/NĐ-CP (in force 01/01/2026; NĐ 356 replaced
  NĐ 13/2023/NĐ-CP, whose Đ.11 this was first mapped to); NĐ 356/2025 Đ.11
- GDPR Art. 7, ePrivacy Art. 5(3)
- EDPB 05/2020, CNIL 2020-091, Google Consent Mode v2, IAB TCF 2.2, GPC
"""
import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.session import Base
from app.db.types import UUID, JSONType as JSONB, utcnow


def compat_enum_column(name, enum_values, **kwargs):
    """Enumerations are stored as short strings; values are validated by the schemas."""
    return Column(String(32), **kwargs)


# =====================================================================
# Domains
# =====================================================================
class CookieDomain(Base):
    __tablename__ = "cookie_domains"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    domain = Column(String(255), nullable=False, index=True)
    display_name = Column(String(255), nullable=True)
    domain_key = Column(UUID(), nullable=False, unique=True, default=uuid.uuid4, index=True)
    allowed_origins = Column(JSONB, nullable=False, default=list)
    default_locale = Column(String(8), nullable=False, default="vi")
    policy_url = Column(String(500), nullable=True)
    auto_block = Column(Boolean, nullable=False, default=True)
    gcm_enabled = Column(Boolean, nullable=False, default=False)
    # v2 additions ----------------------------------------------------
    consent_ttl_days = Column(Integer, nullable=False, default=365)
    force_renew = Column(Boolean, nullable=False, default=False)
    share_scope = compat_enum_column(
        "cookie_share_scope_enum",
        ["host_only", "subdomains"],
        nullable=False,
        default="host_only",
    )
    region_default = Column(String(2), nullable=True)
    respect_gpc = Column(Boolean, nullable=False, default=True)
    # ----------------------------------------------------------------
    status = compat_enum_column(
        "cookie_domain_status_enum",
        ["active", "paused", "archived"],
        nullable=False,
        default="active",
    )
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    categories = relationship("CookieCategory", back_populates="domain", cascade="all, delete-orphan")
    banners = relationship("CookieBannerConfig", back_populates="domain", cascade="all, delete-orphan")
    consent_records = relationship("CookieConsentRecord", back_populates="domain", cascade="all, delete-orphan")


# =====================================================================
# Categories (purposes — Đ.17)
# =====================================================================
class CookieCategory(Base):
    __tablename__ = "cookie_categories"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    domain_id = Column(UUID(), ForeignKey("cookie_domains.id", ondelete="CASCADE"), nullable=False, index=True)
    code = Column(String(64), nullable=False)
    label_i18n = Column(JSONB, nullable=False, default=dict)
    description_i18n = Column(JSONB, nullable=False, default=dict)
    is_required = Column(Boolean, nullable=False, default=False)
    default_opt_in = Column(Boolean, nullable=False, default=False)
    sort_order = Column(Integer, nullable=False, default=0)
    gcm_signal = Column(String(32), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    domain = relationship("CookieDomain", back_populates="categories")
    cookies = relationship("CookieDefinition", back_populates="category", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_cookie_categories_domain_code", "domain_id", "code", unique=True),)


# =====================================================================
# Cookie definitions (Đ.18(d) nội dung cụ thể đã đồng ý)
# =====================================================================
class CookieDefinition(Base):
    __tablename__ = "cookie_definitions"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    category_id = Column(UUID(), ForeignKey("cookie_categories.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    provider = Column(String(255), nullable=True)
    purpose_i18n = Column(JSONB, nullable=False, default=dict)
    duration = Column(String(64), nullable=True)
    is_third_party = Column(Boolean, nullable=False, default=False)
    script_pattern = Column(String(500), nullable=True)
    discovered_by_scan = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    category = relationship("CookieCategory", back_populates="cookies")


# =====================================================================
# Banner configs (one default banner per domain in Community)
# =====================================================================
class CookieBannerConfig(Base):
    __tablename__ = "cookie_banner_configs"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    domain_id = Column(UUID(), ForeignKey("cookie_domains.id", ondelete="CASCADE"), nullable=False, index=True)
    is_default = Column(Boolean, nullable=False, default=True, index=True)
    weight = Column(Integer, nullable=False, default=100)
    variant_label = Column(String(64), nullable=True)
    layout = compat_enum_column(
        "cookie_banner_layout_enum",
        ["bar", "modal", "popup", "sidebar"],
        nullable=False,
        default="modal",
    )
    position = compat_enum_column(
        "cookie_banner_position_enum",
        ["bottom", "top", "center", "bottom-left", "bottom-right"],
        nullable=False,
        default="bottom",
    )
    theme = compat_enum_column(
        "cookie_banner_theme_enum",
        ["light", "dark", "custom"],
        nullable=False,
        default="light",
    )
    primary_color = Column(String(16), nullable=False, default="#1f6feb")
    text_color = Column(String(16), nullable=False, default="#0f172a")
    background_color = Column(String(16), nullable=False, default="#ffffff")
    title_i18n = Column(JSONB, nullable=False, default=dict)
    body_i18n = Column(JSONB, nullable=False, default=dict)
    btn_accept_i18n = Column(JSONB, nullable=False, default=dict)
    btn_reject_i18n = Column(JSONB, nullable=False, default=dict)
    btn_prefs_i18n = Column(JSONB, nullable=False, default=dict)
    btn_save_i18n = Column(JSONB, nullable=False, default=dict)
    show_reject_all = Column(Boolean, nullable=False, default=True)
    show_prefs_btn = Column(Boolean, nullable=False, default=True)
    show_floating_button = Column(Boolean, nullable=False, default=True)
    version = Column(Integer, nullable=False, default=1)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    domain = relationship("CookieDomain", back_populates="banners")


# =====================================================================
# Consent records (Đ.18, Đ.19) — proof_hash for tamper detection
# =====================================================================
class CookieConsentRecord(Base):
    __tablename__ = "cookie_consent_records"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    domain_id = Column(UUID(), ForeignKey("cookie_domains.id", ondelete="CASCADE"), nullable=False, index=True)
    visitor_id = Column(String(64), nullable=False, index=True)
    subject_id_hash = Column(String(64), nullable=False, index=True)
    banner_version = Column(Integer, nullable=False, default=1)
    banner_variant_id = Column(UUID(), nullable=True, index=True)
    policy_version = Column(String(32), nullable=True)
    choices = Column(JSONB, nullable=False, default=dict)
    action = compat_enum_column(
        "cookie_consent_action_enum",
        ["accept_all", "reject_all", "custom", "withdraw", "update"],
        nullable=False,
        default="custom",
    )
    locale = Column(String(8), nullable=True)
    ip_truncated = Column(String(45), nullable=True)
    user_agent = Column(Text, nullable=True)
    origin = Column(String(255), nullable=True)
    proof_hash = Column(String(64), nullable=False)
    # v2 additions
    platform = Column(String(16), nullable=False, default="web")  # web|ios|android|amp|cms
    app_version = Column(String(32), nullable=True)
    country_code = Column(String(2), nullable=True)
    gpc_signal = Column(Boolean, nullable=False, default=False)
    expires_at = Column(DateTime, nullable=True, index=True)
    # ---
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)

    domain = relationship("CookieDomain", back_populates="consent_records")

    __table_args__ = (
        Index("ix_cookie_records_domain_visitor", "domain_id", "visitor_id", "created_at"),
    )
