"""Integration API for channels (web, mobile app, call centre, branch, CRM...).

Authenticated with an `X-API-Key` created in the DPO portal. Each key carries a
channel and scopes; the channel is used when the call does not name one.
"""
from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit, require_scope
from app.core.i18n import AppError, request_locale
from app.db.session import get_db
from app.models.consent import Consent, Purpose
from app.models.dsar import DsarForm, DsarRequest
from app.models.user import ApiKey
from app.schemas.consent import (
    ConsentOut,
    IntegrationConsentBatch,
    IntegrationWithdraw,
    PurposePublic,
    SubjectConsentState,
)
from app.schemas.dsar import DsarRequestCreate, DsarRequestOut
from app.services import consent_logic, dsar_logic

router = APIRouter()

_CHANNEL_TO_INTAKE = {
    "web": "web_form",
    "mobile_app": "mobile_app",
    "call_center": "call_center",
    "in_person": "in_person",
    "email": "email",
    "paper": "postal",
    "api": "api",
}


@router.get("/purposes", response_model=List[PurposePublic], summary="Active purposes, localised (?lang=vi|en|ko|zh)")
def purposes(request: Request, db: Session = Depends(get_db), _: ApiKey = Depends(require_scope("consent:read"))):
    lang = request_locale(request)
    rows = db.query(Purpose).filter(Purpose.is_active.is_(True)).order_by(Purpose.code).all()
    return [consent_logic.localise_purpose(p, lang) for p in rows]


@router.post(
    "/consents",
    response_model=List[ConsentOut],
    status_code=201,
    summary="Record a data subject's choices for one or more purposes",
)
def record_consents(
    payload: IntegrationConsentBatch,
    request: Request,
    db: Session = Depends(get_db),
    key: ApiKey = Depends(require_scope("consent:write")),
):
    actor = Actor.of(key)
    out = []
    for code, granted in payload.choices.items():
        purpose = consent_logic.get_purpose(db, code=code)
        c = consent_logic.record_consent(
            db,
            purpose=purpose,
            subject_ref=payload.subject_ref,
            status="granted" if granted else "denied",
            channel=payload.channel or key.channel,
            actor=actor.label,
            subject_name=payload.subject_name,
            subject_email=payload.subject_email,
            subject_phone=payload.subject_phone,
            source_system=payload.source_system or key.name,
            policy_version=payload.policy_version,
            locale=payload.locale or request_locale(request),
            extra=payload.extra,
        )
        out.append(c)
    audit(db, actor, "consent.recorded", "consent", None, {"subject_ref": payload.subject_ref, "choices": payload.choices}, request)
    db.commit()
    return [consent_logic.to_out(c) for c in out]


@router.get(
    "/consents/{subject_ref}",
    response_model=SubjectConsentState,
    summary="Current consent state of a data subject, per purpose code",
)
def subject_state(subject_ref: str, db: Session = Depends(get_db), _: ApiKey = Depends(require_scope("consent:read"))):
    return {"subject_ref": subject_ref, "consents": consent_logic.subject_state(db, subject_ref)}


@router.post("/consents/withdraw", response_model=List[ConsentOut], summary="Withdraw consent (some or all purposes)")
def withdraw(
    payload: IntegrationWithdraw,
    request: Request,
    db: Session = Depends(get_db),
    key: ApiKey = Depends(require_scope("consent:write")),
):
    actor = Actor.of(key)
    q = db.query(Consent).filter(Consent.subject_ref == payload.subject_ref, Consent.status != "withdrawn")
    codes = consent_logic.iter_codes(payload.purpose_codes)
    if codes:
        q = q.join(Purpose).filter(Purpose.code.in_(codes))
    rows = q.all()
    for c in rows:
        consent_logic.withdraw(db, c, actor.label, payload.reason, payload.channel or key.channel)
    audit(db, actor, "consent.withdrawn", "consent", None, {"subject_ref": payload.subject_ref, "count": len(rows)}, request)
    db.commit()
    return [consent_logic.to_out(c) for c in rows]


@router.post("/dsar/requests", response_model=DsarRequestOut, status_code=201, summary="Open a DSAR ticket from a channel")
def create_dsar(
    payload: DsarRequestCreate,
    request: Request,
    db: Session = Depends(get_db),
    key: ApiKey = Depends(require_scope("dsar:submit")),
):
    actor = Actor.of(key)
    form = db.get(DsarForm, payload.form_id) if payload.form_id else None
    data = payload.model_dump(exclude={"form_id"})
    if data["intake_channel"] == "other":
        data["intake_channel"] = _CHANNEL_TO_INTAKE.get(key.channel, "api")
    req, _ = dsar_logic.create_request(db, form=form, actor=actor.label, **data)
    audit(db, actor, "dsar.created", "dsar_request", req.id, {"ticket_no": req.ticket_no}, request)
    db.commit()
    db.refresh(req)
    return dsar_logic.to_out(req)


@router.get("/dsar/requests/{ticket_no}", response_model=DsarRequestOut, summary="Status of a DSAR ticket")
def get_dsar(ticket_no: str, db: Session = Depends(get_db), _: ApiKey = Depends(require_scope("dsar:read"))):
    req = db.query(DsarRequest).filter(DsarRequest.ticket_no == ticket_no).first()
    if not req:
        raise AppError(404, "common.not_found", resource="dsar_request")
    return dsar_logic.to_out(req)

