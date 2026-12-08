"""Operator commands.

    python -m app.cli reset-password <email>   # prints a temporary password
"""
from __future__ import annotations

import secrets
import sys

from app.core.security import hash_password
from app.db.init_db import create_tables
from app.db.session import SessionLocal
from app.models.user import User


def reset_password(email: str) -> int:
    create_tables()
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email.lower()).first()
        if not user:
            print(f"No user with e-mail {email}", file=sys.stderr)
            return 1
        temp = secrets.token_urlsafe(12) + "9a"
        user.hashed_password = hash_password(temp)
        user.must_change_password = True
        user.is_active = True
        user.failed_attempts = 0
        user.locked_until = None
        db.commit()
        print(f"Temporary password for {user.email}: {temp}")
        return 0
    finally:
        db.close()


def main(argv=None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    if len(argv) == 2 and argv[0] == "reset-password":
        return reset_password(argv[1])
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())
