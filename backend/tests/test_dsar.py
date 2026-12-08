"""DSAR management: form designer, tickets, workflow, public form and tracking."""
import uuid
from datetime import timedelta

from app.db.types import utcnow
from app.models.dsar import DsarRequest
from app.services import dsar_logic

FORM = {
    "name": "Banking DSAR",
    "slug": "banking",
    "title_i18n": {"vi": "Yêu cầu quyền dữ liệu", "en": "Data rights request"},
    "success_message_i18n": {"vi": "Đã nhận", "en": "Received"},
    "request_types": ["ACCESS_DATA", "DELETE_DATA"],
    "fields": [
        {"key": "cif", "type": "text", "label_i18n": {"vi": "Số CIF", "en": "CIF"}, "required": True, "max_length": 10},
        {
            "key": "branch",
            "type": "select",
            "label_i18n": {"en": "Branch"},
            "options": [{"value": "hn", "label_i18n": {"en": "Ha Noi"}}, {"value": "hcm", "label_i18n": {"en": "HCMC"}}],
        },
    ],
    "sla_hours": 48,
    "primary_color": "#0e7490",
    "allowed_origins": ["https://bank.example.com"],
}


def _form(client, admin, **overrides):
    r = client.post("/api/v1/dsar/forms", headers=admin, json={**FORM, **overrides})
    assert r.status_code == 201, r.text
    return r.json()


def _submit(client, ref="banking", **overrides):
    body = {"request_type": "ACCESS_DATA", "full_name": "Lê C", "email": "c@example.com", "data": {"cif": "123", "branch": "hn"}}
    body.update(overrides)
    return client.post(f"/api/v1/dsar/public/forms/{ref}/submit", json=body)


# ------------------------------------------------------------------ form designer
def test_default_form_seeded(client, admin, db):
    forms = client.get("/api/v1/dsar/forms", headers=admin).json()
    assert [f["slug"] for f in forms] == ["default"]
    assert dsar_logic.seed_default_form(db) is None  # idempotent


def test_form_crud(client, admin):
    f = _form(client, admin)
    assert f["sla_hours"] == 48 and len(f["fields"]) == 2
    assert client.post("/api/v1/dsar/forms", headers=admin, json=FORM).status_code == 409
    assert client.get(f"/api/v1/dsar/forms/{f['id']}", headers=admin).json()["slug"] == "banking"
    r = client.patch(f"/api/v1/dsar/forms/{f['id']}", headers=admin, json={"sla_hours": 24, "is_active": False})
    assert r.json()["sla_hours"] == 24 and r.json()["is_active"] is False
    old_key = f["public_key"]
    assert client.post(f"/api/v1/dsar/forms/{f['id']}/rotate-key", headers=admin).json()["public_key"] != old_key
    assert client.delete(f"/api/v1/dsar/forms/{f['id']}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/dsar/forms/{f['id']}", headers=admin).status_code == 404


def test_form_validation(client, admin):
    bad = [
        {"slug": "Bad Slug"},
        {"request_types": []},
        {"request_types": ["HACK"]},
        {"primary_color": "red"},
        {"logo_url": "javascript:alert(1)"},
        {"fields": [{"key": "email"}]},
        {"fields": [{"key": "x", "type": "file"}]},
        {"fields": [{"key": "x", "type": "select"}]},
        {"fields": [{"key": "x"}, {"key": "x"}]},
        {"title_i18n": {"jp": "x"}},
    ]
    for override in bad:
        assert client.post("/api/v1/dsar/forms", headers=admin, json={**FORM, **override}).status_code == 422, override


def test_form_preview_and_snippet(client, admin):
    f = _form(client, admin)
    r = client.get(f"/api/v1/dsar/forms/{f['id']}/preview", headers={**admin, "Accept-Language": "en"})
    body = r.json()
    assert body["title"] == "Data rights request"
    assert [t["value"] for t in body["request_types"]] == ["ACCESS_DATA", "DELETE_DATA"]
    assert body["fields"][1]["options"][1]["label"] == "HCMC"
    snip = client.get(f"/api/v1/dsar/forms/{f['id']}/embed-snippet", headers=admin).json()
    assert snip["public_url"] == "https://privacy.example.com/dsar/banking"
    assert f["public_key"] in snip["embed_snippet"]
    snip = client.get(f"/api/v1/dsar/forms/{f['id']}/embed-snippet", headers=admin, params={"base_url": "https://x.io/"}).json()
    assert snip["api_endpoint"].startswith("https://x.io/api/v1/dsar/public/forms/")


# ------------------------------------------------------------------ public submission
def test_public_form_by_slug_and_key(client, admin):
    f = _form(client, admin)
    assert client.get("/api/v1/dsar/public/forms/banking", params={"lang": "vi"}).json()["title"] == "Yêu cầu quyền dữ liệu"
    assert client.get(f"/api/v1/dsar/public/forms/{f['public_key']}").status_code == 200
    assert client.get("/api/v1/dsar/public/forms/missing").status_code == 404
    client.patch(f"/api/v1/dsar/forms/{f['id']}", headers=admin, json={"is_active": False})
    r = client.get("/api/v1/dsar/public/forms/banking", headers={"Accept-Language": "ko"})
    assert r.status_code == 404 and r.json()["detail"] == "이 요청 양식은 사용할 수 없습니다."


def test_public_submit_and_track(client, admin):
    _form(client, admin)
    r = _submit(client, data={"cif": " 123 ", "branch": "hn", "unknown": "dropped"}, locale="vi")
    assert r.status_code == 201
    res = r.json()
    assert res["ticket_no"].startswith("DSAR-") and res["message"] == "Đã nhận"
    ticket = client.get("/api/v1/dsar/requests", headers=admin, params={"search": res["ticket_no"]}).json()["items"][0]
    assert ticket["form_data"] == {"cif": "123", "branch": "hn"}
    assert ticket["intake_channel"] == "web_form"
    # due date follows the form SLA (48h)
    created = ticket["created_at"]
    assert ticket["due_at"] > created

    tr = client.post("/api/v1/dsar/public/track", json={"ticket_no": res["ticket_no"], "tracking_code": res["tracking_code"]})
    assert tr.status_code == 200 and tr.json()["status"] == "PENDING" and tr.json()["messages"] == []
    bad = client.post("/api/v1/dsar/public/track", json={"ticket_no": res["ticket_no"], "tracking_code": "wrong"})
    assert bad.status_code == 404 and bad.json()["code"] == "dsar.tracking_failed"
    assert client.post("/api/v1/dsar/public/track", json={"ticket_no": "nope", "tracking_code": "x"}).status_code == 404


def test_public_submit_validation(client, admin):
    _form(client, admin)
    assert _submit(client, request_type="DATA_PORTABILITY").json()["code"] == "dsar.type_not_allowed"
    assert _submit(client, data={"branch": "hn"}).json()["code"] == "dsar.field_required"
    assert _submit(client, data={"cif": "1", "branch": "dn"}).status_code == 422
    assert _submit(client, data={"cif": "12345678901"}).status_code == 422
    assert _submit(client, email=None).status_code == 422  # no contact at all
    assert _submit(client, extra_field=1).status_code == 422


def test_embed_origin_enforced(client, admin):
    _form(client, admin)
    assert _submit_from(client, "https://evil.example.org").status_code == 403
    r = _submit_from(client, "https://bank.example.com")
    assert r.status_code == 201
    ticket = client.get("/api/v1/dsar/requests", headers=admin, params={"search": r.json()["ticket_no"]}).json()["items"][0]
    assert ticket["intake_channel"] == "embed"


def _submit_from(client, origin):
    body = {"request_type": "ACCESS_DATA", "full_name": "E", "phone": "0909", "data": {"cif": "1"}}
    return client.post("/api/v1/dsar/public/forms/banking/submit", json=body, headers={"Origin": origin})


# ------------------------------------------------------------------ ticket management
def test_manual_ticket_and_workflow(client, admin, dpo):
    r = client.post("/api/v1/dsar/requests", headers=dpo, json={
        "request_type": "RECTIFY_DATA", "subject_name": "Phạm D", "subject_email": "d@example.com",
        "intake_channel": "in_person", "priority": "high"})
    assert r.status_code == 201
    t = r.json()
    url = f"/api/v1/dsar/requests/{t['id']}"
    detail = client.get(url, headers=dpo).json()
    assert detail["notes"][0]["note_type"] == "system"

    me = client.get("/api/v1/auth/me", headers=dpo).json()
    r = client.patch(url, headers=dpo, json={"status": "IN_PROGRESS", "assignee_id": me["id"], "verification_status": "verified"})
    assert r.status_code == 200 and r.json()["assignee_id"] == me["id"] and r.json()["verification_status"] == "verified"
    assert client.get("/api/v1/dsar/requests", headers=dpo, params={"assignee_id": me["id"]}).json()["total"] == 1

    r = client.post(f"{url}/notes", headers=dpo, json={"content": "Please send ID copy", "note_type": "external"})
    assert r.status_code == 201
    client.patch(url, headers=dpo, json={"status": "NEEDS_INFO"})
    client.patch(url, headers=dpo, json={"status": "IN_PROGRESS"})
    r = client.patch(url, headers=dpo, json={"status": "COMPLETED", "resolution_note": "Data corrected"})
    assert r.json()["status"] == "COMPLETED" and r.json()["resolved_at"]

    bad = client.patch(url, headers=dpo, json={"status": "IN_PROGRESS"})
    assert bad.status_code == 409 and bad.json()["code"] == "dsar.invalid_transition"
    assert client.patch(url, headers=dpo, json={"status": "COMPLETED"}).status_code == 200  # same status is a no-op
    assert client.patch(url, headers=dpo, json={"unassign": True}).json()["assignee_id"] is None
    system_notes = [n for n in client.get(url, headers=dpo).json()["notes"] if n["note_type"] == "system"]
    assert len(system_notes) == 5  # received + 4 transitions


def test_ticket_validation_and_errors(client, admin):
    url = "/api/v1/dsar/requests"
    base = {"request_type": "ACCESS_DATA", "subject_name": "X"}
    for extra in ({"request_type": "NOPE"}, {"intake_channel": "fax"}, {"priority": "asap"}, {"subject_email": "x"}):
        assert client.post(url, headers=admin, json={**base, **extra}).status_code == 422
    assert client.post(url, headers=admin, json={**base, "form_id": str(uuid.uuid4())}).status_code == 404
    t = client.post(url, headers=admin, json=base).json()
    turl = f"{url}/{t['id']}"
    assert client.patch(turl, headers=admin, json={"status": "DONE"}).status_code == 422
    assert client.patch(turl, headers=admin, json={"priority": "x"}).status_code == 422
    assert client.patch(turl, headers=admin, json={"verification_status": "x"}).status_code == 422
    assert client.patch(turl, headers=admin, json={"assignee_id": str(uuid.uuid4())}).status_code == 404
    assert client.post(f"{turl}/notes", headers=admin, json={"content": "x", "note_type": "system"}).status_code == 422
    assert client.get(f"{url}/{uuid.uuid4()}", headers=admin).status_code == 404
    assert client.delete(turl, headers=admin).status_code == 204
    assert client.delete(turl, headers=admin).status_code == 404


def test_external_notes_visible_when_tracking(client, admin):
    res = _submit(client, ref="default", data={}).json()
    t = client.get("/api/v1/dsar/requests", headers=admin, params={"search": res["ticket_no"]}).json()["items"][0]
    client.post(f"/api/v1/dsar/requests/{t['id']}/notes", headers=admin, json={"content": "internal only"})
    client.post(f"/api/v1/dsar/requests/{t['id']}/notes", headers=admin, json={"content": "We are on it", "note_type": "external"})
    tr = client.post("/api/v1/dsar/public/track", json={"ticket_no": res["ticket_no"], "tracking_code": res["tracking_code"]}).json()
    assert [m["content"] for m in tr["messages"]] == ["We are on it"]


def test_list_filters_overdue_stats_export(client, admin, db):
    for i, (rt, ch) in enumerate([("ACCESS_DATA", "email"), ("DELETE_DATA", "call_center"), ("DELETE_DATA", "email")]):
        client.post("/api/v1/dsar/requests", headers=admin, json={
            "request_type": rt, "subject_name": f"Sub {i}", "intake_channel": ch, "priority": "urgent" if i == 0 else "normal"})
    first = db.query(DsarRequest).filter(DsarRequest.subject_name == "Sub 0").one()
    first.due_at = utcnow() - timedelta(hours=1)
    second = db.query(DsarRequest).filter(DsarRequest.subject_name == "Sub 1").one()
    second.due_at = utcnow() + timedelta(hours=2)
    db.commit()

    url = "/api/v1/dsar/requests"
    assert client.get(url, headers=admin).json()["total"] == 3
    assert client.get(url, headers=admin, params={"request_type": "DELETE_DATA"}).json()["total"] == 2
    assert client.get(url, headers=admin, params={"channel": "email"}).json()["total"] == 2
    assert client.get(url, headers=admin, params={"priority": "urgent"}).json()["total"] == 1
    assert client.get(url, headers=admin, params={"status": "PENDING"}).json()["total"] == 3
    overdue = client.get(url, headers=admin, params={"overdue": True}).json()
    assert overdue["total"] == 1 and overdue["items"][0]["is_overdue"] is True
    now = utcnow()
    params = {"date_from": (now - timedelta(hours=1)).isoformat(), "date_to": (now + timedelta(hours=1)).isoformat()}
    assert client.get(url, headers=admin, params=params).json()["total"] == 3

    stats = client.get(f"{url}/stats", headers=admin).json()
    assert stats["total"] == 3 and stats["open"] == 3 and stats["overdue"] == 1 and stats["due_soon"] == 1
    assert stats["by_type"] == {"ACCESS_DATA": 1, "DELETE_DATA": 2}

    r = client.get(f"{url}/export", headers=admin, params={"request_type": "DELETE_DATA"})
    assert r.status_code == 200 and len(r.text.strip().splitlines()) == 3


def test_viewer_cannot_change_tickets(client, admin, viewer):
    t = client.post("/api/v1/dsar/requests", headers=admin, json={"request_type": "OTHER", "subject_name": "V"}).json()
    assert client.get(f"/api/v1/dsar/requests/{t['id']}", headers=viewer).status_code == 200
    assert client.patch(f"/api/v1/dsar/requests/{t['id']}", headers=viewer, json={"priority": "low"}).status_code == 403
    assert client.post("/api/v1/dsar/forms", headers=viewer, json=FORM).status_code == 403


def test_deleting_form_keeps_tickets(client, admin):
    f = _form(client, admin)
    res = _submit(client).json()
    client.delete(f"/api/v1/dsar/forms/{f['id']}", headers=admin)
    t = client.get("/api/v1/dsar/requests", headers=admin, params={"search": res["ticket_no"]}).json()["items"][0]
    assert t["form_id"] is None


def test_hosted_page_escapes_input(client):
    r = client.get('/dsar/"><img src=x onerror=alert(1)>')
    assert r.status_code == 200
    assert "<img src=x" not in r.text
    assert "privaguard-dsar.js" in r.text


def test_ticket_numbers_unique(db):
    numbers = {dsar_logic.next_ticket_no(db) for _ in range(50)}
    assert len(numbers) == 50
