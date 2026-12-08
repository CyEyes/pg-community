"""Authentication: login, refresh, profile, password change."""
from __future__ import annotations

from datetime import timedelta

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import Actor, _uuid_or_none, audit, get_current_user
from app.core.config import settings
from app.core.i18n import AppError
from app.core.security import create_token, decode_token, hash_password, password_is_strong, verify_password
from app.db.session import get_db
from app.db.types import utcnow
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdate,
    RefreshRequest,
    TokenResponse,
    UserOut,
)

router = APIRouter()

# Spent on unknown e-mails so a failed login takes the same time either way.
_DUMMY_HASH = hash_password("timing-equaliser-not-a-password-0")


def _tokens(user: User) -> TokenResponse:
    extra = {"role": user.role, "email": user.email}
    return TokenResponse(
        access_token=create_token(str(user.id), "access", extra),
        refresh_token=create_token(str(user.id), "refresh"),
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse, summary="Log in with e-mail and password")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    now = utcnow()
    if user is None:
        verify_password(payload.password, _DUMMY_HASH)
        raise AppError(401, "auth.invalid_credentials")
    if user.locked_until and user.locked_until > now:
        raise AppError(429, "auth.locked", minutes=settings.LOGIN_LOCKOUT_MINUTES)
    if not verify_password(payload.password, user.hashed_password):
        user.failed_attempts = (user.failed_attempts or 0) + 1
        if user.failed_attempts >= settings.LOGIN_MAX_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
            user.failed_attempts = 0
            audit(db, Actor.of(user), "auth.locked", "user", user.id, request=request)
        db.commit()
        raise AppError(401, "auth.invalid_credentials")
    if not user.is_active:
        raise AppError(403, "auth.inactive")
    user.failed_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    audit(db, Actor.of(user), "auth.login", "user", user.id, request=request)
    db.commit()
    db.refresh(user)
    return _tokens(user)


@router.post("/refresh", response_model=TokenResponse, summary="Exchange a refresh token for new tokens")
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)):
    data = decode_token(payload.refresh_token, "refresh")
    if not data:
        raise AppError(401, "auth.invalid_token")
    uid = _uuid_or_none(data["sub"])
    user = db.get(User, uid) if uid else None
    if not user or not user.is_active:
        raise AppError(401, "auth.invalid_token")
    return _tokens(user)


@router.post("/logout", status_code=204, summary="Log out (client discards its tokens)")
def logout(user: User = Depends(get_current_user)):
    return None


@router.get("/me", response_model=UserOut, summary="Current user")
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut, summary="Update own profile")
def update_me(payload: ProfileUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@router.post("/change-password", status_code=204, summary="Change own password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not verify_password(payload.current_password, user.hashed_password):
        raise AppError(400, "auth.wrong_password")
    if not password_is_strong(payload.new_password):
        raise AppError(422, "auth.weak_password", min=settings.PASSWORD_MIN_LENGTH)
    user.hashed_password = hash_password(payload.new_password)
    user.must_change_password = False
    audit(db, Actor.of(user), "auth.password_changed", "user", user.id, request=request)
    db.commit()
