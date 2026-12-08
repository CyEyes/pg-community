"""Integration API (X-API-Key) used by web, mobile, call-centre and CRM channels."""


def test_localised_purposes(client, api_key):
    vi = client.get("/api/v1/integration/purposes", headers={**api_key, "Accept-Language": "vi"}).json()
    zh = client.get("/api/v1/integration/purposes", headers=api_key, params={"lang": "zh"}).json()
    names_vi = {p["code"]: p["name"] for p in vi}
    names_zh = {p["code"]: p["name"] for p in zh}
    assert names_vi["marketing"] == "Tiếp thị và quảng cáo"
    assert names_zh["marketing"] == "营销与广告"


def test_record_batch_uses_key_channel(client, api_key, admin):
    r = client.post("/api/v1/integration/consents", headers=api_key, json={
        "subject_ref": "APP-42",
        "subject_email": "user@example.com",
        "choices": {"marketing": True, "analytics": False},
        "policy_version": "v3",
    })
    assert r.status_code == 201
    items = {c["purpose_code"]: c for c in r.json()}
    assert items["marketing"]["status"] == "granted" and items["analytics"]["status"] == "denied"
    assert items["marketing"]["channel"] == "mobile_app"
    assert items["marketing"]["source_system"] == "mobile app"
    assert items["marketing"]["created_by"] == "api_key:mobile app"

    state = client.get("/api/v1/integration/consents/APP-42", headers=api_key).json()
    assert state["consents"]["marketing"]["granted"] is True
    assert state["consents"]["analytics"]["granted"] is False
    # visible to the DPO as well
    assert client.get("/api/v1/consents", headers=admin, params={"subject_ref": "APP-42"}).json()["total"] == 2


def test_explicit_channel_overrides_key(client, api_key):
    r = client.post("/api/v1/integration/consents", headers=api_key, json={
        "subject_ref": "X", "choices": {"marketing": True}, "channel": "in_person"})
    assert r.json()[0]["channel"] == "in_person"


def test_record_validation(client, api_key):
    url = "/api/v1/integration/consents"
    assert client.post(url, headers=api_key, json={"subject_ref": "X", "choices": {}}).status_code == 422
    assert client.post(url, headers=api_key, json={"subject_ref": "X", "choices": {"nope": True}}).status_code == 404
    assert client.post(url, headers=api_key, json={"subject_ref": "X", "choices": {"marketing": True}, "channel": "fax"}).status_code == 422


def test_withdraw_some_or_all(client, api_key):
    client.post("/api/v1/integration/consents", headers=api_key, json={
        "subject_ref": "W1", "choices": {"marketing": True, "analytics": True, "third_party_sharing": True}})
    r = client.post("/api/v1/integration/consents/withdraw", headers=api_key, json={"subject_ref": "W1", "purpose_codes": ["Marketing"]})
    assert r.status_code == 200 and len(r.json()) == 1
    r = client.post("/api/v1/integration/consents/withdraw", headers=api_key, json={"subject_ref": "W1", "reason": "app setting"})
    assert len(r.json()) == 2
    state = client.get("/api/v1/integration/consents/W1", headers=api_key).json()["consents"]
    assert {v["status"] for v in state.values()} == {"withdrawn"}
    # nothing left to withdraw
    assert client.post("/api/v1/integration/consents/withdraw", headers=api_key, json={"subject_ref": "W1"}).json() == []


def test_unknown_subject_state_is_empty(client, api_key):
    assert client.get("/api/v1/integration/consents/none", headers=api_key).json() == {"subject_ref": "none", "consents": {}}


def test_dsar_from_channel(client, api_key, admin):
    r = client.post("/api/v1/integration/dsar/requests", headers=api_key, json={
        "request_type": "DELETE_DATA", "subject_name": "Trần B", "subject_phone": "0900000000", "description": "via app"})
    assert r.status_code == 201
    ticket = r.json()
    assert ticket["intake_channel"] == "mobile_app" and ticket["created_by"] == "api_key:mobile app"
    r = client.get(f"/api/v1/integration/dsar/requests/{ticket['ticket_no']}", headers=api_key)
    assert r.status_code == 200 and r.json()["status"] == "PENDING"
    assert client.get("/api/v1/integration/dsar/requests/DSAR-0-0", headers=api_key).status_code == 404


def test_dsar_channel_kept_when_given(client, api_key, admin):
    form_id = client.get("/api/v1/dsar/forms", headers=admin).json()[0]["id"]
    r = client.post("/api/v1/integration/dsar/requests", headers=api_key, json={
        "request_type": "ACCESS_DATA", "subject_name": "C", "intake_channel": "call_center", "form_id": form_id})
    assert r.json()["intake_channel"] == "call_center" and r.json()["form_id"] == form_id
