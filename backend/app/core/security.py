"""Password hashing, JWT issuance and API-key hashing."""
from __future__ import annotations

import hashlib
import json
import re
import secrets
from datetime import timedelta
from typing import Any, Dict, Optional, Tuple

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings
from app.db.types import utcnow

ALGORITHM = "HS256"  # fixed in code, never read from env
API_KEY_PREFIX = "pgc_"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("ascii")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8")[:72], hashed.encode("ascii"))
    except ValueError:
        return False


def password_is_strong(password: str) -> bool:
    return (
        len(password) >= settings.PASSWORD_MIN_LENGTH
        and re.search(r"[A-Za-z]", password) is not None
        and re.search(r"\d", password) is not None
    )


def create_token(subject: str, token_type: str, extra: Optional[Dict[str, Any]] = None) -> str:
    minutes = settings.ACCESS_TOKEN_EXPIRE_MINUTES if token_type == "access" else settings.REFRESH_TOKEN_EXPIRE_MINUTES
    now = utcnow()
    payload: Dict[str, Any] = {
        "sub": subject,
        "type": token_type,
        "iat": now,
        "exp": now + timedelta(minutes=minutes),
        "jti": secrets.token_hex(8),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str, expected_type: str) -> Optional[Dict[str, Any]]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
    if payload.get("type") != expected_type or not payload.get("sub"):
        return None
    return payload


def generate_api_key() -> Tuple[str, str, str]:
    """Returns (plaintext, prefix, sha256). Only the hash is stored."""
    raw = API_KEY_PREFIX + secrets.token_urlsafe(32)
    return raw, raw[:12], hash_secret(raw)


def hash_secret(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def canonical_proof(payload: Dict[str, Any]) -> str:
    """SHA-256 of canonical JSON — tamper evidence for consent records."""
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def hash_subject(subject_ref: str, namespace: str = "pg-consent") -> str:
    return hashlib.sha256(f"{namespace}:{subject_ref}".encode("utf-8")).hexdigest()
