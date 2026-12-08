"""Cookie consent: domains, categories, cookies, banner designer, SDK endpoints, records."""
import uuid


def _domain(client, admin, **overrides):
    body = {"domain": "Shop.Example.com", "display_name": "Shop", "allowed_origins": ["https://shop.example.com"]}
    body.update(overrides)
    r = client.post("/api/v1/cookies/domains", headers=admin, json=body)
    assert r.status_code == 201, r.text
    return r.json()


def _consent(client, key, origin="https://shop.example.com", path="consent", **body):
    payload = {"visitor_id": "v-1", "choices": {"necessary": True, "analytics": True}, "action": "custom", "locale": "vi"}
    payload.update(body)
    headers = {"Origin": origin} if origin else {}
    return client.post(f"/api/v1/cookies/public/{key}/{path}", json=payload, headers=headers)


# ------------------------------------------------------------------ admin
def test_domain_crud_seeds_defaults(client, admin):
    d = _domain(client, admin)
    assert d["domain"] == "shop.example.com"
    cats = client.get(f"/api/v1/cookies/domains/{d['id']}/categories", headers=admin).json()
    assert [c["code"] for c in cats] == ["necessary", "functional", "analytics", "advertising"]
    banner = client.get(f"/api/v1/cookies/domains/{d['id']}/banner", headers=admin).json()
    assert banner["title_i18n"]["vi"] and banner["title_i18n"]["zh"]

    assert len(client.get("/api/v1/cookies/domains", headers=admin).json()) == 1
    assert len(client.get("/api/v1/cookies/domains", headers=admin, params={"status": "paused"}).json()) == 0
    r = client.patch(f"/api/v1/cookies/domains/{d['id']}", headers=admin, json={"display_name": "Shop VN", "domain": "SHOP.vn"})
    assert r.json()["display_name"] == "Shop VN" and r.json()["domain"] == "shop.vn"
    assert client.post(f"/api/v1/cookies/domains/{d['id']}/seed-defaults", headers=admin).status_code == 200
    old = d["domain_key"]
    assert client.post(f"/api/v1/cookies/domains/{d['id']}/rotate-key", headers=admin).json()["domain_key"] != old
    assert client.delete(f"/api/v1/cookies/domains/{d['id']}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/cookies/domains/{d['id']}", headers=admin).status_code == 404


def test_domain_validation_and_duplicates(client, admin):
    _domain(client, admin)
    assert client.post("/api/v1/cookies/domains", headers=admin, json={"domain": "shop.example.com"}).status_code == 409
    for bad in ({"domain": "ab"}, {"domain": "x.com", "policy_url": "ftp://x"}, {"domain": "x.com", "share_scope": "all"},
                {"domain": "x.com", "controller_id": str(uuid.uuid4())}):
        assert client.post("/api/v1/cookies/domains", headers=admin, json=bad).status_code == 422, bad
    other = _domain(client, admin, domain="other.com")
    r = client.patch(f"/api/v1/cookies/domains/{other['id']}", headers=admin, json={"domain": "shop.example.com"})
    assert r.status_code == 409
    assert client.patch(f"/api/v1/cookies/domains/{other['id']}", headers=admin, json={"status": "gone"}).status_code == 422


def test_not_found_paths(client, admin):
    rid = uuid.uuid4()
    for method, url in [
        ("get", f"/api/v1/cookies/domains/{rid}"),
        ("patch", f"/api/v1/cookies/domains/{rid}"),
        ("delete", f"/api/v1/cookies/domains/{rid}"),
        ("post", f"/api/v1/cookies/domains/{rid}/seed-defaults"),
        ("post", f"/api/v1/cookies/domains/{rid}/rotate-key"),
        ("patch", f"/api/v1/cookies/categories/{rid}"),
        ("delete", f"/api/v1/cookies/categories/{rid}"),
        ("patch", f"/api/v1/cookies/cookies/{rid}"),
        ("delete", f"/api/v1/cookies/cookies/{rid}"),
        ("get", f"/api/v1/cookies/domains/{rid}/analytics"),
        ("get", f"/api/v1/cookies/domains/{rid}/embed-snippet"),
    ]:
        kwargs = {"json": {}} if method == "patch" else {}
        assert getattr(client, method)(url, headers=admin, **kwargs).status_code == 404, url
    assert client.post(f"/api/v1/cookies/domains/{rid}/categories", headers=admin, json={"code": "xx"}).status_code == 404
    assert client.post(f"/api/v1/cookies/categories/{rid}/cookies", headers=admin, json={"name": "x"}).status_code == 404
    assert client.put(f"/api/v1/cookies/domains/{rid}/banner", headers=admin, json={}).status_code == 404


def test_categories_and_cookie_definitions(client, admin):
    d = _domain(client, admin)
    url = f"/api/v1/cookies/domains/{d['id']}/categories"
    r = client.post(url, headers=admin, json={"code": "social", "label_i18n": {"en": "Social"}, "gcm_signal": "ad_user_data"})
    assert r.status_code == 201
    cat = r.json()
    assert client.post(url, headers=admin, json={"code": "social"}).status_code == 409
    assert client.post(url, headers=admin, json={"code": "zz", "gcm_signal": "bad"}).status_code == 422
    assert client.patch(f"/api/v1/cookies/categories/{cat['id']}", headers=admin, json={"sort_order": 9}).json()["sort_order"] == 9

    ck_url = f"/api/v1/cookies/categories/{cat['id']}/cookies"
    ck = client.post(ck_url, headers=admin, json={"name": "_fbp", "provider": "Meta", "duration": "90d", "is_third_party": True,
                                                    "script_pattern": "connect.facebook.net"}).json()
    assert len(client.get(ck_url, headers=admin).json()) == 1
    assert client.patch(f"/api/v1/cookies/cookies/{ck['id']}", headers=admin, json={"duration": "1y"}).json()["duration"] == "1y"
    assert client.delete(f"/api/v1/cookies/cookies/{ck['id']}", headers=admin).status_code == 204

    necessary = [c for c in client.get(url, headers=admin).json() if c["code"] == "necessary"][0]
    r = client.delete(f"/api/v1/cookies/categories/{necessary['id']}", headers=admin)
    assert r.status_code == 400 and r.json()["code"] == "cookie.required_category"
    assert client.delete(f"/api/v1/cookies/categories/{cat['id']}", headers=admin).status_code == 204


def test_banner_designer_versions(client, admin):
    d = _domain(client, admin)
    url = f"/api/v1/cookies/domains/{d['id']}/banner"
    r = client.put(url, headers=admin, json={"layout": "bar", "position": "top", "theme": "dark", "primary_color": "#ff0000",
                                              "title_i18n": {"en": "Cookies!"}})
    assert r.status_code == 200
    assert r.json()["version"] == 2 and r.json()["layout"] == "bar" and r.json()["published_at"]
    for bad in ({"layout": "fullscreen"}, {"position": "left"}, {"primary_color": "red;}</style>"}, {"theme": "neon"}):
        assert client.put(url, headers=admin, json=bad).status_code == 422, bad


def test_banner_created_when_missing(client, admin, db):
    from app.models.cookie import CookieBannerConfig

    d = _domain(client, admin)
    db.query(CookieBannerConfig).delete()
    db.commit()
    assert client.get(f"/api/v1/cookies/domains/{d['id']}/banner", headers=admin).json() is None
    r = client.put(f"/api/v1/cookies/domains/{d['id']}/banner", headers=admin, json={"theme": "dark"})
    assert r.status_code == 200 and r.json()["version"] == 1 and r.json()["btn_accept_i18n"]["en"] == "Accept all"


def test_embed_snippet(client, admin):
    d = _domain(client, admin)
    s = client.get(f"/api/v1/cookies/domains/{d['id']}/embed-snippet", headers=admin).json()
    assert 'src="https://privacy.example.com/sdk/privaguard-cookie.js"' in s["web_snippet"]
    assert d["domain_key"] in s["web_snippet"] and "amp-consent" in s["amp_snippet"]


def test_viewer_cannot_modify_cookies(client, admin, viewer):
    d = _domain(client, admin)
    assert client.get(f"/api/v1/cookies/domains/{d['id']}", headers=viewer).status_code == 200
    assert client.patch(f"/api/v1/cookies/domains/{d['id']}", headers=viewer, json={"display_name": "x"}).status_code == 403
    assert client.get("/api/v1/cookies/domains").status_code == 401


# ------------------------------------------------------------------ public SDK
def test_public_config_and_consent_flow(client, admin):
    d = _domain(client, admin)
    key = d["domain_key"]
    cfg = client.get(f"/api/v1/cookies/public/{key}/config", params={"visitor_id": "v-1"}, headers={"Origin": "https://anything"})
    assert cfg.status_code == 200 and cfg.headers["access-control-allow-origin"] == "*"
    body = cfg.json()
    assert body["banner"]["title_i18n"]["vi"] and len(body["categories"]) == 4 and body["region_applied"] is None

    r = _consent(client, key)
    assert r.status_code == 200
    rec = r.json()
    assert rec["action"] == "custom" and len(rec["proof_hash"]) == 64 and rec["expires_at"]

    state = client.get(f"/api/v1/cookies/public/{key}/state", params={"visitor_id": "v-1"}).json()
    assert state["found"] is True and state["choices"]["analytics"] is True and state["stale"] is False
    assert client.get(f"/api/v1/cookies/public/{key}/state", params={"visitor_id": "nobody"}).json()["found"] is False

    amp = client.get(f"/api/v1/cookies/public/{key}/amp-consent", params={"visitor_id": "v-1"}).json()
    assert amp["promptIfUnknown"] is False and amp["consentString"] == rec["proof_hash"]
    assert client.get(f"/api/v1/cookies/public/{key}/amp-consent").json()["promptIfUnknown"] is True

    w = _consent(client, key, path="withdraw")
    assert w.json()["action"] == "withdraw"
    assert client.get(f"/api/v1/cookies/public/{key}/amp-consent", params={"visitor_id": "v-1"}).json()["promptIfUnknown"] is True

    m = _consent(client, key, origin=None, path="consent/mobile", visitor_id="dev-9", action="accept_all", app_version="2.1")
    assert m.status_code == 200
    # banner change makes the stored consent stale
    client.put(f"/api/v1/cookies/domains/{d['id']}/banner", headers=admin, json={"theme": "dark"})
    assert client.get(f"/api/v1/cookies/public/{key}/state", params={"visitor_id": "v-1"}).json()["stale"] is True


def test_public_origin_gpc_and_errors(client, admin):
    d = _domain(client, admin)
    key = d["domain_key"]
    r = _consent(client, key, origin="https://evil.example.org")
    assert r.status_code == 403 and r.json()["code"] == "cookie.origin_not_allowed"
    assert _consent(client, key, origin="https://evil.example.org", path="withdraw").status_code == 403
    # subdomain suffix match
    assert _consent(client, key, origin="https://m.shop.example.com").status_code == 200
    gpc = client.post(f"/api/v1/cookies/public/{key}/consent", json={"visitor_id": "g", "choices": {"analytics": True},
                                                                       "action": "accept_all"}, headers={"Sec-GPC": "1"})
    assert gpc.json()["action"] == "reject_all"
    assert _consent(client, key, action="hack").status_code == 422
    assert client.get(f"/api/v1/cookies/public/{uuid.uuid4()}/config").status_code == 404
    client.patch(f"/api/v1/cookies/domains/{d['id']}", headers=admin, json={"status": "paused"})
    assert client.get(f"/api/v1/cookies/public/{key}/config").status_code == 410


def test_wildcard_and_open_origins(client, admin):
    star = _domain(client, admin, domain="star.com", allowed_origins=["*"])
    assert _consent(client, star["domain_key"], origin="https://whatever.net").status_code == 200
    open_ = _domain(client, admin, domain="open.com", allowed_origins=[])
    assert _consent(client, open_["domain_key"], origin="https://whatever.net").status_code == 200


def test_records_analytics_export_and_archive(client, admin):
    d = _domain(client, admin)
    key = d["domain_key"]
    _consent(client, key, visitor_id="a", action="accept_all", country_code="VN")
    _consent(client, key, visitor_id="b", action="reject_all")
    _consent(client, key, origin=None, path="consent/mobile", visitor_id="c", platform="ios")

    url = f"/api/v1/cookies/domains/{d['id']}/records"
    assert client.get(url, headers=admin).json()["total"] == 3
    assert client.get(url, headers=admin, params={"action": "accept_all"}).json()["total"] == 1
    assert client.get(url, headers=admin, params={"visitor_id": "b"}).json()["total"] == 1
    assert client.get(url, headers=admin, params={"platform": "ios"}).json()["total"] == 1
    assert client.get(url, headers=admin, params={"country": "vn"}).json()["total"] == 1

    a = client.get(f"/api/v1/cookies/domains/{d['id']}/analytics", headers=admin).json()
    assert a["total_records"] == 3 and a["accept_all"] == 1 and a["reject_all"] == 1
    assert a["accept_rate"] == round(1 / 3, 4) and a["by_variant"] == {"default": 3}

    csv = client.get(f"{url}/export", headers=admin)
    assert csv.status_code == 200 and len(csv.text.strip().splitlines()) == 4
    nd = client.get(f"{url}/export", headers=admin, params={"format": "json", "date_from": "2000-01-01", "date_to": "2999-01-01"})
    assert len(nd.text.strip().splitlines()) == 3
    assert client.get(f"{url}/export", headers=admin, params={"date_from": "bad"}).status_code == 400
    assert client.get(f"{url}/export", headers=admin, params={"date_to": "bad"}).status_code == 400

    # a domain holding consent proof is archived, not deleted
    assert client.delete(f"/api/v1/cookies/domains/{d['id']}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/cookies/domains/{d['id']}", headers=admin).json()["status"] == "archived"
    assert client.get(f"/api/v1/cookies/public/{key}/config").status_code == 410
