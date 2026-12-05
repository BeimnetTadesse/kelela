from fastapi.testclient import TestClient

from app.main import app


def test_health_ok():
    r = TestClient(app).get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["database"] == "ok"
