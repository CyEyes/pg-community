"""Public DSAR endpoints used by the hosted form page and the embeddable widget.

No authentication: a form is addressed by its slug (hosted page) or its
`public_key` (widget / API), and embeds are restricted to `allowed_origins`.
"""
from __future__ import annotations

import hmac
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit
from app.core.i18n import AppError, pick, request_locale
from app.core.security import hash_secret
from app.db.session import get_db
from app.models.dsar import DsarForm, DsarRequest
from app.schemas.dsar import PublicFormOut, PublicSubmit, SubmitResult, TrackQuery, TrackResult
from app.services import dsar_logic
from app.services.cookie_logic import origin_allowed

router = APIRouter()


def _load(db: Session, ref: str) -> DsarForm:
    try:
        form = db.query(DsarForm).filter(DsarForm.public_key == UUID(ref)).first()
    except ValueError:
        form = db.query(DsarForm).filter(DsarForm.slug == ref.lower()).first()
    if not form or not form.is_active:
        raise AppError(404, "dsar.form_inactive")
    return form


@router.get("/forms/{form_ref}", response_model=PublicFormOut, summary="Localised form definition (slug or key)")
def public_form(form_ref: str, request: Request, db: Session = Depends(get_db)):
    return dsar_logic.public_form(_load(db, form_ref), request_locale(request))


@router.post("/forms/{form_ref}/submit", response_model=SubmitResult, status_code=201, summary="Submit a request")
def submit(form_ref: str, payload: PublicSubmit, request: Request, db: Session = Depends(get_db)):
    form = _load(db, form_ref)
    origin = request.headers.get("origin")
    embedded = bool(origin) and bool(form.allowed_origins)
    if embedded and not origin_allowed(form, origin):  # type: ignore[arg-type]
        raise AppError(403, "cookie.origin_not_allowed")
    clean = dsar_logic.validate_submission(form, payload.request_type, payload.data)
    lang = payload.locale or request_locale(request)
    req, code = dsar_logic.create_request(
        db,
        form=form,
        request_type=payload.request_type,
        subject_name=payload.full_name,
        subject_email=payload.email,
        subject_phone=payload.phone,
        subject_ref=payload.subject_ref,
        description=payload.description,
        intake_channel="embed" if embedded else "web_form",
        locale=lang,
        form_data=clean,
        actor="public",
        with_tracking=True,
    )
    audit(db, Actor.of(None), "dsar.submitted", "dsar_request", req.id, {"ticket_no": req.ticket_no}, request)
    db.commit()
    return SubmitResult(
        ticket_no=req.ticket_no,
        tracking_code=code,
        status=req.status,
        due_at=req.due_at,
        message=pick(form.success_message_i18n, lang, form.default_locale),
    )


@router.post("/track", response_model=TrackResult, summary="Track a request with its ticket number and tracking code")
def track(payload: TrackQuery, db: Session = Depends(get_db)):
    req: Optional[DsarRequest] = db.query(DsarRequest).filter(DsarRequest.ticket_no == payload.ticket_no.strip()).first()
    if not req or not req.tracking_token_hash or not hmac.compare_digest(req.tracking_token_hash, hash_secret(payload.tracking_code.strip())):
        raise AppError(404, "dsar.tracking_failed")
    return TrackResult(
        ticket_no=req.ticket_no,
        request_type=req.request_type,
        status=req.status,
        created_at=req.created_at,
        due_at=req.due_at,
        resolved_at=req.resolved_at,
        messages=dsar_logic.external_messages(req),
    )
