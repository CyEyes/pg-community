"""Shared fixtures: an in-memory SQLite database rebuilt for every test."""
import os

os.environ.update(
    {
        "APP_ENV": "test",
        "DATABASE_URL": "sqlite://",
        "SECRET_KEY": "test-secret-key-for-unit-tests-only-0123456789",
        "ADMIN_EMAIL": "admin@example.com",
        "ADMIN_PASSWORD": "Adm1nPassw0rd!",
        "PUBLIC_BASE_URL": "https://privacy.example.com",
    }
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db.session import Base, SessionLocal, engine  # noqa: E402
from app.main import app as fastapi_app  # noqa: E402

ADMIN = ("admin@example.com", "Adm1nPassw0rd!")
ALL_SCOPES = ["consent:read", "consent:write", "dsar:submit", "dsar:read"]


@pytest.fixture()
def client():
    import app.models as _models  # noqa: F401

    Base.metadata.drop_all(bind=engine)
    with TestClient(fastapi_app) as c:  # lifespan creates tables, admin and seed data
        yield c
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db(client):
    s = SessionLocal()
    yield s
    s.close()


def login(client, email, password):
    r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def admin(client):
    return login(client, *ADMIN)


def make_user(client, admin, email, role, password="UserPassw0rd1"):
    r = client.post("/api/v1/users", headers=admin, json={"email": email, "password": password, "role": role})
    assert r.status_code == 201, r.text
    return login(client, email, password)


@pytest.fixture()
def dpo(client, admin):
    return make_user(client, admin, "dpo@example.com", "dpo")


@pytest.fixture()
def viewer(client, admin):
    return make_user(client, admin, "viewer@example.com", "viewer")


@pytest.fixture()
def api_key(client, admin):
    r = client.post("/api/v1/api-keys", headers=admin, json={"name": "mobile app", "channel": "mobile_app", "scopes": ALL_SCOPES})
    assert r.status_code == 201
    return {"X-API-Key": r.json()["api_key"]}


@pytest.fixture()
def purpose(client, admin):
    r = client.get("/api/v1/consents/purposes", headers=admin)
    return {p["code"]: p for p in r.json()}
