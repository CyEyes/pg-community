"""Request dependencies: DB session, JWT user, roles, API-key scopes, audit."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, Optional, Union

from fastapi import Depends, Request, Security
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.i18n import AppError
from app.core.security import decode_token, hash_secret
from app.db.session import get_db
from app.db.types import utcnow
from app.models.user import ApiKey, AuditLog, User

bearer = HTTPBearer(auto_error=False, description="JWT from POST /api/v1/auth/login")
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False, description="Integration key (pgc_...)")


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise AppError(401, "auth.not_authenticated", headers={"WWW-Authenticate": "Bearer"})
    payload = decode_token(credentials.credentials, "access")
    if not payload:
        raise AppError(401, "auth.invalid_token", headers={"WWW-Authenticate": "Bearer"})
    uid = _uuid_or_none(payload["sub"])
    user = db.get(User, uid) if uid else None
    if not user:
        raise AppError(401, "auth.invalid_token")
    if not user.is_active:
        raise AppError(403, "auth.inactive")
    return user


def require_roles(*roles: str):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise AppError(403, "auth.forbidden")
        return user

    return checker


# admin and dpo can change data, viewer is read-only
require_editor = require_roles("admin", "dpo")
require_admin = require_roles("admin")
require_reader = require_roles("admin", "dpo", "viewer")


def require_scope(scope: str):
    def checker(
        key: Optional[str] = Security(api_key_header),
        db: Session = Depends(get_db),
    ) -> ApiKey:
        if not key:
            raise AppError(401, "apikey.invalid")
        obj = db.query(ApiKey).filter(ApiKey.key_hash == hash_secret(key)).first()
        if not obj or not obj.is_active:
            raise AppError(401, "apikey.invalid")
        if scope not in (obj.scopes or []):
            raise AppError(403, "apikey.missing_scope", scope=scope)
        obj.last_used_at = utcnow()
        db.commit()
        return obj

    return checker


@dataclass
class Actor:
    type: str
    id: Optional[str]
    label: Optional[str]

    @classmethod
    def of(cls, who: Union[User, ApiKey, None]) -> "Actor":
        if isinstance(who, User):
            return cls("user", str(who.id), who.email)
        if isinstance(who, ApiKey):
            return cls("api_key", str(who.id), f"api_key:{who.name}")
        return cls("public", None, "public")


def client_ip(request: Optional[Request]) -> Optional[str]:
    if request is None:
        return None
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else None


def audit(
    db: Session,
    actor: Actor,
    action: str,
    resource_type: str,
    resource_id: Any = None,
    details: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None,
) -> None:
    """Append an audit entry; committed together with the caller's transaction."""
    db.add(
        AuditLog(
            actor_type=actor.type,
            actor_id=actor.id,
            actor_label=actor.label,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id is not None else None,
            details=details or {},
            ip=client_ip(request),
        )
    )


def _uuid_or_none(value: str):
    import uuid

    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


def require_by_method(request: Request, user: User = Depends(get_current_user)) -> User:
    """Router-wide guard: everyone signed in may read, only admin/dpo may write."""
    allowed = ("admin", "dpo", "viewer") if request.method in ("GET", "HEAD", "OPTIONS") else ("admin", "dpo")
    if user.role not in allowed:
        raise AppError(403, "auth.forbidden")
    return user
