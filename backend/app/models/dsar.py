"""DSAR (data subject request) management — form designer and tickets.

Simplified fork of PrivaGuard request-service: a DPO designs one or more request
forms (fields, request types, branding, SLA), publishes them as a public page or
an embeddable widget, and works the resulting tickets.

Legal mapping: PDP Law 91/2025/QH15 and NĐ 356/2025/NĐ-CP (data subject rights and
requests; in force 01/01/2026, replacing NĐ 13/2023/NĐ-CP Đ.9–17 and Đ.26 this was first
mapped to); GDPR Art. 12–22.
"""
import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.session import Base
from app.db.types import UUID, JSONType, utcnow

REQUEST_TYPES = (
    "ACCESS_DATA",
    "RECTIFY_DATA",
    "DELETE_DATA",
    "RESTRICT_PROCESSING",
    "DATA_PORTABILITY",
    "OBJECT_PROCESSING",
    "WITHDRAW_CONSENT",
    "AUTO_DECISION_OBJECTION",
    "OTHER",
)
STATUSES = ("PENDING", "IN_PROGRESS", "NEEDS_INFO", "COMPLETED", "REJECTED", "CANCELLED")
OPEN_STATUSES = ("PENDING", "IN_PROGRESS", "NEEDS_INFO")
PRIORITIES = ("low", "normal", "high", "urgent")
INTAKE_CHANNELS = (
    "web_form",
    "embed",
    "mobile_app",
    "call_center",
    "email",
    "in_person",
    "postal",
    "api",
    "other",
)
FIELD_TYPES = ("text", "email", "tel", "textarea", "select", "date", "checkbox", "number")
NOTE_TYPES = ("internal", "external", "system")

# Allowed status transitions (ticket workflow).
TRANSITIONS = {
    "PENDING": {"IN_PROGRESS", "NEEDS_INFO", "REJECTED", "CANCELLED"},
    "IN_PROGRESS": {"NEEDS_INFO", "COMPLETED", "REJECTED", "CANCELLED"},
    "NEEDS_INFO": {"IN_PROGRESS", "REJECTED", "CANCELLED"},
    "COMPLETED": set(),
    "REJECTED": set(),
    "CANCELLED": set(),
}


class DsarForm(Base):
    __tablename__ = "dsar_forms"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    name = Column(String(128), nullable=False)
    slug = Column(String(64), nullable=False, unique=True, index=True)
    public_key = Column(UUID(), nullable=False, unique=True, default=uuid.uuid4, index=True)
    title_i18n = Column(JSONType, nullable=False, default=dict)
    description_i18n = Column(JSONType, nullable=False, default=dict)
    success_message_i18n = Column(JSONType, nullable=False, default=dict)
    request_types = Column(JSONType, nullable=False, default=list)
    fields = Column(JSONType, nullable=False, default=list)
    sla_hours = Column(Integer, nullable=False, default=72)
    primary_color = Column(String(16), nullable=False, default="#1f6feb")
    logo_url = Column(String(500), nullable=True)
    allowed_origins = Column(JSONType, nullable=False, default=list)
    default_locale = Column(String(8), nullable=False, default="vi")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    requests = relationship("DsarRequest", back_populates="form")


class DsarRequest(Base):
    __tablename__ = "dsar_requests"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    ticket_no = Column(String(32), nullable=False, unique=True, index=True)
    tracking_token_hash = Column(String(64), nullable=True)
    form_id = Column(UUID(), ForeignKey("dsar_forms.id", ondelete="SET NULL"), nullable=True, index=True)
    request_type = Column(String(32), nullable=False, index=True)
    status = Column(String(16), nullable=False, default="PENDING", index=True)
    priority = Column(String(8), nullable=False, default="normal")
    subject_name = Column(String(255), nullable=False)
    subject_email = Column(String(255), nullable=True, index=True)
    subject_phone = Column(String(32), nullable=True)
    subject_ref = Column(String(128), nullable=True, index=True)
    description = Column(Text, nullable=True)
    form_data = Column(JSONType, nullable=False, default=dict)
    intake_channel = Column(String(32), nullable=False, default="web_form", index=True)
    locale = Column(String(8), nullable=True)
    verification_status = Column(String(16), nullable=False, default="unverified")
    assignee_id = Column(UUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    due_at = Column(DateTime, nullable=True, index=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_note = Column(Text, nullable=True)
    created_by = Column(String(64), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    form = relationship("DsarForm", back_populates="requests")
    notes = relationship(
        "DsarNote",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="DsarNote.created_at",
    )


class DsarNote(Base):
    __tablename__ = "dsar_notes"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    request_id = Column(UUID(), ForeignKey("dsar_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    note_type = Column(String(16), nullable=False, default="internal")
    content = Column(Text, nullable=False)
    author_id = Column(String(64), nullable=True)
    author_name = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    request = relationship("DsarRequest", back_populates="notes")
