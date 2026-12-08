"""Consent management (DPO API): purposes and consent CRUD."""
import uuid
from datetime import timedelta

from app.db.types import utcnow
from app.models.consent import Consent
from app.services import consent_logic

PURPOSE = {
    "code": "Newsletter",
    "name_i18n": {"vi": "Bản tin", "en": "Newsletter"},
    "description_i18n": {"en": "Monthly newsletter"},
    "legal_basis": "consent",
    "data_categories": ["contact"],
    "retention_days": 30,
}


def test_default_purposes_seeded(client, admin):
    codes = {p["code"] for p in client.get("/api/v1/consents/purposes", headers=admin).json()}
    assert codes == {"marketing", "analytics", "third_party_sharing"}


def test_purpose_crud_and_versioning(client, admin):
    r = client.post("/api/v1/consents/purposes", headers=admin, json=PURPOSE)
    assert r.status_code == 201
    p = r.json()
    assert p["code"] == "newsletter" and p["version"] == 1
    assert client.post("/api/v1/consents/purposes", headers=admin, json=PURPOSE).status_code == 409
    assert client.get(f"/api/v1/consents/purposes/{p['id']}", headers=admin).status_code == 200

    # a cosmetic change keeps the version, a wording change bumps it
    r = client.patch(f"/api/v1/consents/purposes/{p['id']}", headers=admin, json={"retention_days": 60})
    assert r.json()["version"] == 1
    r = client.patch(f"/api/v1/consents/purposes/{p['id']}", headers=admin, json={"name_i18n": {"en": "News"}})
    assert r.json()["version"] == 2

    assert len(client.get("/api/v1/consents/purposes", headers=admin, params={"active": True}).json()) == 4
    client.patch(f"/api/v1/consents/purposes/{p['id']}", headers=admin, json={"is_active": False})
    assert len(client.get("/api/v1/consents/purposes", headers=admin, params={"active": False}).json()) == 1

    assert client.delete(f"/api/v1/consents/purposes/{p['id']}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/consents/purposes/{p['id']}", headers=admin).status_code == 404


def test_purpose_validation(client, admin):
    bad = [
        {**PURPOSE, "code": "x"},
        {**PURPOSE, "code": "bad code!"},
        {**PURPOSE, "name_i18n": {}},
        {**PURPOSE, "name_i18n": {"fr": "x"}},
        {**PURPOSE, "legal_basis": "because"},
        {**PURPOSE, "retention_days": 0},
        {**PURPOSE, "unknown": 1},
    ]
    for payload in bad:
        assert client.post("/api/v1/consents/purposes", headers=admin, json=payload).status_code == 422, payload
    pid = client.get("/api/v1/consents/purposes", headers=admin).json()[0]["id"]
    assert client.patch(f"/api/v1/consents/purposes/{pid}", headers=admin, json={"legal_basis": "x"}).status_code == 422


def test_purpose_in_use_cannot_be_deleted(client, admin, purpose):
    client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "marketing"})
    r = client.delete(f"/api/v1/consents/purposes/{purpose['marketing']['id']}", headers=admin)
    assert r.status_code == 409 and r.json()["code"] == "consent.purpose_in_use"


def test_consent_create_get_update_delete(client, admin, purpose):
    payload = {
        "subject_ref": "CIF-001",
        "subject_name": "Nguyễn Văn A",
        "subject_email": "a@example.com",
        "purpose_id": purpose["marketing"]["id"],
        "channel": "call_center",
        "policy_version": "2026.1",
        "extra": {"agent": "007"},
    }
    r = client.post("/api/v1/consents", headers=admin, json=payload)
    assert r.status_code == 201
    c = r.json()
    assert c["status"] == "granted" and c["purpose_code"] == "marketing"
    assert c["expires_at"] is not None and len(c["proof_hash"]) == 64

    assert client.get(f"/api/v1/consents/{c['id']}", headers=admin).json()["subject_name"] == "Nguyễn Văn A"
    r = client.patch(f"/api/v1/consents/{c['id']}", headers=admin, json={"subject_phone": "+84900000000", "reason": "fix"})
    assert r.status_code == 200 and r.json()["subject_phone"] == "+84900000000"

    history = client.get(f"/api/v1/consents/{c['id']}/history", headers=admin).json()
    assert [h["action"] for h in history] == ["created", "updated"]

    assert client.delete(f"/api/v1/consents/{c['id']}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/consents/{c['id']}", headers=admin).status_code == 404
    assert client.get(f"/api/v1/consents/{uuid.uuid4()}/history", headers=admin).status_code == 404


def test_consent_requires_purpose(client, admin):
    r = client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1"})
    assert r.status_code == 422
    r = client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "nope"})
    assert r.status_code == 404


def test_consent_validation(client, admin):
    base = {"subject_ref": "S1", "purpose_code": "marketing"}
    for extra in ({"status": "withdrawn"}, {"channel": "pigeon"}, {"subject_email": "bad"}, {"subject_ref": ""}):
        assert client.post("/api/v1/consents", headers=admin, json={**base, **extra}).status_code == 422, extra


def test_inactive_purpose_rejected(client, admin, purpose):
    client.patch(f"/api/v1/consents/purposes/{purpose['analytics']['id']}", headers=admin, json={"is_active": False})
    r = client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "analytics"})
    assert r.status_code == 422 and r.json()["code"] == "consent.purpose_inactive"


def test_one_live_record_per_subject_and_purpose(client, admin):
    base = {"subject_ref": "S1", "purpose_code": "marketing"}
    first = client.post("/api/v1/consents", headers=admin, json={**base, "status": "denied"}).json()
    assert first["expires_at"] is None
    second = client.post("/api/v1/consents", headers=admin, json=base).json()
    assert second["id"] == first["id"] and second["status"] == "granted"
    actions = [h["action"] for h in client.get(f"/api/v1/consents/{first['id']}/history", headers=admin).json()]
    assert actions == ["created", "renewed"]


def test_withdraw_and_status_changes(client, admin):
    c = client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "marketing"}).json()
    r = client.post(f"/api/v1/consents/{c['id']}/withdraw", headers=admin, json={"reason": "asked by phone", "channel": "call_center"})
    assert r.status_code == 200
    assert r.json()["status"] == "withdrawn" and r.json()["withdrawn_at"]
    r = client.post(f"/api/v1/consents/{c['id']}/withdraw", headers=admin, json={})
    assert r.status_code == 409
    r = client.patch(f"/api/v1/consents/{c['id']}", headers=admin, json={"status": "granted"})
    assert r.json()["status"] == "granted" and r.json()["withdrawn_at"] is None
    r = client.patch(f"/api/v1/consents/{c['id']}", headers=admin, json={"status": "withdrawn"})
    assert r.json()["withdrawn_at"]
    assert client.patch(f"/api/v1/consents/{c['id']}", headers=admin, json={"status": "maybe"}).status_code == 422
    actions = [h["action"] for h in client.get(f"/api/v1/consents/{c['id']}/history", headers=admin).json()]
    assert actions == ["created", "withdrawn", "renewed", "withdrawn"]


def test_list_filters_and_pagination(client, admin):
    for i in range(5):
        client.post("/api/v1/consents", headers=admin, json={
            "subject_ref": f"S{i}", "subject_name": f"Person {i}", "purpose_code": "marketing" if i % 2 else "analytics",
            "channel": "web" if i < 3 else "mobile_app",
        })
    url = "/api/v1/consents"
    assert client.get(url, headers=admin).json()["total"] == 5
    assert client.get(url, headers=admin, params={"channel": "mobile_app"}).json()["total"] == 2
    assert client.get(url, headers=admin, params={"purpose_code": "marketing"}).json()["total"] == 2
    assert client.get(url, headers=admin, params={"status": "granted"}).json()["total"] == 5
    assert client.get(url, headers=admin, params={"subject_ref": "S1"}).json()["total"] == 1
    assert client.get(url, headers=admin, params={"search": "person 3"}).json()["total"] == 1
    page = client.get(url, headers=admin, params={"skip": 2, "limit": 2}).json()
    assert page["total"] == 5 and len(page["items"]) == 2
    now = utcnow()
    params = {"date_from": (now - timedelta(hours=1)).isoformat(), "date_to": (now + timedelta(hours=1)).isoformat()}
    assert client.get(url, headers=admin, params=params).json()["total"] == 5
    pid = client.get("/api/v1/consents/purposes", headers=admin).json()[0]["id"]
    assert client.get(url, headers=admin, params={"purpose_id": pid}).status_code == 200


def test_stats_and_export(client, admin):
    client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "marketing", "subject_name": "=CMD()"})
    client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "analytics", "status": "denied"})
    stats = client.get("/api/v1/consents/stats", headers=admin).json()
    assert stats["total"] == 2 and stats["subjects"] == 1
    assert stats["by_status"] == {"granted": 1, "denied": 1}
    r = client.get("/api/v1/consents/export", headers=admin, params={"purpose_code": "marketing"})
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv")
    lines = r.text.strip().splitlines()
    assert len(lines) == 2
    assert "'=CMD()" in lines[1]  # formula injection neutralised


def test_viewer_is_read_only(client, admin, viewer):
    assert client.get("/api/v1/consents", headers=viewer).status_code == 200
    r = client.post("/api/v1/consents", headers=viewer, json={"subject_ref": "S1", "purpose_code": "marketing"})
    assert r.status_code == 403
    assert client.post("/api/v1/consents/purposes", headers=viewer, json=PURPOSE).status_code == 403


def test_expire_due_marks_expired(client, admin, db):
    c = client.post("/api/v1/consents", headers=admin, json={"subject_ref": "S1", "purpose_code": "marketing"}).json()
    obj = db.get(Consent, uuid.UUID(c["id"]))
    obj.expires_at = utcnow() - timedelta(days=1)
    db.commit()
    assert consent_logic.expire_due(db) == 1
    assert client.get(f"/api/v1/consents/{c['id']}", headers=admin).json()["status"] == "expired"
    assert consent_logic.expire_due(db) == 0


def test_seed_is_idempotent(db):
    assert consent_logic.seed_default_purposes(db) == 0
