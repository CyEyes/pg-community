"""Cookie Service — public (SDK / mobile / AMP) endpoints.

Forked from PrivaGuard cookie_service. These endpoints have NO authentication and are gated by an opaque `domain_key`
plus the per-domain `allowed_origins` allowlist. CORS is open at the FastAPI
level; origin enforcement happens here.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.i18n import AppError
from app.db.session import get_db as get_db_session
from app.models.cookie import CookieDomain
from app.schemas.cookie import (
    CookieConsentSubmit,
    CookieConsentSubmitResult,
    CookiePublicConfig,
)
from app.services.cookie_logic import (
    build_public_config,
    detect_gpc,
    latest_record,
    origin_allowed,
    record_consent,
)


logger = logging.getLogger(__name__)
router = APIRouter()


def _load_domain(db: Session, domain_key: UUID) -> CookieDomain:
    domain = db.query(CookieDomain).filter(CookieDomain.domain_key == domain_key).first()
    if not domain:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    if domain.status != "active":
        raise AppError(410, "cookie.domain_inactive")
    return domain


def _country_from_request(request: Request) -> Optional[str]:
    """CDN-friendly geo headers."""
    for h in ("cf-ipcountry", "x-vercel-ip-country", "x-country-code"):
        v = request.headers.get(h)
        if v:
            return v.upper()[:2]
    return None


# ----------------------------------------------------------------------
# Configuration
# ----------------------------------------------------------------------
@router.get("/public/{domain_key}/config", response_model=CookiePublicConfig)
def public_config(
    domain_key: UUID,
    request: Request,
    visitor_id: Optional[str] = None,
    country: Optional[str] = None,
    db: Session = Depends(get_db_session),
):
    domain = _load_domain(db, domain_key)
    cc = country or _country_from_request(request) or domain.region_default
    return build_public_config(db, domain, visitor_id=visitor_id, country_code=cc)


# ----------------------------------------------------------------------
# Submit consent (web — SDK)
# ----------------------------------------------------------------------
@router.post("/public/{domain_key}/consent", response_model=CookieConsentSubmitResult)
def public_submit(
    domain_key: UUID,
    payload: CookieConsentSubmit,
    request: Request,
    db: Session = Depends(get_db_session),
):
    domain = _load_domain(db, domain_key)
    origin = request.headers.get("origin")
    if not origin_allowed(domain, origin):
        raise AppError(403, "cookie.origin_not_allowed")

    forwarded = request.headers.get("x-forwarded-for") or (request.client.host if request.client else None)
    gpc = detect_gpc(request.headers) if domain.respect_gpc else False

    # GPC: when the domain honours GPC (Sec-GPC: 1) we force reject of all
    # non-required categories. Per CCPA/CPRA + draft IETF "Sec-GPC" spec, the
    # user-agent signal is treated as a legally-binding opt-out that overrides
    # in-page UI clicks. Withdraw passes through unchanged.
    if gpc and payload.action != "withdraw":
        cleared: Dict[str, bool] = {}
        for cat in domain.categories:
            cleared[cat.code] = bool(cat.is_required)
        payload.choices = cleared
        payload.action = "reject_all"

    rec = record_consent(
        db=db,
        domain=domain,
        visitor_id=payload.visitor_id,
        choices=payload.choices or {},
        action=payload.action,
        locale=payload.locale,
        policy_version=payload.policy_version,
        ip=forwarded,
        user_agent=request.headers.get("user-agent"),
        origin=origin,
        platform=(payload.platform or "web").lower(),
        app_version=payload.app_version,
        country_code=(payload.country_code or _country_from_request(request) or domain.region_default),
        gpc_signal=gpc,
    )

    return CookieConsentSubmitResult(
        record_id=rec.id,
        visitor_id=rec.visitor_id,
        banner_version=rec.banner_version,
        banner_variant_id=rec.banner_variant_id,
        recorded_at=rec.created_at,
        proof_hash=rec.proof_hash,
        expires_at=rec.expires_at,
        action=rec.action,
    )


# ----------------------------------------------------------------------
# Mobile-specific consent (iOS / Android / RN / Flutter)
# ----------------------------------------------------------------------
@router.post("/public/{domain_key}/consent/mobile", response_model=CookieConsentSubmitResult)
def public_submit_mobile(
    domain_key: UUID,
    payload: CookieConsentSubmit,
    request: Request,
    db: Session = Depends(get_db_session),
):
    if not payload.platform:
        payload.platform = "mobile"
    return public_submit(domain_key=domain_key, payload=payload, request=request, db=db)


# ----------------------------------------------------------------------
# Withdraw
# ----------------------------------------------------------------------
@router.post("/public/{domain_key}/withdraw", response_model=CookieConsentSubmitResult)
def public_withdraw(
    domain_key: UUID,
    payload: CookieConsentSubmit,
    request: Request,
    db: Session = Depends(get_db_session),
):
    domain = _load_domain(db, domain_key)
    origin = request.headers.get("origin")
    if not origin_allowed(domain, origin):
        raise AppError(403, "cookie.origin_not_allowed")

    cleared: Dict[str, bool] = {}
    for cat in domain.categories:
        cleared[cat.code] = bool(cat.is_required)
    forwarded = request.headers.get("x-forwarded-for") or (request.client.host if request.client else None)
    rec = record_consent(
        db=db,
        domain=domain,
        visitor_id=payload.visitor_id,
        choices=cleared,
        action="withdraw",
        locale=payload.locale,
        policy_version=payload.policy_version,
        ip=forwarded,
        user_agent=request.headers.get("user-agent"),
        origin=origin,
        platform=(payload.platform or "web").lower(),
        app_version=payload.app_version,
        country_code=(payload.country_code or _country_from_request(request) or domain.region_default),
        gpc_signal=False,
    )

    return CookieConsentSubmitResult(
        record_id=rec.id,
        visitor_id=rec.visitor_id,
        banner_version=rec.banner_version,
        banner_variant_id=rec.banner_variant_id,
        recorded_at=rec.created_at,
        proof_hash=rec.proof_hash,
        expires_at=rec.expires_at,
        action=rec.action,
    )


# ----------------------------------------------------------------------
# Read state
# ----------------------------------------------------------------------
@router.get("/public/{domain_key}/state", response_model=Dict[str, Any])
def public_state(
    domain_key: UUID,
    visitor_id: str,
    db: Session = Depends(get_db_session),
):
    domain = _load_domain(db, domain_key)
    rec = latest_record(db, domain.id, visitor_id)
    default_v = (
        next((b for b in domain.banners if b.is_default), None) or (domain.banners[0] if domain.banners else None)
    )
    default_version = default_v.version if default_v else 1
    if not rec:
        return {"found": False, "banner_version": default_version}
    return {
        "found": True,
        "visitor_id": rec.visitor_id,
        "choices": rec.choices,
        "action": rec.action,
        "banner_version": rec.banner_version,
        "banner_variant_id": str(rec.banner_variant_id) if rec.banner_variant_id else None,
        "platform": rec.platform,
        "recorded_at": rec.created_at.isoformat(),
        "expires_at": rec.expires_at.isoformat() if rec.expires_at else None,
        "stale": rec.banner_version != default_version,
    }


# ----------------------------------------------------------------------
# AMP consent endpoint
#   <amp-consent> hits this URL with a JSON body and expects either
#   {"promptIfUnknown": true} or the consent state inline.
# ----------------------------------------------------------------------
@router.get("/public/{domain_key}/amp-consent", response_model=Dict[str, Any])
def amp_consent(
    domain_key: UUID,
    request: Request,
    visitor_id: Optional[str] = None,
    db: Session = Depends(get_db_session),
):
    domain = _load_domain(db, domain_key)
    rec = latest_record(db, domain.id, visitor_id) if visitor_id else None
    if not rec or rec.action == "withdraw":
        return {"promptIfUnknown": True, "expireCache": False}
    return {
        "promptIfUnknown": False,
        "consentRequired": True,
        "consentStateValue": rec.action,
        "consentString": rec.proof_hash,
        "expireCache": False,
    }
