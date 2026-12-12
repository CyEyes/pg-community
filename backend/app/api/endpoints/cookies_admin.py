"""Cookie consent — DPO endpoints under /api/v1/cookies/* (forked from PrivaGuard cookie_service).

Community: domains, categories, cookie definitions, banner designer, embed
snippet, consent records, export and analytics. A/B variants, region rules,
webhooks and the cookie scanner are PrivaGuard Enterprise features.
"""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import require_reader
from app.core.i18n import AppError
from app.core.config import settings
from app.core.content_disposition import content_disposition
from app.core.csv_safe import csv_cell
from app.db.session import get_db as get_db_session
from app.db.types import utcnow
from app.models.cookie import (
    CookieBannerConfig,
    CookieCategory,
    CookieConsentRecord,
    CookieDefinition,
    CookieDomain,
)
from app.models.user import User
from app.schemas.cookie import (
    CookieAnalyticsOut,
    CookieBannerConfigOut,
    CookieBannerConfigUpsert,
    CookieCategoryCreate,
    CookieCategoryOut,
    CookieCategoryUpdate,
    CookieConsentRecordOut,
    CookieDefinitionCreate,
    CookieDefinitionOut,
    CookieDefinitionUpdate,
    CookieDomainCreate,
    CookieDomainOut,
    CookieDomainUpdate,
)
from app.services.cookie_logic import (
    DEFAULT_BANNER_TEXT,
    compute_analytics,
    seed_defaults_for_domain,
)

router = APIRouter()


def _assert_domain_free(db: Session, domain: str, exclude_id: Optional[UUID] = None) -> None:
    """One live (non-archived) record per domain name (N12)."""
    q = db.query(CookieDomain.id).filter(
        CookieDomain.domain == domain, CookieDomain.status != "archived"
    )
    if exclude_id is not None:
        q = q.filter(CookieDomain.id != exclude_id)
    if q.first():
        raise AppError(409, "common.conflict", resource="cookie_domain")


# ============================== Domains ==============================
@router.get("/domains", response_model=List[CookieDomainOut])
def list_domains(
    skip: int = 0,
    limit: int = 100,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db_session),
    user: User = Depends(require_reader),
):
    q = db.query(CookieDomain)
    if status_filter:
        q = q.filter(CookieDomain.status == status_filter)
    return q.order_by(CookieDomain.created_at.desc()).offset(skip).limit(limit).all()


@router.post("/domains", response_model=CookieDomainOut, status_code=201)
def create_domain(
    payload: CookieDomainCreate,
    db: Session = Depends(get_db_session),
    user: User = Depends(require_reader),
):
    domain = payload.domain.lower().strip()
    _assert_domain_free(db, domain)
    obj = CookieDomain(
        id=uuid4(),
        domain=domain,
        display_name=payload.display_name,
        allowed_origins=payload.allowed_origins or [],
        default_locale=payload.default_locale,
        policy_url=payload.policy_url,
        auto_block=payload.auto_block,
        gcm_enabled=payload.gcm_enabled,
        consent_ttl_days=payload.consent_ttl_days,
        share_scope=payload.share_scope,
        region_default=payload.region_default,
        respect_gpc=payload.respect_gpc,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    seed_defaults_for_domain(db, obj)
    db.refresh(obj)
    return obj


@router.get("/domains/{domain_id}", response_model=CookieDomainOut)
def get_domain(domain_id: UUID, db: Session = Depends(get_db_session)):
    obj = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    return obj


@router.patch("/domains/{domain_id}", response_model=CookieDomainOut)
def update_domain(
    domain_id: UUID,
    payload: CookieDomainUpdate,
    db: Session = Depends(get_db_session),
):
    obj = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "domain" and v:
            v = v.lower().strip()
        setattr(obj, k, v)
    if obj.status != "archived":
        _assert_domain_free(db, obj.domain, exclude_id=obj.id)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/domains/{domain_id}", status_code=204)
def delete_domain(domain_id: UUID, db: Session = Depends(get_db_session)):
    obj = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    # Consent records are the proof of consent (PDP Law 91/2025, NĐ 356/2025; GDPR Art. 7(1));
    # deleting the domain used to cascade them away (N14). A domain that has
    # any is archived instead: the public SDK endpoints then answer 410 and
    # the records stay readable and exportable.
    if db.query(CookieConsentRecord.id).filter(CookieConsentRecord.domain_id == domain_id).first():
        obj.status = "archived"
        db.commit()
        return
    db.delete(obj)
    db.commit()


@router.post("/domains/{domain_id}/seed-defaults", response_model=CookieDomainOut)
def seed_defaults(domain_id: UUID, db: Session = Depends(get_db_session)):
    obj = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    seed_defaults_for_domain(db, obj)
    db.refresh(obj)
    return obj


@router.post("/domains/{domain_id}/rotate-key", response_model=CookieDomainOut)
def rotate_domain_key(domain_id: UUID, db: Session = Depends(get_db_session)):
    """Issue a new domain_key and invalidate the old SDK embeds."""
    obj = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    obj.domain_key = uuid4()
    db.commit()
    db.refresh(obj)
    return obj


# ============================== Categories ==============================
@router.get("/domains/{domain_id}/categories", response_model=List[CookieCategoryOut])
def list_categories(domain_id: UUID, db: Session = Depends(get_db_session)):
    return (
        db.query(CookieCategory)
        .filter(CookieCategory.domain_id == domain_id)
        .order_by(CookieCategory.sort_order.asc(), CookieCategory.code.asc())
        .all()
    )


@router.post("/domains/{domain_id}/categories", response_model=CookieCategoryOut, status_code=201)
def create_category(
    domain_id: UUID,
    payload: CookieCategoryCreate,
    db: Session = Depends(get_db_session),
):
    if not db.query(CookieDomain).filter(CookieDomain.id == domain_id).first():
        raise AppError(404, "common.not_found", resource="cookie_domain")
    if db.query(CookieCategory).filter(
        CookieCategory.domain_id == domain_id, CookieCategory.code == payload.code
    ).first():
        raise AppError(409, "common.conflict", resource="cookie_category")
    obj = CookieCategory(id=uuid4(), domain_id=domain_id, **payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/categories/{cat_id}", response_model=CookieCategoryOut)
def update_category(
    cat_id: UUID,
    payload: CookieCategoryUpdate,
    db: Session = Depends(get_db_session),
):
    obj = db.query(CookieCategory).filter(CookieCategory.id == cat_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_category")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/categories/{cat_id}", status_code=204)
def delete_category(cat_id: UUID, db: Session = Depends(get_db_session)):
    obj = db.query(CookieCategory).filter(CookieCategory.id == cat_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie_category")
    if obj.is_required:
        raise AppError(400, "cookie.required_category")
    db.delete(obj)
    db.commit()


# ============================== Cookies ==============================
@router.get("/categories/{cat_id}/cookies", response_model=List[CookieDefinitionOut])
def list_cookies(cat_id: UUID, db: Session = Depends(get_db_session)):
    return db.query(CookieDefinition).filter(CookieDefinition.category_id == cat_id).all()


@router.post("/categories/{cat_id}/cookies", response_model=CookieDefinitionOut, status_code=201)
def create_cookie(
    cat_id: UUID,
    payload: CookieDefinitionCreate,
    db: Session = Depends(get_db_session),
):
    if not db.query(CookieCategory).filter(CookieCategory.id == cat_id).first():
        raise AppError(404, "common.not_found", resource="cookie_category")
    obj = CookieDefinition(id=uuid4(), category_id=cat_id, **payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/cookies/{cookie_id}", response_model=CookieDefinitionOut)
def update_cookie(
    cookie_id: UUID,
    payload: CookieDefinitionUpdate,
    db: Session = Depends(get_db_session),
):
    obj = db.query(CookieDefinition).filter(CookieDefinition.id == cookie_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/cookies/{cookie_id}", status_code=204)
def delete_cookie(cookie_id: UUID, db: Session = Depends(get_db_session)):
    obj = db.query(CookieDefinition).filter(CookieDefinition.id == cookie_id).first()
    if not obj:
        raise AppError(404, "common.not_found", resource="cookie")
    db.delete(obj)
    db.commit()


# ============================== Banner / Variants ==============================
@router.get("/domains/{domain_id}/banner", response_model=Optional[CookieBannerConfigOut])
def get_banner(domain_id: UUID, db: Session = Depends(get_db_session)):
    return (
        db.query(CookieBannerConfig)
        .filter(CookieBannerConfig.domain_id == domain_id, CookieBannerConfig.is_default.is_(True))
        .first()
    )


@router.put("/domains/{domain_id}/banner", response_model=CookieBannerConfigOut)
def upsert_banner(
    domain_id: UUID,
    payload: CookieBannerConfigUpsert,
    db: Session = Depends(get_db_session),
):
    domain = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not domain:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    banner = (
        db.query(CookieBannerConfig)
        .filter(CookieBannerConfig.domain_id == domain_id, CookieBannerConfig.is_default.is_(True))
        .first()
    )
    data = payload.model_dump(exclude_unset=True)
    data.pop("is_default", None)  # locked to True for default banner
    data.pop("weight", None)
    data.pop("variant_label", None)
    if banner is None:
        banner = CookieBannerConfig(id=uuid4(), domain_id=domain_id, is_default=True, weight=100, **{**DEFAULT_BANNER_TEXT, **data})
        db.add(banner)
    else:
        for k, v in data.items():
            setattr(banner, k, v)
        banner.version = (banner.version or 0) + 1
        banner.published_at = utcnow()
    db.commit()
    db.refresh(banner)
    return banner


# ============================== Records / Audit ==============================
@router.get("/domains/{domain_id}/records", response_model=Dict[str, Any])
def list_records(
    domain_id: UUID,
    skip: int = 0,
    limit: int = 100,
    action: Optional[str] = None,
    visitor_id: Optional[str] = None,
    platform: Optional[str] = None,
    country: Optional[str] = None,
    db: Session = Depends(get_db_session),
):
    q = db.query(CookieConsentRecord).filter(CookieConsentRecord.domain_id == domain_id)
    if action:
        q = q.filter(CookieConsentRecord.action == action)
    if visitor_id:
        q = q.filter(CookieConsentRecord.visitor_id == visitor_id)
    if platform:
        q = q.filter(CookieConsentRecord.platform == platform)
    if country:
        q = q.filter(CookieConsentRecord.country_code == country.upper())
    total = q.count()
    rows = q.order_by(CookieConsentRecord.created_at.desc()).offset(skip).limit(limit).all()
    return {
        "total": total,
        "items": [CookieConsentRecordOut.model_validate(r).model_dump(mode="json") for r in rows],
    }


@router.get("/domains/{domain_id}/records/export")
def export_records(
    domain_id: UUID,
    format: str = Query("csv", pattern="^(csv|json)$"),
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db_session),
):
    """Export audit records (Đ.19) as streaming CSV or NDJSON."""
    q = db.query(CookieConsentRecord).filter(CookieConsentRecord.domain_id == domain_id)
    if date_from:
        try:
            q = q.filter(CookieConsentRecord.created_at >= datetime.fromisoformat(date_from))
        except ValueError:
            raise AppError(400, "common.invalid_value", field="date_from")
    if date_to:
        try:
            q = q.filter(CookieConsentRecord.created_at <= datetime.fromisoformat(date_to))
        except ValueError:
            raise AppError(400, "common.invalid_value", field="date_to")

    rows = q.order_by(CookieConsentRecord.created_at.asc()).limit(50_000).all()

    if format == "json":
        def gen_json():
            for r in rows:
                yield CookieConsentRecordOut.model_validate(r).model_dump_json() + "\n"
        return StreamingResponse(
            gen_json(),
            media_type="application/x-ndjson",
            headers={"Content-Disposition": content_disposition(f"cookie-records-{domain_id}.ndjson")},
        )

    # CSV
    def gen_csv():
        buf = io.StringIO()
        writer = csv.writer(buf)
        cols = [
            "created_at", "visitor_id", "subject_id_hash", "platform", "country_code",
            "action", "locale", "banner_version", "banner_variant_id", "policy_version",
            "choices", "ip_truncated", "user_agent", "origin", "gpc_signal", "expires_at", "proof_hash",
        ]
        writer.writerow(map(csv_cell, cols))
        yield buf.getvalue()
        buf.seek(0); buf.truncate()
        for r in rows:
            writer.writerow(map(csv_cell, [
                r.created_at.isoformat() if r.created_at else "",
                r.visitor_id, r.subject_id_hash, r.platform, r.country_code or "",
                r.action, r.locale or "", r.banner_version, str(r.banner_variant_id) if r.banner_variant_id else "",
                r.policy_version or "",
                # serialize choices in stable form
                json.dumps(r.choices or {}, sort_keys=True),
                r.ip_truncated or "", (r.user_agent or "")[:500], r.origin or "",
                "1" if r.gpc_signal else "0",
                r.expires_at.isoformat() if r.expires_at else "",
                r.proof_hash,
            ]))
            yield buf.getvalue()
            buf.seek(0); buf.truncate()

    return StreamingResponse(
        gen_csv(),
        media_type="text/csv",
        headers={"Content-Disposition": content_disposition(f"cookie-records-{domain_id}.csv")},
    )


# ============================== Analytics ==============================
@router.get("/domains/{domain_id}/analytics", response_model=CookieAnalyticsOut)
def domain_analytics(domain_id: UUID, db: Session = Depends(get_db_session)):
    if not db.query(CookieDomain).filter(CookieDomain.id == domain_id).first():
        raise AppError(404, "common.not_found", resource="cookie_domain")
    return compute_analytics(db, domain_id)


# ============================== Embed snippet ==============================
@router.get("/domains/{domain_id}/embed-snippet", response_model=Dict[str, Any])
def embed_snippet(
    domain_id: UUID,
    base_url: Optional[str] = Query(default=None, description="Public base URL (eg https://privaguard.example.com)"),
    db: Session = Depends(get_db_session),
):
    domain = db.query(CookieDomain).filter(CookieDomain.id == domain_id).first()
    if not domain:
        raise AppError(404, "common.not_found", resource="cookie_domain")
    base_url = base_url or settings.PUBLIC_BASE_URL or None
    if base_url:
        sdk_url = base_url.rstrip("/") + "/sdk/privaguard-cookie.js"
        api_attr = f' data-pg-api="{base_url.rstrip("/")}"'
    else:
        sdk_url = "/sdk/privaguard-cookie.js"
        api_attr = ""
    web_snippet = (
        f'<script async src="{sdk_url}" '
        f'data-pg-domain-key="{domain.domain_key}"{api_attr}></script>'
    )
    amp_snippet = f"""<amp-consent layout="nodisplay" id="pgConsent">
  <script type="application/json">
  {{
    "consents": {{
      "privaguard": {{
        "checkConsentHref": "{(base_url or '').rstrip('/')}/api/v1/cookies/public/{domain.domain_key}/amp-consent",
        "promptIfUnknownForGeoGroup": "anywhere"
      }}
    }}
  }}
  </script>
</amp-consent>"""
    return {
        "domain_key": str(domain.domain_key),
        "web_snippet": web_snippet,
        "amp_snippet": amp_snippet,
        "instructions_vi": (
            "Web: chèn web_snippet vào <head>. Đối với scripts cần chặn: "
            'thay type="text/javascript" bằng type="text/plain" data-pg-category="analytics".\n'
            "Mobile: gọi REST API /api/v1/cookies/public/{key}/config để lấy cấu hình "
            "và POST /api/v1/cookies/public/{key}/consent/mobile khi user chọn."
        ),
    }
