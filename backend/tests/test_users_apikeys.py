"""User administration, roles, API keys and the audit trail."""
import uuid


def test_admin_creates_lists_updates_deletes_user(client, admin):
    r = client.post("/api/v1/users", headers=admin, json={"email": "New@Example.com", "password": "UserPassw0rd1", "role": "viewer"})
    assert r.status_code == 201
    user = r.json()
    assert user["email"] == "new@example.com" and user["must_change_password"] is True
    assert len(client.get("/api/v1/users", headers=admin).json()) == 2

    r = client.patch(f"/api/v1/users/{user['id']}", headers=admin, json={"role": "dpo", "password": "AnotherPassw0rd"})
    assert r.status_code == 200 and r.json()["role"] == "dpo"
    assert client.patch(f"/api/v1/users/{user['id']}", headers=admin, json={"password": "weak"}).status_code == 422

    assert client.delete(f"/api/v1/users/{user['id']}", headers=admin).status_code == 204
    assert client.delete(f"/api/v1/users/{user['id']}", headers=admin).status_code == 404


def test_create_user_validation(client, admin):
    payload = {"email": "admin@example.com", "password": "UserPassw0rd1"}
    assert client.post("/api/v1/users", headers=admin, json=payload).status_code == 409
    payload = {"email": "a@example.com", "password": "short"}
    assert client.post("/api/v1/users", headers=admin, json=payload).status_code == 422
    payload = {"email": "a@example.com", "password": "UserPassw0rd1", "role": "root"}
    assert client.post("/api/v1/users", headers=admin, json=payload).status_code == 422


def test_admin_cannot_disable_or_delete_self(client, admin):
    me = client.get("/api/v1/auth/me", headers=admin).json()
    assert client.patch(f"/api/v1/users/{me['id']}", headers=admin, json={"is_active": False}).status_code == 400
    assert client.patch(f"/api/v1/users/{me['id']}", headers=admin, json={"role": "dpo"}).status_code == 400
    assert client.delete(f"/api/v1/users/{me['id']}", headers=admin).status_code == 400


def test_non_admin_cannot_manage_users(client, dpo, viewer):
    payload = {"email": "z@example.com", "password": "UserPassw0rd1"}
    assert client.post("/api/v1/users", headers=dpo, json=payload).status_code == 403
    assert client.post("/api/v1/users", headers=viewer, json=payload).status_code == 403
    assert client.get("/api/v1/users", headers=viewer).status_code == 200
    assert client.get("/api/v1/audit-logs", headers=dpo).status_code == 403


def test_api_key_lifecycle(client, admin):
    r = client.post("/api/v1/api-keys", headers=admin, json={"name": "call centre", "channel": "call_center", "scopes": ["consent:read"]})
    assert r.status_code == 201
    created = r.json()
    assert created["api_key"].startswith("pgc_") and created["prefix"] == created["api_key"][:12]
    listed = client.get("/api/v1/api-keys", headers=admin).json()
    assert "api_key" not in listed[0]
    key = {"X-API-Key": created["api_key"]}
    assert client.get("/api/v1/integration/purposes", headers=key).status_code == 200
    # missing scope
    r = client.post("/api/v1/integration/consents", headers=key, json={"subject_ref": "a", "choices": {"marketing": True}})
    assert r.status_code == 403 and r.json()["code"] == "apikey.missing_scope"
    # revoke
    assert client.post(f"/api/v1/api-keys/{created['id']}/revoke", headers=admin).json()["is_active"] is False
    assert client.get("/api/v1/integration/purposes", headers=key).status_code == 401
    assert client.post(f"/api/v1/api-keys/{uuid.uuid4()}/revoke", headers=admin).status_code == 404


def test_api_key_validation_and_roles(client, admin, viewer):
    assert client.post("/api/v1/api-keys", headers=admin, json={"name": "x1", "scopes": ["root"]}).status_code == 422
    assert client.post("/api/v1/api-keys", headers=admin, json={"name": "x1", "channel": "fax"}).status_code == 422
    assert client.post("/api/v1/api-keys", headers=viewer, json={"name": "x1"}).status_code == 403
    assert client.get("/api/v1/integration/purposes").status_code == 401
    assert client.get("/api/v1/integration/purposes", headers={"X-API-Key": "pgc_wrong"}).status_code == 401


def test_audit_log_records_actions(client, admin):
    client.post("/api/v1/users", headers=admin, json={"email": "q@example.com", "password": "UserPassw0rd1"})
    logs = client.get("/api/v1/audit-logs", headers=admin, params={"resource_type": "user"}).json()
    actions = {entry["action"] for entry in logs}
    assert {"auth.login", "user.created"} <= actions
    uid = [entry for entry in logs if entry["action"] == "user.created"][0]["resource_id"]
    assert len(client.get("/api/v1/audit-logs", headers=admin, params={"resource_id": uid}).json()) == 1
