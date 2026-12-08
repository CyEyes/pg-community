"""User administration (admin role) and the audit trail."""
from __future__ import annotations

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.api.deps import Actor, audit, require_admin, require_reader
from app.core.config import settings
from app.core.i18n import AppError
from app.core.security import hash_password, password_is_strong
from app.db.session import get_db
from app.models.user import AuditLog, User
from app.schemas.auth import AuditLogOut, UserCreate, UserOut, UserUpdate

router = APIRouter()


def _get(db: Session, user_id: UUID) -> User:
    obj = db.get(User, user_id)
    if not obj:
        raise AppError(404, "common.not_found", resource="user")
    return obj


@router.get("/users", response_model=List[UserOut], summary="List users")
def list_users(db: Session = Depends(get_db), _: User = Depends(require_reader)):
    return db.query(User).order_by(User.created_at.asc()).all()


@router.post("/users", response_model=UserOut, status_code=201, summary="Create a user")
def create_user(payload: UserCreate, request: Request, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    email = payload.email.lower()
    if db.query(User.id).filter(User.email == email).first():
        raise AppError(409, "common.conflict", resource="user")
    if not password_is_strong(payload.password):
        raise AppError(422, "auth.weak_password", min=settings.PASSWORD_MIN_LENGTH)
    user = User(
        email=email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        preferred_locale=payload.preferred_locale,
        must_change_password=True,
    )
    db.add(user)
    db.flush()
    audit(db, Actor.of(admin), "user.created", "user", user.id, {"email": email, "role": payload.role}, request)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}", response_model=UserOut, summary="Update a user")
def update_user(
    user_id: UUID, payload: UserUpdate, request: Request, db: Session = Depends(get_db), admin: User = Depends(require_admin)
):
    user = _get(db, user_id)
    data = payload.model_dump(exclude_unset=True)
    if user.id == admin.id and (data.get("is_active") is False or data.get("role", "admin") != "admin"):
        raise AppError(400, "user.self_action")
    password = data.pop("password", None)
    if password:
        if not password_is_strong(password):
            raise AppError(422, "auth.weak_password", min=settings.PASSWORD_MIN_LENGTH)
        user.hashed_password = hash_password(password)
        user.must_change_password = True
    for k, v in data.items():
        setattr(user, k, v)
    audit(db, Actor.of(admin), "user.updated", "user", user.id, {k: v for k, v in data.items()}, request)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204, summary="Delete a user")
def delete_user(user_id: UUID, request: Request, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = _get(db, user_id)
    if user.id == admin.id:
        raise AppError(400, "user.self_action")
    audit(db, Actor.of(admin), "user.deleted", "user", user.id, {"email": user.email}, request)
    db.delete(user)
    db.commit()


@router.get("/audit-logs", response_model=List[AuditLogOut], summary="Audit trail (admin)")
def audit_logs(
    resource_type: Optional[str] = None,
    resource_id: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    q = db.query(AuditLog)
    if resource_type:
        q = q.filter(AuditLog.resource_type == resource_type)
    if resource_id:
        q = q.filter(AuditLog.resource_id == resource_id)
    return q.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()
