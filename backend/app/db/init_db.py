"""Create tables, the bootstrap administrator and default data on first start."""
from __future__ import annotations

import logging
import secrets

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, engine
from app.models.user import User
from app.services.consent_logic import seed_default_purposes
from app.services.dsar_logic import seed_default_form

logger = logging.getLogger("pg_community.init")


def create_tables() -> None:
    import app.models  # noqa: F401  (register models)

    Base.metadata.create_all(bind=engine)


def bootstrap_admin(db: Session) -> None:
    if db.query(User.id).first():
        return
    password = settings.ADMIN_PASSWORD
    generated = not password
    if generated:
        password = secrets.token_urlsafe(14)
    db.add(
        User(
            email=settings.ADMIN_EMAIL.lower(),
            full_name=settings.ADMIN_FULL_NAME,
            hashed_password=hash_password(password),
            role="admin",
            must_change_password=generated,
        )
    )
    db.commit()
    if generated:
        # Printed once so the operator can sign in; it must be changed at first login.
        logger.warning(
            "Bootstrap admin created: %s / %s  (change this password after signing in)",
            settings.ADMIN_EMAIL,
            password,
        )
    else:
        logger.info("Bootstrap admin created: %s", settings.ADMIN_EMAIL)


def init(db: Session) -> None:
    create_tables()
    bootstrap_admin(db)
    seed_default_purposes(db)
    seed_default_form(db)
