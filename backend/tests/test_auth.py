"""Authentication: login, lockout, tokens, profile and password change."""
from app.core.config import settings
from app.core.security import create_token

from tests.conftest import ADMIN, login


def test_login_success_returns_tokens_and_user(client):
    r = client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": ADMIN[1]})
    assert r.status_code == 200
    body = r.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["role"] == "admin"
    assert body["expires_in"] == settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60


def test_login_is_case_insensitive_on_email(client):
    assert login(client, ADMIN[0].upper(), ADMIN[1])


def test_login_wrong_password_localised(client):
    r = client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": "nope"}, headers={"Accept-Language": "vi-VN,vi;q=0.9"})
    assert r.status_code == 401
    assert r.json()["code"] == "auth.invalid_credentials"
    assert r.json()["detail"] == "Email hoặc mật khẩu không đúng."


def test_login_unknown_email(client):
    r = client.post("/api/v1/auth/login", json={"email": "ghost@example.com", "password": "x"})
    assert r.status_code == 401


def test_login_lockout_after_max_attempts(client):
    for _ in range(settings.LOGIN_MAX_ATTEMPTS):
        client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": "bad"})
    r = client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": ADMIN[1]})
    assert r.status_code == 429
    assert r.json()["code"] == "auth.locked"


def test_disabled_user_cannot_login(client, admin):
    r = client.post("/api/v1/users", headers=admin, json={"email": "x@example.com", "password": "UserPassw0rd1", "role": "dpo"})
    uid = r.json()["id"]
    client.patch(f"/api/v1/users/{uid}", headers=admin, json={"is_active": False})
    r = client.post("/api/v1/auth/login", json={"email": "x@example.com", "password": "UserPassw0rd1"})
    assert r.status_code == 403


def test_me_requires_token(client):
    r = client.get("/api/v1/auth/me")
    assert r.status_code == 401
    assert r.json()["code"] == "auth.not_authenticated"


def test_me_rejects_garbage_and_refresh_tokens(client, admin):
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer abc"}).status_code == 401
    r = client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": ADMIN[1]})
    refresh = r.json()["refresh_token"]
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {refresh}"}).status_code == 401


def test_token_for_missing_user_rejected(client):
    tok = create_token("00000000-0000-0000-0000-000000000000", "access")
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok}"}).status_code == 401
    tok = create_token("not-a-uuid", "access")
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok}"}).status_code == 401


def test_me_and_profile_update(client, admin):
    assert client.get("/api/v1/auth/me", headers=admin).json()["email"] == ADMIN[0]
    r = client.patch("/api/v1/auth/me", headers=admin, json={"full_name": "DPO Lead", "preferred_locale": "ko"})
    assert r.status_code == 200
    assert r.json()["preferred_locale"] == "ko"
    assert client.patch("/api/v1/auth/me", headers=admin, json={"preferred_locale": "fr"}).status_code == 422


def test_refresh_flow(client):
    r = client.post("/api/v1/auth/login", json={"email": ADMIN[0], "password": ADMIN[1]})
    r2 = client.post("/api/v1/auth/refresh", json={"refresh_token": r.json()["refresh_token"]})
    assert r2.status_code == 200
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": r.json()["access_token"]}).status_code == 401
    bad = create_token("00000000-0000-0000-0000-000000000000", "refresh")
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": bad}).status_code == 401


def test_logout(client, admin):
    assert client.post("/api/v1/auth/logout", headers=admin).status_code == 204


def test_change_password(client, admin):
    url = "/api/v1/auth/change-password"
    assert client.post(url, headers=admin, json={"current_password": "x", "new_password": "NewPassw0rd99"}).status_code == 400
    r = client.post(url, headers=admin, json={"current_password": ADMIN[1], "new_password": "short1"})
    assert r.status_code == 422 and r.json()["code"] == "auth.weak_password"
    assert client.post(url, headers=admin, json={"current_password": ADMIN[1], "new_password": "NewPassw0rd99"}).status_code == 204
    assert login(client, ADMIN[0], "NewPassw0rd99")


def test_bootstrap_admin_with_internal_domain_can_login(client, db):
    from app.core.security import hash_password
    from app.models.user import User

    db.add(User(email="ops@corp.local", hashed_password=hash_password("LocalPassw0rd1"), role="admin"))
    db.commit()
    assert login(client, " OPS@corp.local ", "LocalPassw0rd1")
