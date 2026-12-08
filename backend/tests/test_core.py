"""Unit tests for config, i18n, security helpers and cookie logic."""
import pytest

from app.core import i18n
from app.core.config import Settings, get_settings
from app.core.content_disposition import content_disposition
from app.core.csv_safe import csv_cell
from app.core.security import (
    canonical_proof,
    create_token,
    decode_token,
    generate_api_key,
    hash_password,
    password_is_strong,
    verify_password,
)
from app.services.cookie_logic import detect_gpc, hash_subject, origin_allowed, truncate_ip


def test_locale_negotiation():
    assert i18n.normalize_locale("vi-VN,vi;q=0.9,en;q=0.8") == "vi"
    assert i18n.normalize_locale("fr-FR,ko;q=0.5") == "ko"
    assert i18n.normalize_locale("zh_CN") == "zh"
    assert i18n.normalize_locale("de") == "en"
    assert i18n.normalize_locale(None) == "en"


def test_translate_every_message_in_every_language():
    for code, table in i18n.MESSAGES.items():
        assert set(table) == set(i18n.SUPPORTED), code
    assert i18n.translate("common.not_found", "vi", resource="purpose") == "Không tìm thấy mục đích."
    assert i18n.translate("auth.locked", "zh", minutes=5) == "失败次数过多，请在 5 分钟后重试。"
    assert i18n.translate("unknown.code", "vi") == "unknown.code"
    assert i18n.translate("auth.locked", "vi") .startswith("Đăng nhập")  # missing param keeps the template


def test_pick():
    assert i18n.pick({"en": "A", "vi": "B"}, "ko") == "B"
    assert i18n.pick({"en": "A"}, "ko") == "A"
    assert i18n.pick({"ja": "X"}, "ko") == "X"
    assert i18n.pick({}, "vi") == ""


def test_password_hashing_and_strength():
    h = hash_password("CorrectHorse9")
    assert verify_password("CorrectHorse9", h) and not verify_password("x", h)
    assert verify_password("x", "not-a-hash") is False
    assert password_is_strong("abcdefghi1")
    assert not password_is_strong("abcdefghij") and not password_is_strong("1234567890") and not password_is_strong("a1")


def test_tokens():
    tok = create_token("abc", "access", {"role": "dpo"})
    assert decode_token(tok, "access")["role"] == "dpo"
    assert decode_token(tok, "refresh") is None
    assert decode_token("garbage", "access") is None


def test_api_key_generation():
    raw, prefix, digest = generate_api_key()
    assert raw.startswith("pgc_") and raw.startswith(prefix) and len(digest) == 64


def test_proof_is_canonical():
    assert canonical_proof({"a": 1, "b": 2}) == canonical_proof({"b": 2, "a": 1})


def test_settings_secret_handling(monkeypatch):
    get_settings.cache_clear()
    monkeypatch.setenv("SECRET_KEY", "changeme")
    monkeypatch.setenv("APP_ENV", "production")
    with pytest.raises(RuntimeError):
        get_settings()
    get_settings.cache_clear()
    monkeypatch.setenv("APP_ENV", "development")
    s = get_settings()
    assert len(s.SECRET_KEY) >= 32 and s.SECRET_KEY != "changeme"
    get_settings.cache_clear()
    assert Settings(BACKEND_CORS_ORIGINS="http://a, http://b").BACKEND_CORS_ORIGINS == ["http://a", "http://b"]
    assert Settings(APP_ENV="production").is_production
    monkeypatch.setenv("BACKEND_CORS_ORIGINS", "http://x:5560,http://y:5560")
    assert Settings().BACKEND_CORS_ORIGINS == ["http://x:5560", "http://y:5560"]


def test_csv_and_content_disposition():
    assert csv_cell("=1+1") == "'=1+1"
    assert csv_cell("+84 912 345 678") == "+84 912 345 678"
    assert csv_cell("-cmd") == "'-cmd"
    assert csv_cell(5) == 5
    assert content_disposition("a.csv") == 'attachment; filename="a.csv"'
    assert "filename*=UTF-8''" in content_disposition("Đồng ý.csv")


def test_cookie_helpers():
    assert truncate_ip("203.0.113.77") == "203.0.113.0"
    assert truncate_ip("2001:db8:abcd:12::1") == "2001:db8:abcd::"
    assert truncate_ip("1.2.3.4, 5.6.7.8") == "1.2.3.0"
    assert truncate_ip(None) is None and truncate_ip("weird") == "weird"
    assert detect_gpc({"sec-gpc": "1"}) and not detect_gpc({})
    assert len(hash_subject("v")) == 64

    class D:
        allowed_origins = ["https://a.com", "", "b.org"]

    assert origin_allowed(D, None)
    assert origin_allowed(D, "https://a.com/")
    assert origin_allowed(D, "https://x.b.org")
    assert not origin_allowed(D, "https://c.net")
    assert origin_allowed(D, "nonsense") is False


def test_cli_reset_password(client, capsys):
    from app import cli

    assert cli.main(["reset-password", "admin@example.com"]) == 0
    temp = capsys.readouterr().out.strip().rsplit(" ", 1)[-1]
    r = client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": temp})
    assert r.status_code == 200 and r.json()["user"]["must_change_password"] is True
    assert cli.main(["reset-password", "ghost@example.com"]) == 1
    assert cli.main([]) == 2
