from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.security_headers import SecurityHeadersMiddleware
from app.core.website import mount_website


def client(tmp_path):
    web = tmp_path / "web"
    (web / "assets").mkdir(parents=True)
    (web / "index.html").write_text("<p>website</p>")
    (web / "assets" / "app.js").write_text("//js")
    (tmp_path / "secret.txt").write_text("private")
    app = FastAPI()
    app.add_middleware(SecurityHeadersMiddleware, website=True)

    @app.get("/api/v1/ping")
    def ping() -> dict:
        return {"ok": True}

    mount_website(app, str(web))
    return TestClient(app)


def test_pages_are_served_without_blocking_microphone_or_location(tmp_path):
    c = client(tmp_path)
    for path in ("/", "/provider/login", "/platform/login"):
        r = c.get(path)
        assert r.status_code == 200 and "website" in r.text
        assert "permissions-policy" not in r.headers
        assert "content-security-policy" not in r.headers
        assert r.headers["x-frame-options"] == "DENY"
    assert "immutable" in c.get("/assets/app.js").headers["cache-control"]


def test_api_keeps_its_strict_headers_and_never_returns_the_page(tmp_path):
    c = client(tmp_path)
    r = c.get("/api/v1/ping")
    assert r.json() == {"ok": True}
    assert r.headers["content-security-policy"].startswith("default-src 'none'")
    assert "geolocation=()" in r.headers["permissions-policy"]
    assert r.headers["cache-control"] == "no-store"
    assert c.get("/api/v1/missing").status_code == 404


def test_missing_files_and_paths_outside_the_folder(tmp_path):
    c = client(tmp_path)
    assert c.get("/downloads/none.apk").status_code == 404
    assert c.get("/assets/none.js").status_code == 404
    assert "private" not in c.get("/%2e%2e/secret.txt").text
    assert "private" not in c.get("/..%2fsecret.txt").text
