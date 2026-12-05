from fastapi.testclient import TestClient

from app.core.cookies import CLIENT_HEADER, SURVIVOR_COOKIE
from app.main import app

client = TestClient(app)


def test_api_responses_are_no_store_and_hardened():
    r = client.get("/api/v1/health")
    assert r.headers["cache-control"] == "no-store"
    assert r.headers["referrer-policy"] == "no-referrer"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert "geolocation=()" in r.headers["permissions-policy"]
    assert "default-src 'none'" in r.headers["content-security-policy"]


def test_end_session_requires_client_header():
    r = client.delete("/api/v1/session")
    assert r.status_code == 403
    assert r.json()["detail"]["code"] == "forbidden"  # generic, no detail leaked


def test_end_session_expires_cookie_with_safe_flags():
    r = client.delete("/api/v1/session", headers={CLIENT_HEADER: "1"})
    assert r.status_code == 204
    cookie = r.headers["set-cookie"].lower()
    assert SURVIVOR_COOKIE in cookie
    assert "max-age=0" in cookie and "httponly" in cookie and "samesite=strict" in cookie


def test_end_session_is_idempotent():
    for _ in range(2):
        assert client.delete("/api/v1/session", headers={CLIENT_HEADER: "1"}).status_code == 204
