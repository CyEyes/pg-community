"""Integration API keys (one per channel / system)."""
from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit, require_editor, require_reader
from app.core.i18n import AppError
from app.core.security import generate_api_key
from app.db.session import get_db
from app.db.types import utcnow
from app.models.user import ApiKey, User
from app.schemas.auth import ApiKeyCreate, ApiKeyCreated, ApiKeyOut

router = APIRouter()


@router.get("", response_model=List[ApiKeyOut], summary="List API keys")
def list_keys(db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return db.query(ApiKey).order_by(ApiKey.created_at.desc()).all()


@router.post("", response_model=ApiKeyCreated, status_code=201, summary="Create an API key (shown once)")
def create_key(payload: ApiKeyCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    raw, prefix, digest = generate_api_key()
    obj = ApiKey(
        name=payload.name, channel=payload.channel, scopes=payload.scopes, prefix=prefix, key_hash=digest, created_by=user.id
    )
    db.add(obj)
    db.flush()
    audit(db, Actor.of(user), "api_key.created", "api_key", obj.id, {"name": obj.name, "scopes": obj.scopes}, request)
    db.commit()
    db.refresh(obj)
    return ApiKeyCreated(**ApiKeyOut.model_validate(obj).model_dump(), api_key=raw)


@router.post("/{key_id}/revoke", response_model=ApiKeyOut, summary="Revoke an API key")
def revoke_key(key_id: UUID, request: Request, db: Session = Depends(get_db), user: User = Depends(require_editor)):
    obj = db.get(ApiKey, key_id)
    if not obj:
        raise AppError(404, "common.not_found", resource="api_key")
    obj.is_active = False
    obj.revoked_at = utcnow()
    audit(db, Actor.of(user), "api_key.revoked", "api_key", obj.id, {"name": obj.name}, request)
    db.commit()
    db.refresh(obj)
    return obj
