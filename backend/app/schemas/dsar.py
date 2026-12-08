"""DSAR form-designer and ticket schemas."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models.dsar import FIELD_TYPES, INTAKE_CHANNELS, NOTE_TYPES, PRIORITIES, REQUEST_TYPES, STATUSES
from app.schemas.consent import _check_i18n

_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{1,63}$")
_KEY = re.compile(r"^[a-z][a-z0-9_]{0,63}$")
_HEX = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
# Built-in subject fields every form collects (cannot be redefined as custom fields).
RESERVED_KEYS = {"full_name", "email", "phone", "subject_ref", "request_type", "description", "locale"}


class _ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class FormField(BaseModel):
    key: str
    type: str = "text"
    label_i18n: Dict[str, str] = Field(default_factory=dict)
    placeholder_i18n: Dict[str, str] = Field(default_factory=dict)
    required: bool = False
    options: List[Dict[str, Any]] = Field(default_factory=list, description="[{value, label_i18n}] for select")
    max_length: Optional[int] = Field(default=None, ge=1, le=10000)

    @field_validator("key")
    @classmethod
    def _key(cls, v):
        if not _KEY.match(v) or v in RESERVED_KEYS:
            raise ValueError("key must be snake_case and not a reserved field")
        return v

    @field_validator("type")
    @classmethod
    def _type(cls, v):
        if v not in FIELD_TYPES:
            raise ValueError(f"type must be one of {list(FIELD_TYPES)}")
        return v

    @field_validator("label_i18n", "placeholder_i18n")
    @classmethod
    def _i18n(cls, v):
        return _check_i18n(v)

    @model_validator(mode="after")
    def _select_needs_options(self):
        if self.type == "select" and not self.options:
            raise ValueError("select fields need options")
        return self


def _check_types(v: Optional[List[str]]) -> Optional[List[str]]:
    if v is None:
        return v
    bad = [t for t in v if t not in REQUEST_TYPES]
    if bad or not v:
        raise ValueError(f"request_types must be a non-empty subset of {list(REQUEST_TYPES)}")
    return list(dict.fromkeys(v))


def _check_fields(v: Optional[List[FormField]]) -> Optional[List[FormField]]:
    if v is None:
        return v
    keys = [f.key for f in v]
    if len(keys) != len(set(keys)):
        raise ValueError("field keys must be unique")
    return v


def _check_color(v: Optional[str]) -> Optional[str]:
    if v is not None and not _HEX.match(v):
        raise ValueError("colour must be a hex value such as #1f6feb")
    return v


def _check_url(v: Optional[str]) -> Optional[str]:
    if v and not re.match(r"^https?://", v):
        raise ValueError("logo_url must be an http(s) URL")
    return v or None


class DsarFormCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(..., min_length=2, max_length=128)
    slug: str
    title_i18n: Dict[str, str] = Field(default_factory=dict)
    description_i18n: Dict[str, str] = Field(default_factory=dict)
    success_message_i18n: Dict[str, str] = Field(default_factory=dict)
    request_types: List[str] = Field(default_factory=lambda: list(REQUEST_TYPES))
    fields: List[FormField] = Field(default_factory=list)
    sla_hours: int = Field(default=72, ge=1, le=24 * 90)
    primary_color: str = "#1f6feb"
    logo_url: Optional[str] = None
    allowed_origins: List[str] = Field(default_factory=list)
    default_locale: str = "vi"
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def _slug(cls, v):
        v = v.strip().lower()
        if not _SLUG.match(v):
            raise ValueError("slug must be 2-64 chars: a-z, 0-9, -")
        return v

    _types = field_validator("request_types")(classmethod(lambda cls, v: _check_types(v)))
    _fields = field_validator("fields")(classmethod(lambda cls, v: _check_fields(v)))
    _color = field_validator("primary_color")(classmethod(lambda cls, v: _check_color(v)))
    _url = field_validator("logo_url")(classmethod(lambda cls, v: _check_url(v)))
    _i18n = field_validator("title_i18n", "description_i18n", "success_message_i18n")(
        classmethod(lambda cls, v: _check_i18n(v))
    )


class DsarFormUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Optional[str] = Field(default=None, min_length=2, max_length=128)
    title_i18n: Optional[Dict[str, str]] = None
    description_i18n: Optional[Dict[str, str]] = None
    success_message_i18n: Optional[Dict[str, str]] = None
    request_types: Optional[List[str]] = None
    fields: Optional[List[FormField]] = None
    sla_hours: Optional[int] = Field(default=None, ge=1, le=24 * 90)
    primary_color: Optional[str] = None
    logo_url: Optional[str] = None
    allowed_origins: Optional[List[str]] = None
    default_locale: Optional[str] = None
    is_active: Optional[bool] = None

    _types = field_validator("request_types")(classmethod(lambda cls, v: _check_types(v)))
    _fields = field_validator("fields")(classmethod(lambda cls, v: _check_fields(v)))
    _color = field_validator("primary_color")(classmethod(lambda cls, v: _check_color(v)))
    _url = field_validator("logo_url")(classmethod(lambda cls, v: _check_url(v)))
    _i18n = field_validator("title_i18n", "description_i18n", "success_message_i18n")(
        classmethod(lambda cls, v: _check_i18n(v))
    )


class DsarFormOut(_ORM):
    id: UUID
    name: str
    slug: str
    public_key: UUID
    title_i18n: Dict[str, str]
    description_i18n: Dict[str, str]
    success_message_i18n: Dict[str, str]
    request_types: List[str]
    fields: List[Dict[str, Any]]
    sla_hours: int
    primary_color: str
    logo_url: Optional[str]
    allowed_origins: List[str]
    default_locale: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class PublicFormOut(BaseModel):
    slug: str
    locale: str
    title: str
    description: str
    primary_color: str
    logo_url: Optional[str]
    request_types: List[Dict[str, str]]
    fields: List[Dict[str, Any]]


class PublicSubmit(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_type: str
    full_name: str = Field(..., min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=32)
    subject_ref: Optional[str] = Field(default=None, max_length=128)
    description: Optional[str] = Field(default=None, max_length=5000)
    locale: Optional[str] = None
    data: Dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _contact(self):
        if not self.email and not self.phone:
            raise ValueError("email or phone is required so the controller can respond")
        return self


class SubmitResult(BaseModel):
    ticket_no: str
    tracking_code: str
    status: str
    due_at: Optional[datetime]
    message: str


class TrackQuery(BaseModel):
    ticket_no: str
    tracking_code: str


class TrackResult(BaseModel):
    ticket_no: str
    request_type: str
    status: str
    created_at: datetime
    due_at: Optional[datetime]
    resolved_at: Optional[datetime]
    messages: List[Dict[str, Any]]


class DsarRequestCreate(BaseModel):
    """Manual intake by the DPO or a channel integration (call centre, branch...)."""
    model_config = ConfigDict(extra="forbid")
    request_type: str
    subject_name: str = Field(..., min_length=1, max_length=255)
    subject_email: Optional[EmailStr] = None
    subject_phone: Optional[str] = Field(default=None, max_length=32)
    subject_ref: Optional[str] = Field(default=None, max_length=128)
    description: Optional[str] = Field(default=None, max_length=5000)
    intake_channel: str = "other"
    priority: str = "normal"
    form_id: Optional[UUID] = None
    locale: Optional[str] = None
    form_data: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("request_type")
    @classmethod
    def _type(cls, v):
        if v not in REQUEST_TYPES:
            raise ValueError(f"request_type must be one of {list(REQUEST_TYPES)}")
        return v

    @field_validator("intake_channel")
    @classmethod
    def _channel(cls, v):
        if v not in INTAKE_CHANNELS:
            raise ValueError(f"intake_channel must be one of {list(INTAKE_CHANNELS)}")
        return v

    @field_validator("priority")
    @classmethod
    def _priority(cls, v):
        if v not in PRIORITIES:
            raise ValueError(f"priority must be one of {list(PRIORITIES)}")
        return v


class DsarRequestUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Optional[str] = None
    priority: Optional[str] = None
    assignee_id: Optional[UUID] = None
    unassign: bool = False
    verification_status: Optional[str] = None
    resolution_note: Optional[str] = Field(default=None, max_length=5000)
    due_at: Optional[datetime] = None

    @field_validator("status")
    @classmethod
    def _status(cls, v):
        if v is not None and v not in STATUSES:
            raise ValueError(f"status must be one of {list(STATUSES)}")
        return v

    @field_validator("priority")
    @classmethod
    def _priority(cls, v):
        if v is not None and v not in PRIORITIES:
            raise ValueError(f"priority must be one of {list(PRIORITIES)}")
        return v

    @field_validator("verification_status")
    @classmethod
    def _verif(cls, v):
        if v is not None and v not in ("unverified", "verified", "failed"):
            raise ValueError("verification_status must be unverified, verified or failed")
        return v


class NoteCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: str = Field(..., min_length=1, max_length=5000)
    note_type: str = "internal"

    @field_validator("note_type")
    @classmethod
    def _type(cls, v):
        if v not in NOTE_TYPES or v == "system":
            raise ValueError("note_type must be internal or external")
        return v


class NoteOut(_ORM):
    id: UUID
    note_type: str
    content: str
    author_id: Optional[str]
    author_name: Optional[str]
    created_at: datetime


class DsarRequestOut(_ORM):
    id: UUID
    ticket_no: str
    form_id: Optional[UUID]
    request_type: str
    status: str
    priority: str
    subject_name: str
    subject_email: Optional[str]
    subject_phone: Optional[str]
    subject_ref: Optional[str]
    description: Optional[str]
    form_data: Dict[str, Any]
    intake_channel: str
    locale: Optional[str]
    verification_status: str
    assignee_id: Optional[UUID]
    due_at: Optional[datetime]
    resolved_at: Optional[datetime]
    resolution_note: Optional[str]
    created_by: Optional[str]
    created_at: datetime
    updated_at: datetime
    is_overdue: bool = False


class DsarRequestDetail(DsarRequestOut):
    notes: List[NoteOut] = []


class DsarPage(BaseModel):
    total: int
    items: List[DsarRequestOut]


class DsarStats(BaseModel):
    total: int
    open: int
    overdue: int
    due_soon: int
    by_status: Dict[str, int]
    by_type: Dict[str, int]
    by_channel: Dict[str, int]
