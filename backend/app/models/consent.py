"""Consent management — purposes, consents and their history.

Simplified fork of PrivaGuard consent-service: one controller per installation,
data subjects are identified by an external `subject_ref` (customer number,
CIF, user id...) supplied by the integrating channel.

Legal mapping: PDP Law 91/2025/QH15 and NĐ 356/2025/NĐ-CP (consent and withdrawal; they
replaced NĐ 13/2023/NĐ-CP Đ.11–12 on 01/01/2026), GDPR Art. 7.
"""
import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.session import Base
from app.db.types import UUID, JSONType, utcnow

CONSENT_STATUSES = ("granted", "denied", "withdrawn", "expired")
CHANNELS = (
    "web",
    "mobile_app",
    "call_center",
    "in_person",
    "email",
    "sms",
    "paper",
    "api",
    "other",
)
LEGAL_BASES = (
    "consent",
    "contract",
    "legal_obligation",
    "vital_interest",
    "public_task",
    "legitimate_interest",
)


class Purpose(Base):
    __tablename__ = "purposes"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    code = Column(String(64), nullable=False, unique=True, index=True)
    name_i18n = Column(JSONType, nullable=False, default=dict)
    description_i18n = Column(JSONType, nullable=False, default=dict)
    legal_basis = Column(String(32), nullable=False, default="consent")
    data_categories = Column(JSONType, nullable=False, default=list)
    is_sensitive = Column(Boolean, nullable=False, default=False)
    retention_days = Column(Integer, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    version = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    consents = relationship("Consent", back_populates="purpose")


class Consent(Base):
    __tablename__ = "consents"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    subject_ref = Column(String(128), nullable=False, index=True)
    subject_id_hash = Column(String(64), nullable=False, index=True)
    subject_name = Column(String(255), nullable=True)
    subject_email = Column(String(255), nullable=True, index=True)
    subject_phone = Column(String(32), nullable=True)
    purpose_id = Column(UUID(), ForeignKey("purposes.id", ondelete="RESTRICT"), nullable=False, index=True)
    purpose_version = Column(Integer, nullable=False, default=1)
    status = Column(String(16), nullable=False, default="granted", index=True)
    channel = Column(String(32), nullable=False, default="web", index=True)
    source_system = Column(String(128), nullable=True)
    policy_version = Column(String(32), nullable=True)
    locale = Column(String(8), nullable=True)
    granted_at = Column(DateTime, nullable=True)
    withdrawn_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=True, index=True)
    extra = Column(JSONType, nullable=False, default=dict)
    proof_hash = Column(String(64), nullable=False)
    created_by = Column(String(64), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    purpose = relationship("Purpose", back_populates="consents")
    history = relationship(
        "ConsentHistory",
        back_populates="consent",
        cascade="all, delete-orphan",
        order_by="ConsentHistory.created_at",
    )

    __table_args__ = (Index("ix_consents_subject_purpose", "subject_ref", "purpose_id"),)


class ConsentHistory(Base):
    __tablename__ = "consent_history"

    id = Column(UUID(), primary_key=True, default=uuid.uuid4)
    consent_id = Column(UUID(), ForeignKey("consents.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(32), nullable=False)  # created | updated | withdrawn | renewed
    from_status = Column(String(16), nullable=True)
    to_status = Column(String(16), nullable=True)
    channel = Column(String(32), nullable=True)
    actor = Column(String(255), nullable=True)
    reason = Column(Text, nullable=True)
    proof_hash = Column(String(64), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    consent = relationship("Consent", back_populates="history")
