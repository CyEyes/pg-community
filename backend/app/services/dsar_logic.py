"""DSAR ticket logic: numbering, SLA, workflow, public form rendering."""
from __future__ import annotations

import secrets
from datetime import timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.i18n import AppError, pick
from app.core.security import hash_secret
from app.db.types import utcnow
from app.models.dsar import OPEN_STATUSES, REQUEST_TYPES, TRANSITIONS, DsarForm, DsarNote, DsarRequest

REQUEST_TYPE_LABELS: Dict[str, Dict[str, str]] = {
    "ACCESS_DATA": {"vi": "Truy cập dữ liệu cá nhân", "en": "Access my personal data", "ko": "개인정보 열람", "zh": "访问个人数据"},
    "RECTIFY_DATA": {"vi": "Chỉnh sửa dữ liệu", "en": "Correct my data", "ko": "개인정보 정정", "zh": "更正数据"},
    "DELETE_DATA": {"vi": "Xoá dữ liệu", "en": "Delete my data", "ko": "개인정보 삭제", "zh": "删除数据"},
    "RESTRICT_PROCESSING": {"vi": "Hạn chế xử lý", "en": "Restrict processing", "ko": "처리 제한", "zh": "限制处理"},
    "DATA_PORTABILITY": {"vi": "Cung cấp / chuyển dữ liệu", "en": "Data portability", "ko": "개인정보 이동", "zh": "数据可携"},
    "OBJECT_PROCESSING": {"vi": "Phản đối xử lý", "en": "Object to processing", "ko": "처리 반대", "zh": "反对处理"},
    "WITHDRAW_CONSENT": {"vi": "Rút lại sự đồng ý", "en": "Withdraw consent", "ko": "동의 철회", "zh": "撤回同意"},
    "AUTO_DECISION_OBJECTION": {
        "vi": "Phản đối quyết định tự động",
        "en": "Object to automated decisions",
        "ko": "자동화된 결정 거부",
        "zh": "反对自动化决策",
    },
    "OTHER": {"vi": "Yêu cầu khác", "en": "Other request", "ko": "기타 요청", "zh": "其他请求"},
}

DEFAULT_FORM: Dict[str, Any] = {
    "name": "Default DSAR form",
    "slug": "default",
    "title_i18n": {
        "vi": "Yêu cầu thực hiện quyền của chủ thể dữ liệu",
        "en": "Data subject rights request",
        "ko": "정보주체 권리 행사 요청",
        "zh": "数据主体权利请求",
    },
    "description_i18n": {
        "vi": "Gửi yêu cầu truy cập, chỉnh sửa, xoá hoặc rút lại đồng ý đối với dữ liệu cá nhân của bạn.",
        "en": "Ask to access, correct, delete or withdraw consent for your personal data.",
        "ko": "개인정보의 열람, 정정, 삭제 또는 동의 철회를 요청하세요.",
        "zh": "申请访问、更正、删除您的个人数据或撤回同意。",
    },
    "success_message_i18n": {
        "vi": "Chúng tôi đã nhận yêu cầu. Vui lòng lưu mã yêu cầu và mã tra cứu để theo dõi tiến độ.",
        "en": "We have received your request. Keep the ticket number and tracking code to follow its progress.",
        "ko": "요청이 접수되었습니다. 진행 상황 확인을 위해 티켓 번호와 조회 코드를 보관하세요.",
        "zh": "我们已收到您的请求。请保存工单号和查询码以跟踪进度。",
    },
    "request_types": list(REQUEST_TYPES),
    "fields": [
        {
            "key": "id_number",
            "type": "text",
            "label_i18n": {"vi": "Số CCCD/Hộ chiếu", "en": "ID / passport number", "ko": "신분증 번호", "zh": "身份证/护照号码"},
            "placeholder_i18n": {},
            "required": False,
            "options": [],
            "max_length": 32,
        }
    ],
}


def seed_default_form(db: Session) -> Optional[DsarForm]:
    if db.query(DsarForm.id).first():
        return None
    form = DsarForm(**DEFAULT_FORM, sla_hours=settings.DSAR_DEFAULT_SLA_HOURS)
    db.add(form)
    db.commit()
    return form


def next_ticket_no(db: Session) -> str:
    """DSAR-YYYYMMDD-XXXXXX with a random suffix (unique index guarantees no clash)."""
    day = utcnow().strftime("%Y%m%d")
    for _ in range(5):
        candidate = f"DSAR-{day}-{secrets.token_hex(3).upper()}"
        if not db.query(DsarRequest.id).filter(DsarRequest.ticket_no == candidate).first():
            return candidate
    return f"DSAR-{day}-{secrets.token_hex(6).upper()}"  # pragma: no cover


def is_overdue(req: DsarRequest) -> bool:
    return bool(req.due_at and req.status in OPEN_STATUSES and req.due_at < utcnow())


def create_request(
    db: Session,
    *,
    request_type: str,
    subject_name: str,
    intake_channel: str,
    actor: str,
    form: Optional[DsarForm] = None,
    subject_email: Optional[str] = None,
    subject_phone: Optional[str] = None,
    subject_ref: Optional[str] = None,
    description: Optional[str] = None,
    priority: str = "normal",
    locale: Optional[str] = None,
    form_data: Optional[Dict[str, Any]] = None,
    with_tracking: bool = False,
):
    sla = form.sla_hours if form else settings.DSAR_DEFAULT_SLA_HOURS
    tracking_code = secrets.token_urlsafe(9) if with_tracking else None
    req = DsarRequest(
        ticket_no=next_ticket_no(db),
        tracking_token_hash=hash_secret(tracking_code) if tracking_code else None,
        form_id=form.id if form else None,
        request_type=request_type,
        subject_name=subject_name.strip(),
        subject_email=subject_email,
        subject_phone=subject_phone,
        subject_ref=subject_ref,
        description=description,
        form_data=form_data or {},
        intake_channel=intake_channel,
        priority=priority,
        locale=locale,
        due_at=utcnow() + timedelta(hours=sla),
        created_by=actor,
    )
    db.add(req)
    db.flush()
    add_note(db, req, "system", f"Request received via {intake_channel}.", None, "system")
    return req, tracking_code


def add_note(db: Session, req: DsarRequest, note_type: str, content: str, author_id, author_name) -> DsarNote:
    note = DsarNote(request=req, note_type=note_type, content=content, author_id=author_id, author_name=author_name)
    db.add(note)
    return note


def change_status(db: Session, req: DsarRequest, new_status: str, actor_label: str) -> None:
    if new_status == req.status:
        return
    if new_status not in TRANSITIONS.get(req.status, set()):
        raise AppError(409, "dsar.invalid_transition", from_status=req.status, to_status=new_status)
    old = req.status
    req.status = new_status
    if new_status in ("COMPLETED", "REJECTED", "CANCELLED"):
        req.resolved_at = utcnow()
    add_note(db, req, "system", f"Status changed {old} -> {new_status} by {actor_label}.", None, "system")


def validate_submission(form: DsarForm, request_type: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if request_type not in (form.request_types or []):
        raise AppError(422, "dsar.type_not_allowed", type=request_type)
    clean: Dict[str, Any] = {}
    for f in form.fields or []:
        key = f["key"]
        value = data.get(key)
        if isinstance(value, str):
            value = value.strip()
        if f.get("required") and value in (None, "", False):
            raise AppError(422, "dsar.field_required", field=key)
        if value in (None, ""):
            continue
        if f.get("type") == "select":
            allowed = {str(o.get("value")) for o in f.get("options") or []}
            if str(value) not in allowed:
                raise AppError(422, "common.invalid_value", field=key)
        if isinstance(value, str) and len(value) > (f.get("max_length") or 2000):
            raise AppError(422, "common.invalid_value", field=key)
        clean[key] = value
    return clean  # unknown keys are dropped


def public_form(form: DsarForm, lang: str) -> Dict[str, Any]:
    default = form.default_locale or "vi"
    return {
        "slug": form.slug,
        "locale": lang,
        "title": pick(form.title_i18n, lang, default),
        "description": pick(form.description_i18n, lang, default),
        "primary_color": form.primary_color,
        "logo_url": form.logo_url,
        "request_types": [
            {"value": t, "label": pick(REQUEST_TYPE_LABELS.get(t), lang, default) or t} for t in form.request_types or []
        ],
        "fields": [
            {
                "key": f["key"],
                "type": f.get("type", "text"),
                "label": pick(f.get("label_i18n"), lang, default) or f["key"],
                "placeholder": pick(f.get("placeholder_i18n"), lang, default),
                "required": bool(f.get("required")),
                "max_length": f.get("max_length"),
                "options": [
                    {"value": str(o.get("value")), "label": pick(o.get("label_i18n"), lang, default) or str(o.get("value"))}
                    for o in f.get("options") or []
                ],
            }
            for f in form.fields or []
        ],
    }


def stats(db: Session) -> Dict[str, Any]:
    def grouped(col) -> Dict[str, int]:
        return {str(k): int(n) for k, n in db.query(col, func.count(DsarRequest.id)).group_by(col).all()}

    now = utcnow()
    open_q = db.query(func.count(DsarRequest.id)).filter(DsarRequest.status.in_(OPEN_STATUSES))
    return {
        "total": db.query(func.count(DsarRequest.id)).scalar() or 0,
        "open": open_q.scalar() or 0,
        "overdue": open_q.filter(DsarRequest.due_at < now).scalar() or 0,
        "due_soon": db.query(func.count(DsarRequest.id))
        .filter(
            DsarRequest.status.in_(OPEN_STATUSES),
            DsarRequest.due_at >= now,
            DsarRequest.due_at <= now + timedelta(hours=24),
        )
        .scalar()
        or 0,
        "by_status": grouped(DsarRequest.status),
        "by_type": grouped(DsarRequest.request_type),
        "by_channel": grouped(DsarRequest.intake_channel),
    }


def to_out(req: DsarRequest, with_notes: bool = False) -> Dict[str, Any]:
    from app.schemas.dsar import DsarRequestDetail, DsarRequestOut

    model = DsarRequestDetail if with_notes else DsarRequestOut
    out = model.model_validate(req)
    out.is_overdue = is_overdue(req)
    return out.model_dump()


def external_messages(req: DsarRequest) -> List[Dict[str, Any]]:
    return [
        {"content": n.content, "created_at": n.created_at.isoformat()}
        for n in req.notes
        if n.note_type == "external"
    ]
