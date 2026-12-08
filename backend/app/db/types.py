"""Cross-dialect column types (forked from cookie_service db_compat).

UUID maps to native UUID on PostgreSQL and CHAR(36) elsewhere; JSONType maps to
JSONB on PostgreSQL and JSON elsewhere, so the same models run on SQLite tests.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON
from sqlalchemy.dialects import postgresql
from sqlalchemy.types import CHAR, TypeDecorator

JSONType = JSON().with_variant(postgresql.JSONB(), "postgresql")


class UUID(TypeDecorator):
    impl = CHAR
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(postgresql.UUID())
        return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        if isinstance(value, uuid.UUID):
            return str(value)
        return str(uuid.UUID(str(value)))

    def process_result_value(self, value, dialect):
        if value is None or isinstance(value, uuid.UUID):
            return value
        return uuid.UUID(str(value))


def utcnow() -> datetime:
    """Naive UTC timestamp (all DateTime columns store UTC without tzinfo)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)
