"""Edition information and the DPO dashboard summary."""
from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_reader
from app.core.config import EDITION, VERSION, settings
from app.db.session import get_db
from app.models.cookie import CookieConsentRecord, CookieDomain
from app.models.user import User
from app.services import consent_logic, dsar_logic

router = APIRouter()

COMMUNITY_FEATURES = ["consent_management", "dsar_management", "cookie_consent", "multi_language", "openapi_integration"]

# Modules of PrivaGuard Enterprise; the DPO portal shows them locked with an upgrade notice.
ENTERPRISE_FEATURES = [
    "ropa",
    "data_mapping",
    "dpia",
    "it_systems",
    "cross_border_transfer",
    "compliance_assessment",
    "privacy_intelligence",
    "approval_workflow",
    "workflow_builder",
    "incident_response",
    "vendor_management",
    "ai_assistant",
    "audit_reports",
    "sso_mfa",
    "consent_ocr_import",
    "dsar_identity_verification",
    "cookie_scanner",
    "cookie_ab_testing",
    "cookie_region_rules",
    "webhooks",
]


@router.get("/edition", summary="Edition, version and upgrade contact (public)")
def edition() -> Dict[str, Any]:
    return {
        "product": "PrivaGuard",
        "edition": EDITION,
        "version": VERSION,
        "features": COMMUNITY_FEATURES,
        "enterprise_features": ENTERPRISE_FEATURES,
        "locales": settings.SUPPORTED_LOCALES,
        "default_locale": settings.DEFAULT_LOCALE,
        "upgrade": {"email": settings.UPGRADE_CONTACT_EMAIL, "url": settings.UPGRADE_URL, "vendor": "CyEyes"},
    }


@router.get("/dashboard/summary", summary="Counters for the DPO dashboard")
def dashboard(db: Session = Depends(get_db), _: User = Depends(require_reader)) -> Dict[str, Any]:
    return {
        "consents": consent_logic.stats(db),
        "dsar": dsar_logic.stats(db),
        "cookies": {
            "domains": db.query(func.count(CookieDomain.id)).filter(CookieDomain.status != "archived").scalar() or 0,
            "records": db.query(func.count(CookieConsentRecord.id)).scalar() or 0,
            "by_action": {
                str(k): int(n)
                for k, n in db.query(CookieConsentRecord.action, func.count(CookieConsentRecord.id))
                .group_by(CookieConsentRecord.action)
                .all()
            },
        },
    }
