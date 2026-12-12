"""Cookie consent business logic — service layer.

Responsibilities:
- Build the public SDK config payload
- Record consent submissions with tamper-detection proof_hash (Đ.18, Đ.19)
- Compute analytics (split by action / locale / platform / country)
- Honour GPC ("Sec-GPC: 1") signal when domain.respect_gpc=True

Forked from PrivaGuard cookie_service. A/B banner variants and per-country
region rules are Enterprise features: Community always serves the default banner.
"""
from __future__ import annotations

import hashlib
import logging
from datetime import timedelta
from typing import Any, Dict, List, Optional
from uuid import UUID, uuid4

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import canonical_proof
from app.db.types import utcnow
from app.models.cookie import (
    CookieBannerConfig,
    CookieCategory,
    CookieConsentRecord,
    CookieDomain,
)


logger = logging.getLogger(__name__)


# ====================================================================
# Helpers
# ====================================================================
def truncate_ip(ip: Optional[str]) -> Optional[str]:
    """Privacy-by-design: truncate IPv4 /24 or IPv6 /48 (data minimisation, PDP Law 91/2025)."""
    if not ip:
        return None
    ip = ip.split(",")[0].strip()
    if ":" in ip:
        parts = ip.split(":")
        return ":".join(parts[:3]) + "::"
    parts = ip.split(".")
    if len(parts) == 4:
        return f"{parts[0]}.{parts[1]}.{parts[2]}.0"
    return ip


def hash_subject(visitor_id: str) -> str:
    return hashlib.sha256(f"pg-cookie:{visitor_id}".encode("utf-8")).hexdigest()


def detect_gpc(headers) -> bool:
    """Browsers signal GPC via either `Sec-GPC: 1` or `DNT: 1` (older)."""
    for h in ("sec-gpc", "x-gpc"):
        v = headers.get(h)
        if v and str(v).strip() == "1":
            return True
    return False


# ====================================================================
# Defaults
# ====================================================================
DEFAULT_CATEGORIES: List[Dict[str, Any]] = [
    {
        "code": "necessary",
        "label_i18n": {"vi": "Bắt buộc", "en": "Necessary", "ko": "필수", "zh": "必要"},
        "description_i18n": {
            "vi": "Cookie cần thiết để website hoạt động cơ bản (xác thực, phiên đăng nhập). Không thể tắt.",
            "en": "Cookies required for the website to operate (auth, session). Cannot be disabled.",
            "ko": "웹사이트 작동에 필요한 쿠키 (인증, 세션). 비활성화할 수 없습니다.",
            "zh": "网站运行所必需的 Cookie（身份验证、会话）。无法禁用。",
        },
        "is_required": True,
        "default_opt_in": True,
        "sort_order": 1,
        "gcm_signal": "security_storage",
    },
    {
        "code": "functional",
        "label_i18n": {"vi": "Chức năng", "en": "Functional", "ko": "기능", "zh": "功能"},
        "description_i18n": {
            "vi": "Cookie nhớ tuỳ chọn của bạn (ngôn ngữ, vùng, giao diện) để cải thiện trải nghiệm.",
            "en": "Cookies that remember your preferences (language, region, theme).",
            "ko": "환경설정(언어, 지역, 테마)을 기억하는 쿠키.",
            "zh": "记住您偏好（语言、地区、主题）的 Cookie。",
        },
        "is_required": False,
        "default_opt_in": False,
        "sort_order": 2,
        "gcm_signal": "functionality_storage",
    },
    {
        "code": "analytics",
        "label_i18n": {"vi": "Phân tích", "en": "Analytics", "ko": "분석", "zh": "分析"},
        "description_i18n": {
            "vi": "Cookie giúp đo lường lượt truy cập và hành vi tổng hợp để cải thiện sản phẩm.",
            "en": "Cookies that measure aggregated traffic and behaviour to improve our product.",
            "ko": "제품 개선을 위해 집계된 트래픽과 행동을 측정하는 쿠키.",
            "zh": "用于测量汇总流量和行为以改进产品的 Cookie。",
        },
        "is_required": False,
        "default_opt_in": False,
        "sort_order": 3,
        "gcm_signal": "analytics_storage",
    },
    {
        "code": "advertising",
        "label_i18n": {"vi": "Quảng cáo", "en": "Advertising", "ko": "광고", "zh": "广告"},
        "description_i18n": {
            "vi": "Cookie phục vụ quảng cáo cá nhân hoá hoặc đo lường hiệu quả quảng cáo.",
            "en": "Cookies that serve personalised advertising or measure ad effectiveness.",
            "ko": "맞춤형 광고를 제공하거나 광고 효과를 측정하는 쿠키.",
            "zh": "提供个性化广告或衡量广告效果的 Cookie。",
        },
        "is_required": False,
        "default_opt_in": False,
        "sort_order": 4,
        "gcm_signal": "ad_storage",
    },
]


DEFAULT_BANNER_TEXT: Dict[str, Dict[str, str]] = {
    "title_i18n": {
        "vi": "Chúng tôi tôn trọng quyền riêng tư của bạn",
        "en": "We respect your privacy",
        "ko": "귀하의 개인정보를 존중합니다",
        "zh": "我们尊重您的隐私",
    },
    "body_i18n": {
        "vi": "Chúng tôi sử dụng cookie để cung cấp dịch vụ, phân tích và cá nhân hoá trải nghiệm. Bạn có thể chấp nhận tất cả, từ chối tất cả, hoặc chọn theo từng mục đích.",
        "en": "We use cookies to provide services, analytics, and personalisation. You can accept all, reject all, or choose by purpose.",
        "ko": "당사는 서비스 제공, 분석 및 개인화를 위해 쿠키를 사용합니다. 모두 허용, 모두 거부 또는 목적별로 선택할 수 있습니다.",
        "zh": "我们使用 Cookie 来提供服务、进行分析和个性化。您可以全部接受、全部拒绝或按用途选择。",
    },
    "btn_accept_i18n": {"vi": "Chấp nhận tất cả", "en": "Accept all", "ko": "모두 허용", "zh": "全部接受"},
    "btn_reject_i18n": {"vi": "Từ chối tất cả", "en": "Reject all", "ko": "모두 거부", "zh": "全部拒绝"},
    "btn_prefs_i18n": {"vi": "Tuỳ chọn", "en": "Preferences", "ko": "환경설정", "zh": "偏好设置"},
    "btn_save_i18n": {"vi": "Lưu lựa chọn", "en": "Save choices", "ko": "선택 저장", "zh": "保存选择"},
}


def seed_defaults_for_domain(db: Session, domain: CookieDomain) -> None:
    """Create default 4 categories + a banner with localised copy if not present.

    flush-per-row to dodge SQLAlchemy 2.x insertmanyvalues sentinel issues
    with the project's custom UUID type.
    """
    if not domain.categories:
        for c in DEFAULT_CATEGORIES:
            db.add(CookieCategory(id=uuid4(), domain_id=domain.id, **c))
            db.flush()
    if not domain.banners:
        db.add(CookieBannerConfig(id=uuid4(), domain_id=domain.id, **DEFAULT_BANNER_TEXT))
        db.flush()
    db.commit()


# ====================================================================
# Banner selection
# ====================================================================
def pick_variant(domain: CookieDomain, visitor_id: Optional[str] = None) -> Optional[CookieBannerConfig]:
    """Community serves the default banner (A/B variants are an Enterprise feature)."""
    if not domain.banners:
        return None
    return next((b for b in domain.banners if b.is_default), domain.banners[0])


# ====================================================================
# Public config builder
# ====================================================================
def build_public_config(
    db: Session,
    domain: CookieDomain,
    visitor_id: Optional[str] = None,
    country_code: Optional[str] = None,
) -> Dict[str, Any]:
    cats = (
        db.query(CookieCategory)
        .filter(CookieCategory.domain_id == domain.id)
        .order_by(CookieCategory.sort_order.asc())
        .all()
    )
    cat_payload: List[Dict[str, Any]] = []
    for c in cats:
        cookies = [
            {
                "name": ck.name,
                "provider": ck.provider,
                "purpose_i18n": ck.purpose_i18n or {},
                "duration": ck.duration,
                "is_third_party": ck.is_third_party,
                "script_pattern": ck.script_pattern,
            }
            for ck in c.cookies
        ]
        cat_payload.append(
            {
                "code": c.code,
                "label_i18n": c.label_i18n or {},
                "description_i18n": c.description_i18n or {},
                "is_required": c.is_required,
                "default_opt_in": c.default_opt_in,
                "sort_order": c.sort_order,
                "gcm_signal": c.gcm_signal,
                "cookies": cookies,
            }
        )

    variant = pick_variant(domain, visitor_id)
    banner_payload: Dict[str, Any] = {}
    banner_version = 1
    banner_variant_id = None
    if variant is not None:
        banner_version = variant.version
        banner_variant_id = variant.id
        banner_payload = {
            "id": str(variant.id),
            "is_default": variant.is_default,
            "variant_label": variant.variant_label,
            "layout": variant.layout,
            "position": variant.position,
            "theme": variant.theme,
            "primary_color": variant.primary_color,
            "text_color": variant.text_color,
            "background_color": variant.background_color,
            "title_i18n": variant.title_i18n or {},
            "body_i18n": variant.body_i18n or {},
            "btn_accept_i18n": variant.btn_accept_i18n or {},
            "btn_reject_i18n": variant.btn_reject_i18n or {},
            "btn_prefs_i18n": variant.btn_prefs_i18n or {},
            "btn_save_i18n": variant.btn_save_i18n or {},
            "show_reject_all": variant.show_reject_all,
            "show_prefs_btn": variant.show_prefs_btn,
            "show_floating_button": variant.show_floating_button,
        }

    return {
        "domain_key": str(domain.domain_key),
        "domain": domain.domain,
        "default_locale": domain.default_locale,
        "policy_url": domain.policy_url,
        "auto_block": domain.auto_block,
        "gcm_enabled": domain.gcm_enabled,
        "consent_ttl_days": domain.consent_ttl_days,
        "share_scope": domain.share_scope,
        "respect_gpc": domain.respect_gpc,
        "region_applied": None,
        "region_default_action": None,
        "banner_version": banner_version,
        "banner_variant_id": banner_variant_id,
        "banner": banner_payload,
        "categories": cat_payload,
    }


# ====================================================================
# Record submit
# ====================================================================
def record_consent(
    db: Session,
    domain: CookieDomain,
    visitor_id: Optional[str],
    choices: Dict[str, bool],
    action: str,
    locale: Optional[str],
    policy_version: Optional[str],
    ip: Optional[str],
    user_agent: Optional[str],
    origin: Optional[str],
    platform: str = "web",
    app_version: Optional[str] = None,
    country_code: Optional[str] = None,
    gpc_signal: bool = False,
    banner_variant_id: Optional[UUID] = None,
) -> CookieConsentRecord:
    if not visitor_id:
        visitor_id = str(uuid4())

    variant = pick_variant(domain, visitor_id)
    banner_version = variant.version if variant else 1
    if banner_variant_id is None and variant is not None:
        banner_variant_id = variant.id

    expires_at = None
    if domain.consent_ttl_days and domain.consent_ttl_days > 0:
        expires_at = utcnow() + timedelta(days=domain.consent_ttl_days)

    payload = {
        "domain_id": str(domain.id),
        "visitor_id": visitor_id,
        "choices": choices,
        "action": action,
        "banner_version": banner_version,
        "banner_variant_id": str(banner_variant_id) if banner_variant_id else None,
        "policy_version": policy_version,
        "locale": locale,
        "origin": origin,
        "platform": platform,
        "app_version": app_version,
        "country_code": country_code,
        "gpc_signal": gpc_signal,
    }
    proof = canonical_proof(payload)

    rec = CookieConsentRecord(
        id=uuid4(),
        domain_id=domain.id,
        visitor_id=visitor_id,
        subject_id_hash=hash_subject(visitor_id),
        banner_version=banner_version,
        banner_variant_id=banner_variant_id,
        policy_version=policy_version,
        choices=choices or {},
        action=action,
        locale=locale,
        ip_truncated=truncate_ip(ip),
        user_agent=user_agent,
        origin=origin,
        proof_hash=proof,
        platform=platform or "web",
        app_version=app_version,
        country_code=country_code,
        gpc_signal=gpc_signal,
        expires_at=expires_at,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    logger.info(
        "Recorded cookie consent domain=%s visitor=%s action=%s platform=%s gpc=%s proof=%s",
        domain.domain, visitor_id, action, platform, gpc_signal, proof[:12],
    )
    return rec


def latest_record(db: Session, domain_id: UUID, visitor_id: str) -> Optional[CookieConsentRecord]:
    return (
        db.query(CookieConsentRecord)
        .filter(
            CookieConsentRecord.domain_id == domain_id,
            CookieConsentRecord.visitor_id == visitor_id,
        )
        .order_by(CookieConsentRecord.created_at.desc())
        .first()
    )


def origin_allowed(domain: CookieDomain, origin: Optional[str]) -> bool:
    """Suffix-match origin against domain.allowed_origins; empty list = open."""
    if not origin:
        return True
    allowed = domain.allowed_origins or []
    if not allowed:
        return True
    for entry in allowed:
        if not entry:
            continue
        entry = entry.strip().rstrip("/")
        # "*" is the universally-understood wildcard: an admin who sets
        # allowed_origins=["*"] means "accept from any origin" (like CORS *).
        # Without this, "*" would only ever match the literal origin "*" and
        # therefore block every real site — strictly worse than an empty list.
        if entry == "*":
            return True
        if origin.rstrip("/") == entry:
            return True
        try:
            host = origin.split("://", 1)[1].split("/", 1)[0]
        except Exception:
            host = origin
        if host.endswith(entry.replace("https://", "").replace("http://", "")):
            return True
    return False


# ====================================================================
# Analytics
# ====================================================================
def compute_analytics(db: Session, domain_id: UUID) -> Dict[str, Any]:
    base = db.query(CookieConsentRecord).filter(CookieConsentRecord.domain_id == domain_id)
    total = base.count()
    actions = ("accept_all", "reject_all", "custom", "withdraw", "update")
    counts: Dict[str, int] = {a: 0 for a in actions}
    for action, n in (
        db.query(CookieConsentRecord.action, func.count(CookieConsentRecord.id))
        .filter(CookieConsentRecord.domain_id == domain_id)
        .group_by(CookieConsentRecord.action)
        .all()
    ):
        counts[action] = int(n)

    by_locale: Dict[str, int] = {}
    for loc, n in (
        db.query(CookieConsentRecord.locale, func.count(CookieConsentRecord.id))
        .filter(CookieConsentRecord.domain_id == domain_id)
        .group_by(CookieConsentRecord.locale)
        .all()
    ):
        by_locale[loc or "unknown"] = int(n)

    by_platform: Dict[str, int] = {}
    for p, n in (
        db.query(CookieConsentRecord.platform, func.count(CookieConsentRecord.id))
        .filter(CookieConsentRecord.domain_id == domain_id)
        .group_by(CookieConsentRecord.platform)
        .all()
    ):
        by_platform[p or "web"] = int(n)

    by_country: Dict[str, int] = {}
    for c, n in (
        db.query(CookieConsentRecord.country_code, func.count(CookieConsentRecord.id))
        .filter(CookieConsentRecord.domain_id == domain_id)
        .group_by(CookieConsentRecord.country_code)
        .all()
    ):
        by_country[c or "unknown"] = int(n)

    by_variant: Dict[str, int] = {"default": total} if total else {}

    accept_rate = (counts["accept_all"] / total) if total else 0.0
    reject_rate = (counts["reject_all"] / total) if total else 0.0

    return {
        "domain_id": domain_id,
        "total_records": total,
        "accept_all": counts["accept_all"],
        "reject_all": counts["reject_all"],
        "custom": counts["custom"],
        "withdraw": counts["withdraw"],
        "update": counts["update"],
        "accept_rate": round(accept_rate, 4),
        "reject_rate": round(reject_rate, 4),
        "by_locale": by_locale,
        "by_action": counts,
        "by_platform": by_platform,
        "by_country": by_country,
        "by_variant": by_variant,
    }
