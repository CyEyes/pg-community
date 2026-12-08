"""Consent management for the DPO portal: purposes and consents (CRUD)."""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit, require_editor, require_reader
from app.core.content_disposition import content_disposition
from app.core.csv_safe import csv_cell
from app.core.i18n import AppError
from app.db.session import get_db
from app.models.consent import Consent, Purpose
from app.models.user import User
from app.schemas.consent import (
    ConsentCreate,
    ConsentHistoryOut,
    ConsentOut,
    ConsentPage,
    ConsentStats,
    ConsentUpdate,
    PurposeCreate,
    PurposeOut,
    PurposeUpdate,
    WithdrawRequest,
)
from app.services import consent_logic

router = APIRouter()


# ================================================================ purposes
@router.get("/purposes", response_model=List[PurposeOut], summary="List processing purposes")
def list_purposes(
    active: Optional[bool] = None, db: Session = Depends(get_db), _: User = Depends(require_reader)
):
    q = db.query(Purpose)
    if active is not None:
        q = q.filter(Purpose.is_active.is_(active))
    return q.order_by(Purpose.code.asc()).all()


@router.post("/purposes", response_model=PurposeOut, status_code=201, summary="Create a purpose")
def create_purpose(payload: PurposeCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    if db.query(Purpose.id).filter(Purpose.code == payload.code).first():
        raise AppError(409, "common.conflict", resource="purpose")
    obj = Purpose(**payload.model_dump())
    db.add(obj)
    db.flush()
    audit(db, Actor.of(user), "purpose.created", "purpose", obj.id, {"code": obj.code}, request)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/purposes/{purpose_id}", response_model=PurposeOut, summary="Get a purpose")
def get_purpose(purpose_id: UUID, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return consent_logic.get_purpose(db, purpose_id=purpose_id)


@router.patch("/purposes/{purpose_id}", response_model=PurposeOut, summary="Update a purpose")
def update_purpose(
    purpose_id: UUID, payload: PurposeUpdate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    obj = consent_logic.get_purpose(db, purpose_id=purpose_id)
    data = payload.model_dump(exclude_unset=True)
    # Wording, basis or data categories changing is a new version of the purpose:
    # consents keep the version the subject agreed to (purpose_version).
    if any(k in data and data[k] != getattr(obj, k) for k in ("name_i18n", "description_i18n", "legal_basis", "data_categories")):
        obj.version = (obj.version or 1) + 1
    for k, v in data.items():
        setattr(obj, k, v)
    audit(db, Actor.of(user), "purpose.updated", "purpose", obj.id, {"fields": sorted(data)}, request)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/purposes/{purpose_id}", status_code=204, summary="Delete an unused purpose")
def delete_purpose(purpose_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    obj = consent_logic.get_purpose(db, purpose_id=purpose_id)
    if db.query(Consent.id).filter(Consent.purpose_id == obj.id).first():
        raise AppError(409, "consent.purpose_in_use")
    audit(db, Actor.of(user), "purpose.deleted", "purpose", obj.id, {"code": obj.code}, request)
    db.delete(obj)
    db.commit()


# ================================================================ consents
def _filtered(db: Session, q, status, channel, purpose_id, purpose_code, subject_ref, search, date_from, date_to):
    if status:
        q = q.filter(Consent.status == status)
    if channel:
        q = q.filter(Consent.channel == channel)
    if purpose_id:
        q = q.filter(Consent.purpose_id == purpose_id)
    if purpose_code:
        q = q.join(Purpose).filter(Purpose.code == purpose_code.lower())
    if subject_ref:
        q = q.filter(Consent.subject_ref == subject_ref)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(Consent.subject_ref.ilike(like), Consent.subject_name.ilike(like), Consent.subject_email.ilike(like))
        )
    if date_from:
        q = q.filter(Consent.created_at >= date_from)
    if date_to:
        q = q.filter(Consent.created_at <= date_to)
    return q


@router.get("/stats", response_model=ConsentStats, summary="Consent statistics")
def consent_stats(db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return consent_logic.stats(db)


@router.get("/export", summary="Export consents as CSV")
def export_consents(
    status: Optional[str] = None,
    channel: Optional[str] = None,
    purpose_code: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(require_reader),
):
    q = _filtered(db, db.query(Consent), status, channel, None, purpose_code, None, None, None, None)
    rows = q.order_by(Consent.created_at.asc()).limit(100_000).all()

    def gen():
        buf = io.StringIO()
        w = csv.writer(buf)
        cols = [
            "id", "subject_ref", "subject_name", "subject_email", "subject_phone", "purpose_code", "purpose_version",
            "status", "channel", "source_system", "policy_version", "granted_at", "withdrawn_at", "expires_at",
            "created_at", "proof_hash", "extra",
        ]
        w.writerow(cols)
        for c in rows:
            w.writerow(map(csv_cell, [
                str(c.id), c.subject_ref, c.subject_name or "", c.subject_email or "", c.subject_phone or "",
                c.purpose.code, c.purpose_version, c.status, c.channel, c.source_system or "", c.policy_version or "",
                c.granted_at.isoformat() if c.granted_at else "", c.withdrawn_at.isoformat() if c.withdrawn_at else "",
                c.expires_at.isoformat() if c.expires_at else "", c.created_at.isoformat(), c.proof_hash,
                json.dumps(c.extra or {}, sort_keys=True, ensure_ascii=False),
            ]))
        yield "﻿" + buf.getvalue()

    return StreamingResponse(gen(), media_type="text/csv", headers={"Content-Disposition": content_disposition("consents.csv")})


@router.get("", response_model=ConsentPage, summary="List consents")
def list_consents(
    status: Optional[str] = None,
    channel: Optional[str] = None,
    purpose_id: Optional[UUID] = None,
    purpose_code: Optional[str] = None,
    subject_ref: Optional[str] = None,
    search: Optional[str] = Query(default=None, max_length=128),
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(require_reader),
):
    q = _filtered(db, db.query(Consent), status, channel, purpose_id, purpose_code, subject_ref, search, date_from, date_to)
    total = q.count()
    rows = q.order_by(Consent.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": [consent_logic.to_out(c) for c in rows]}


@router.post("", response_model=ConsentOut, status_code=201, summary="Record a consent (create or update)")
def create_consent(payload: ConsentCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    purpose = consent_logic.get_purpose(db, purpose_id=payload.purpose_id, code=payload.purpose_code)
    data = payload.model_dump(exclude={"purpose_id", "purpose_code"})
    c = consent_logic.record_consent(db, purpose=purpose, actor=user.email, **data)
    audit(db, Actor.of(user), "consent.recorded", "consent", c.id, {"purpose": purpose.code, "status": c.status}, request)
    db.commit()
    db.refresh(c)
    return consent_logic.to_out(c)


def _get(db: Session, consent_id: UUID) -> Consent:
    c = db.get(Consent, consent_id)
    if not c:
        raise AppError(404, "common.not_found", resource="consent")
    return c


@router.get("/{consent_id}", response_model=ConsentOut, summary="Get a consent")
def get_consent(consent_id: UUID, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return consent_logic.to_out(_get(db, consent_id))


@router.patch("/{consent_id}", response_model=ConsentOut, summary="Update a consent")
def update_consent(
    consent_id: UUID, payload: ConsentUpdate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    c = _get(db, consent_id)
    data = payload.model_dump(exclude_unset=True)
    consent_logic.update_consent(db, c, data, user.email)
    audit(db, Actor.of(user), "consent.updated", "consent", c.id, {"status": c.status}, request)
    db.commit()
    db.refresh(c)
    return consent_logic.to_out(c)


@router.post("/{consent_id}/withdraw", response_model=ConsentOut, summary="Withdraw a consent")
def withdraw_consent(
    consent_id: UUID, payload: WithdrawRequest, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    c = _get(db, consent_id)
    consent_logic.withdraw(db, c, user.email, payload.reason, payload.channel)
    audit(db, Actor.of(user), "consent.withdrawn", "consent", c.id, {"reason": payload.reason}, request)
    db.commit()
    db.refresh(c)
    return consent_logic.to_out(c)


@router.delete("/{consent_id}", status_code=204, summary="Delete a consent record (erasure)")
def delete_consent(consent_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    c = _get(db, consent_id)
    audit(db, Actor.of(user), "consent.deleted", "consent", c.id, {"subject_id_hash": c.subject_id_hash}, request)
    db.delete(c)
    db.commit()


@router.get("/{consent_id}/history", response_model=List[ConsentHistoryOut], summary="Consent change history")
def consent_history(consent_id: UUID, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return _get(db, consent_id).history
