"""Health, edition, dashboard, OpenAPI, SDK delivery, CORS and security headers."""


def test_health(client):
    assert client.get("/health").json()["edition"] == "community"


def test_edition_lists_upgrade_contact(client):
    body = client.get("/api/v1/edition").json()
    assert body["upgrade"]["email"] == "xinchao@cyeyes.io"
    assert "consent_management" in body["features"] and "ropa" in body["enterprise_features"]
    assert body["locales"] == ["vi", "en", "ko", "zh"]


def test_dashboard_summary(client, admin, api_key):
    client.post("/api/v1/integration/consents", headers=api_key, json={"subject_ref": "a", "choices": {"marketing": True}})
    s = client.get("/api/v1/dashboard/summary", headers=admin).json()
    assert s["consents"]["total"] == 1 and s["dsar"]["total"] == 0 and s["cookies"]["domains"] == 0
    assert client.get("/api/v1/dashboard/summary").status_code == 401


def test_openapi_documents_all_groups(client):
    spec = client.get("/openapi.json").json()
    tags = {t for p in spec["paths"].values() for op in p.values() for t in op.get("tags", [])}
    assert {"Auth", "Consent management", "DSAR management", "Cookie management", "Integration (X-API-Key)"} <= tags
    assert "APIKeyHeader" in spec["components"]["securitySchemes"]
    assert client.get("/docs").status_code == 200


def test_sdk_files_served(client):
    assert "PrivaGuard" in client.get("/sdk/privaguard-dsar.js").text
    assert client.get("/sdk/privaguard-cookie.js").status_code == 200


def test_public_preflight_and_private_cors(client):
    r = client.options("/api/v1/dsar/public/forms/default/submit", headers={"Origin": "https://x.com", "Access-Control-Request-Method": "POST"})
    assert r.status_code == 204 and r.headers["access-control-allow-origin"] == "*"
    r = client.options("/api/v1/consents", headers={"Origin": "https://evil.com", "Access-Control-Request-Method": "GET"})
    assert r.headers.get("access-control-allow-origin") != "*"


def test_security_headers(client):
    r = client.get("/health")
    assert r.headers["x-content-type-options"] == "nosniff" and r.headers["x-frame-options"] == "DENY"
    assert "x-frame-options" not in client.get("/dsar/default").headers
