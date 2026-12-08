"""Consent business logic shared by the DPO API and the integration API."""
from __future__ import annotations

from datetime import timedelta
from typing import Any, Dict, Iterable, List, Optional
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.i18n import AppError, pick
from app.core.security import canonical_proof, hash_subject
from app.db.types import utcnow
from app.models.consent import Consent, ConsentHistory, Purpose

DEFAULT_PURPOSES: List[Dict[str, Any]] = [
    {
        "code": "marketing",
        "name_i18n": {
            "vi": "Tiếp thị và quảng cáo",
            "en": "Marketing and advertising",
            "ko": "마케팅 및 광고",
            "zh": "营销与广告",
        },
        "description_i18n": {
            "vi": "Gửi thông tin khuyến mãi, sản phẩm mới qua email, SMS, ứng dụng.",
            "en": "Send promotions and product news by email, SMS or app.",
            "ko": "이메일, SMS, 앱을 통해 프로모션 및 신제품 소식을 보냅니다.",
            "zh": "通过电子邮件、短信或应用发送促销和新品信息。",
        },
        "legal_basis": "consent",
        "data_categories": ["contact", "preferences"],
        "retention_days": 730,
    },
    {
        "code": "analytics",
        "name_i18n": {
            "vi": "Phân tích và cải thiện dịch vụ",
            "en": "Analytics and service improvement",
            "ko": "분석 및 서비스 개선",
            "zh": "分析与服务改进",
        },
        "description_i18n": {
            "vi": "Phân tích hành vi sử dụng để cải thiện sản phẩm.",
            "en": "Analyse usage to improve our products.",
            "ko": "제품 개선을 위해 사용 행태를 분석합니다.",
            "zh": "分析使用情况以改进产品。",
        },
        "legal_basis": "consent",
        "data_categories": ["usage", "device"],
        "retention_days": 365,
    },
    {
        "code": "third_party_sharing",
        "name_i18n": {
            "vi": "Chia sẻ cho bên thứ ba",
            "en": "Sharing with third parties",
            "ko": "제3자 제공",
            "zh": "与第三方共享",
        },
        "description_i18n": {
            "vi": "Chia sẻ dữ liệu cho đối tác để cung cấp ưu đãi liên kết.",
            "en": "Share data with partners to provide joint offers.",
            "ko": "제휴 혜택 제공을 위해 파트너와 데이터를 공유합니다.",
            "zh": "与合作伙伴共享数据以提供联合优惠。",
        },
        "legal_basis": "consent",
        "data_categories": ["identity", "contact"],
        "retention_days": 365,
    },
]


def seed_default_purposes(db: Session) -> int:
    if db.query(Purpose.id).first():
        return 0
    for p in DEFAULT_PURPOSES:
        db.add(Purpose(**p))
    db.commit()
    return len(DEFAULT_PURPOSES)


def get_purpose(db: Session, purpose_id: Optional[UUID] = None, code: Optional[str] = None) -> Purpose:
    q = db.query(Purpose)
    if purpose_id is not None:
        obj = q.filter(Purpose.id == purpose_id).first()
    elif code:
        obj = q.filter(Purpose.code == code.strip().lower()).first()
    else:
        raise AppError(422, "common.invalid_value", field="purpose_id/purpose_code")
    if not obj:
        raise AppError(404, "common.not_found", resource="purpose")
    return obj


def localise_purpose(p: Purpose, lang: str) -> Dict[str, Any]:
    return {
        "code": p.code,
        "name": pick(p.name_i18n, lang),
        "description": pick(p.description_i18n, lang),
        "legal_basis": p.legal_basis,
        "data_categories": p.data_categories or [],
        "is_sensitive": p.is_sensitive,
        "retention_days": p.retention_days,
        "version": p.version,
    }


def _proof(consent: Consent, action: str) -> str:
    return canonical_proof(
        {
            "consent_id": str(consent.id),
            "subject_id_hash": consent.subject_id_hash,
            "purpose_id": str(consent.purpose_id),
            "purpose_version": consent.purpose_version,
            "status": consent.status,
            "channel": consent.channel,
            "policy_version": consent.policy_version,
            "action": action,
            "at": utcnow().isoformat(),
        }
    )


def _history(db: Session, consent: Consent, action: str, from_status, actor: str, reason=None, channel=None):
    proof = _proof(consent, action)
    consent.proof_hash = proof
    db.add(
        ConsentHistory(
            consent=consent,
            action=action,
            from_status=from_status,
            to_status=consent.status,
            channel=channel or consent.channel,
            actor=actor,
            reason=reason,
            proof_hash=proof,
        )
    )


def record_consent(
    db: Session,
    *,
    purpose: Purpose,
    subject_ref: str,
    status: str,
    channel: str,
    actor: str,
    subject_name: Optional[str] = None,
    subject_email: Optional[str] = None,
    subject_phone: Optional[str] = None,
    source_system: Optional[str] = None,
    policy_version: Optional[str] = None,
    locale: Optional[str] = None,
    expires_at=None,
    extra: Optional[Dict[str, Any]] = None,
) -> Consent:
    """Create a consent, or update the subject's existing one for this purpose.

    One live record per (subject, purpose): a new choice updates it and is kept
    in the history, so the DPO always sees the current state plus every change.
    """
    if not purpose.is_active:
        raise AppError(422, "consent.purpose_inactive", purpose=purpose.code)
    now = utcnow()
    if expires_at is None and status == "granted" and purpose.retention_days:
        expires_at = now + timedelta(days=purpose.retention_days)

    existing = (
        db.query(Consent)
        .filter(Consent.subject_ref == subject_ref, Consent.purpose_id == purpose.id)
        .order_by(Consent.created_at.desc())
        .first()
    )
    if existing is None:
        consent = Consent(
            subject_ref=subject_ref,
            subject_id_hash=hash_subject(subject_ref),
            purpose_id=purpose.id,
            purpose_version=purpose.version,
            proof_hash="",
            created_by=actor,
        )
        db.add(consent)
        from_status = None
        action = "created"
    else:
        consent = existing
        from_status = existing.status
        action = "renewed" if status == "granted" and from_status != "granted" else "updated"

    consent.status = status
    consent.channel = channel
    consent.purpose_version = purpose.version
    consent.subject_name = subject_name or consent.subject_name
    consent.subject_email = subject_email or consent.subject_email
    consent.subject_phone = subject_phone or consent.subject_phone
    consent.source_system = source_system or consent.source_system
    consent.policy_version = policy_version or consent.policy_version
    consent.locale = locale or consent.locale
    consent.extra = {**(consent.extra or {}), **(extra or {})}
    consent.expires_at = expires_at if status == "granted" else None
    if status == "granted":
        consent.granted_at = now
        consent.withdrawn_at = None
    db.flush()
    _history(db, consent, action, from_status, actor, channel=channel)
    return consent


def update_consent(db: Session, consent: Consent, data: Dict[str, Any], actor: str) -> Consent:
    reason = data.pop("reason", None)
    from_status = consent.status
    new_status = data.pop("status", None)
    for k, v in data.items():
        setattr(consent, k, v)
    action = "updated"
    if new_status and new_status != from_status:
        consent.status = new_status
        now = utcnow()
        if new_status == "withdrawn":
            consent.withdrawn_at = now
            action = "withdrawn"
        elif new_status == "granted":
            consent.granted_at = now
            consent.withdrawn_at = None
            action = "renewed"
    _history(db, consent, action, from_status, actor, reason=reason)
    return consent


def withdraw(db: Session, consent: Consent, actor: str, reason: Optional[str] = None, channel=None) -> Consent:
    if consent.status == "withdrawn":
        raise AppError(409, "consent.already_withdrawn")
    from_status = consent.status
    consent.status = "withdrawn"
    consent.withdrawn_at = utcnow()
    consent.expires_at = None
    _history(db, consent, "withdrawn", from_status, actor, reason=reason, channel=channel)
    return consent


def expire_due(db: Session) -> int:
    """Mark granted consents whose expires_at has passed as expired."""
    now = utcnow()
    rows = db.query(Consent).filter(Consent.status == "granted", Consent.expires_at.isnot(None), Consent.expires_at < now).all()
    for c in rows:
        c.status = "expired"
        _history(db, c, "expired", "granted", "system")
    db.commit()
    return len(rows)


def subject_state(db: Session, subject_ref: str) -> Dict[str, Dict[str, Any]]:
    rows = db.query(Consent).filter(Consent.subject_ref == subject_ref).all()
    out: Dict[str, Dict[str, Any]] = {}
    for c in rows:
        out[c.purpose.code] = {
            "status": c.status,
            "granted": c.status == "granted",
            "channel": c.channel,
            "purpose_version": c.purpose_version,
            "policy_version": c.policy_version,
            "granted_at": c.granted_at.isoformat() if c.granted_at else None,
            "withdrawn_at": c.withdrawn_at.isoformat() if c.withdrawn_at else None,
            "expires_at": c.expires_at.isoformat() if c.expires_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            "consent_id": str(c.id),
        }
    return out


def stats(db: Session) -> Dict[str, Any]:
    def grouped(col) -> Dict[str, int]:
        return {str(k): int(n) for k, n in db.query(col, func.count(Consent.id)).group_by(col).all()}

    by_purpose = {
        code: int(n)
        for code, n in db.query(Purpose.code, func.count(Consent.id)).join(Consent).group_by(Purpose.code).all()
    }
    soon = utcnow() + timedelta(days=30)
    return {
        "total": db.query(func.count(Consent.id)).scalar() or 0,
        "by_status": grouped(Consent.status),
        "by_channel": grouped(Consent.channel),
        "by_purpose": by_purpose,
        "subjects": db.query(func.count(func.distinct(Consent.subject_ref))).scalar() or 0,
        "expiring_30d": db.query(func.count(Consent.id))
        .filter(Consent.status == "granted", Consent.expires_at.isnot(None), Consent.expires_at <= soon)
        .scalar()
        or 0,
    }


def to_out(c: Consent) -> Dict[str, Any]:
    from app.schemas.consent import ConsentOut

    out = ConsentOut.model_validate(c)
    out.purpose_code = c.purpose.code if c.purpose else None
    return out.model_dump()


def iter_codes(codes: Optional[Iterable[str]]) -> List[str]:
    return [c.strip().lower() for c in (codes or []) if c and c.strip()]
