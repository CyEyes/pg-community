"""DSAR management for the DPO portal: form designer and ticket handling."""
from __future__ import annotations

import csv
import io
from datetime import datetime
from typing import List, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit, require_editor, require_reader
from app.core.config import settings
from app.core.content_disposition import content_disposition
from app.core.csv_safe import csv_cell
from app.core.i18n import AppError, request_locale
from app.db.session import get_db
from app.db.types import utcnow
from app.models.dsar import OPEN_STATUSES, DsarForm, DsarRequest
from app.models.user import User
from app.schemas.dsar import (
    DsarFormCreate,
    DsarFormOut,
    DsarFormUpdate,
    DsarPage,
    DsarRequestCreate,
    DsarRequestDetail,
    DsarRequestOut,
    DsarRequestUpdate,
    DsarStats,
    NoteCreate,
    NoteOut,
    PublicFormOut,
)
from app.services import dsar_logic

router = APIRouter()


# ================================================================ forms (ticket designer)
def _form(db: Session, form_id: UUID) -> DsarForm:
    obj = db.get(DsarForm, form_id)
    if not obj:
        raise AppError(404, "common.not_found", resource="dsar_form")
    return obj


@router.get("/forms", response_model=List[DsarFormOut], summary="List request forms")
def list_forms(db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return db.query(DsarForm).order_by(DsarForm.created_at.asc()).all()


@router.post("/forms", response_model=DsarFormOut, status_code=201, summary="Create a request form")
def create_form(payload: DsarFormCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    if db.query(DsarForm.id).filter(DsarForm.slug == payload.slug).first():
        raise AppError(409, "common.conflict", resource="dsar_form")
    data = payload.model_dump()
    obj = DsarForm(**data)
    db.add(obj)
    db.flush()
    audit(db, Actor.of(user), "dsar_form.created", "dsar_form", obj.id, {"slug": obj.slug}, request)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/forms/{form_id}", response_model=DsarFormOut, summary="Get a request form")
def get_form(form_id: UUID, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return _form(db, form_id)


@router.patch("/forms/{form_id}", response_model=DsarFormOut, summary="Update a request form")
def update_form(
    form_id: UUID, payload: DsarFormUpdate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    obj = _form(db, form_id)
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    audit(db, Actor.of(user), "dsar_form.updated", "dsar_form", obj.id, {"fields": sorted(data)}, request)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/forms/{form_id}", status_code=204, summary="Delete a request form (tickets are kept)")
def delete_form(form_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    obj = _form(db, form_id)
    db.query(DsarRequest).filter(DsarRequest.form_id == obj.id).update({DsarRequest.form_id: None})
    audit(db, Actor.of(user), "dsar_form.deleted", "dsar_form", obj.id, {"slug": obj.slug}, request)
    db.delete(obj)
    db.commit()


@router.post("/forms/{form_id}/rotate-key", response_model=DsarFormOut, summary="Issue a new embed key")
def rotate_form_key(form_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    obj = _form(db, form_id)
    obj.public_key = uuid4()
    audit(db, Actor.of(user), "dsar_form.key_rotated", "dsar_form", obj.id, None, request)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/forms/{form_id}/preview", response_model=PublicFormOut, summary="Preview the form as a data subject sees it")
def preview_form(form_id: UUID, request: Request, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return dsar_logic.public_form(_form(db, form_id), request_locale(request))


@router.get("/forms/{form_id}/embed-snippet", summary="HTML snippets to publish the form")
def form_embed_snippet(
    form_id: UUID,
    base_url: Optional[str] = Query(default=None, description="Public base URL, e.g. https://privacy.example.com"),
    db: Session = Depends(get_db),
    _: User = Depends(require_reader),
):
    obj = _form(db, form_id)
    base = (base_url or settings.PUBLIC_BASE_URL or "").rstrip("/")
    api_attr = f' data-pg-api="{base}"' if base else ""
    return {
        "form_key": str(obj.public_key),
        "public_url": f"{base}/dsar/{obj.slug}",
        "embed_snippet": (
            f'<div id="pg-dsar"></div>\n'
            f'<script async src="{base}/sdk/privaguard-dsar.js" data-pg-form-key="{obj.public_key}"'
            f' data-pg-target="#pg-dsar"{api_attr}></script>'
        ),
        "api_endpoint": f"{base}{settings.API_V1_STR}/dsar/public/forms/{obj.public_key}/submit",
    }


# ================================================================ tickets
def _req(db: Session, request_id: UUID) -> DsarRequest:
    obj = db.get(DsarRequest, request_id)
    if not obj:
        raise AppError(404, "common.not_found", resource="dsar_request")
    return obj


def _filtered(q, status, request_type, channel, priority, assignee_id, overdue, search, date_from, date_to):
    if status:
        q = q.filter(DsarRequest.status == status)
    if request_type:
        q = q.filter(DsarRequest.request_type == request_type)
    if channel:
        q = q.filter(DsarRequest.intake_channel == channel)
    if priority:
        q = q.filter(DsarRequest.priority == priority)
    if assignee_id:
        q = q.filter(DsarRequest.assignee_id == assignee_id)
    if overdue:
        q = q.filter(DsarRequest.status.in_(OPEN_STATUSES), DsarRequest.due_at < utcnow())
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                DsarRequest.ticket_no.ilike(like),
                DsarRequest.subject_name.ilike(like),
                DsarRequest.subject_email.ilike(like),
                DsarRequest.subject_ref.ilike(like),
            )
        )
    if date_from:
        q = q.filter(DsarRequest.created_at >= date_from)
    if date_to:
        q = q.filter(DsarRequest.created_at <= date_to)
    return q


@router.get("/requests/stats", response_model=DsarStats, summary="Ticket statistics")
def request_stats(db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return dsar_logic.stats(db)


@router.get("/requests/export", summary="Export tickets as CSV")
def export_requests(
    status: Optional[str] = None,
    request_type: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(require_reader),
):
    rows = _filtered(db.query(DsarRequest), status, request_type, None, None, None, False, None, None, None)
    rows = rows.order_by(DsarRequest.created_at.asc()).limit(100_000).all()

    def gen():
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow([
            "ticket_no", "request_type", "status", "priority", "subject_name", "subject_email", "subject_phone",
            "subject_ref", "intake_channel", "created_at", "due_at", "resolved_at", "overdue",
        ])
        for r in rows:
            w.writerow(map(csv_cell, [
                r.ticket_no, r.request_type, r.status, r.priority, r.subject_name, r.subject_email or "",
                r.subject_phone or "", r.subject_ref or "", r.intake_channel, r.created_at.isoformat(),
                r.due_at.isoformat() if r.due_at else "", r.resolved_at.isoformat() if r.resolved_at else "",
                "1" if dsar_logic.is_overdue(r) else "0",
            ]))
        yield "﻿" + buf.getvalue()

    return StreamingResponse(gen(), media_type="text/csv", headers={"Content-Disposition": content_disposition("dsar-requests.csv")})


@router.get("/requests", response_model=DsarPage, summary="List tickets")
def list_requests(
    status: Optional[str] = None,
    request_type: Optional[str] = None,
    channel: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[UUID] = None,
    overdue: bool = False,
    search: Optional[str] = Query(default=None, max_length=128),
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(require_reader),
):
    q = _filtered(db.query(DsarRequest), status, request_type, channel, priority, assignee_id, overdue, search, date_from, date_to)
    total = q.count()
    rows = q.order_by(DsarRequest.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": [dsar_logic.to_out(r) for r in rows]}


@router.post("/requests", response_model=DsarRequestOut, status_code=201, summary="Open a ticket on behalf of a subject")
def create_request(payload: DsarRequestCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    form = _form(db, payload.form_id) if payload.form_id else None
    req, _ = dsar_logic.create_request(db, form=form, actor=user.email, **payload.model_dump(exclude={"form_id"}))
    audit(db, Actor.of(user), "dsar.created", "dsar_request", req.id, {"ticket_no": req.ticket_no}, request)
    db.commit()
    db.refresh(req)
    return dsar_logic.to_out(req)


@router.get("/requests/{request_id}", response_model=DsarRequestDetail, summary="Ticket detail with notes")
def get_request(request_id: UUID, db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return dsar_logic.to_out(_req(db, request_id), with_notes=True)


@router.patch("/requests/{request_id}", response_model=DsarRequestDetail, summary="Update status, priority, assignee")
def update_request(
    request_id: UUID, payload: DsarRequestUpdate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    req = _req(db, request_id)
    data = payload.model_dump(exclude_unset=True)
    if "status" in data and data["status"]:
        dsar_logic.change_status(db, req, data.pop("status"), user.email)
    if data.pop("unassign", False):
        req.assignee_id = None
    if data.get("assignee_id"):
        assignee = db.get(User, data["assignee_id"])
        if not assignee or not assignee.is_active:
            raise AppError(404, "common.not_found", resource="user")
    for k, v in data.items():
        if v is not None:
            setattr(req, k, v)
    audit(db, Actor.of(user), "dsar.updated", "dsar_request", req.id, {"status": req.status}, request)
    db.commit()
    db.refresh(req)
    return dsar_logic.to_out(req, with_notes=True)


@router.post("/requests/{request_id}/notes", response_model=NoteOut, status_code=201, summary="Add an internal or external note")
def add_note(
    request_id: UUID, payload: NoteCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)
):
    req = _req(db, request_id)
    note = dsar_logic.add_note(db, req, payload.note_type, payload.content, str(user.id), user.full_name or user.email)
    audit(db, Actor.of(user), "dsar.note_added", "dsar_request", req.id, {"note_type": payload.note_type}, request)
    db.commit()
    db.refresh(note)
    return note


@router.delete("/requests/{request_id}", status_code=204, summary="Delete a ticket")
def delete_request(request_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    req = _req(db, request_id)
    audit(db, Actor.of(user), "dsar.deleted", "dsar_request", req.id, {"ticket_no": req.ticket_no}, request)
    db.delete(req)
    db.commit()
