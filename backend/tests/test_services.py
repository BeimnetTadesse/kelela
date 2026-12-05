import logging
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app.db.models import Organisation, Region, Service, ServiceRegion
from app.main import app
from app.modules.services.service import search_services
from app.seeds.services import seed_services

client = TestClient(app)
TODAY = date.today()


def make_org(db, key="o1", status="active"):
    o = Organisation(key=key, name=f"Org {key}", org_type="ngo", status=status)
    if status == "active":
        o.verified_by, o.verified_at, o.verification_source = "V", TODAY, "phone check"
    db.add(o)
    db.flush()
    return o


def make_service(db, org, key="s1", **kw):
    base = dict(
        key=key, organisation_id=org.id, name=f"Service {key}", category="legal_aid", summary="s", offers="o", serves="w",
        covers_all_regions=True, languages=["en"], access_mode="walk_in", cost="free", safe_contact=[],
        how_to_reach="Walk in.", accepts_requests=True, status="active", verifier="V", verified_at=TODAY - timedelta(days=5),
        expires_at=TODAY + timedelta(days=60), source="phone check", checklist_completed=True, is_synthetic=False,
    )
    s = Service(**{**base, **kw})
    db.add(s)
    db.flush()
    return s


def keys(db, **kw):
    return [s.key for s, _ in search_services(db, **kw)]


# ---- visibility (FR-11, FR-20, FR-46) -------------------------------------------------

def test_only_fully_verified_unexpired_active_entries_are_visible(db):
    org = make_org(db)
    make_service(db, org, "ok")
    make_service(db, org, "expired", verified_at=TODAY - timedelta(days=100), expires_at=TODAY - timedelta(days=1))
    make_service(db, org, "paused", status="paused")
    make_service(db, org, "retired", status="retired")
    make_service(db, org, "draft", status="draft", verifier=None, verified_at=None, expires_at=None, source=None, checklist_completed=False)
    db.commit()
    assert keys(db) == ["ok"]


def test_service_of_unverified_or_suspended_organisation_is_hidden(db):
    make_service(db, make_org(db, "pend", "pending_verification"), "a")
    make_service(db, make_org(db, "susp", "suspended"), "b")
    make_service(db, make_org(db, "good", "active"), "c")
    db.commit()
    assert keys(db) == ["c"]


def test_expiry_boundary_last_day_visible_next_day_hidden(db):
    org = make_org(db)
    make_service(db, org, "last-day", expires_at=TODAY)
    make_service(db, org, "yesterday", verified_at=TODAY - timedelta(days=95), expires_at=TODAY - timedelta(days=1))
    db.commit()
    assert keys(db) == ["last-day"]
    assert keys(db, today=TODAY + timedelta(days=1)) == []


def test_every_visible_entry_has_verifier_source_date_and_expiry(db):
    seed_services(db)
    r = client.post("/api/v1/services/search", json={})
    assert r.status_code == 200 and r.json()["count"] >= 45
    for item in r.json()["items"]:
        v = item["verification"]
        assert v["verifier"] and v["source"] and v["verified_at"] and v["expires_at"] >= TODAY.isoformat()


def test_seed_hides_exactly_the_deliberately_hidden_entries(db):
    seed_services(db)
    names = " | ".join(i["name"] for i in client.post("/api/v1/services/search", json={}).json()["items"])
    for hidden in ("verification expired", "not yet verified", "(paused)", "organisation not verified"):
        assert hidden not in names


def test_hidden_service_detail_is_indistinguishable_from_unknown(db):
    org = make_org(db)
    hidden = make_service(db, org, "h", status="paused")
    db.commit()
    a = client.get(f"/api/v1/services/{hidden.id}")
    b = client.get(f"/api/v1/services/{uuid.uuid4()}")
    assert a.status_code == b.status_code == 404
    assert a.json() == b.json()


# ---- filters (FR-12) ------------------------------------------------------------------

def test_filters_category_language_region_and_nationwide_coverage(db):
    db.add_all([Region(slug="oromia", name_en="Oromia"), Region(slug="afar", name_en="Afar")])
    db.flush()
    org = make_org(db)
    local = make_service(db, org, "local", covers_all_regions=False, languages=["om"], category="counselling")
    make_service(db, org, "national", covers_all_regions=True, languages=["en", "am"], category="legal_aid")
    db.add(ServiceRegion(service_id=local.id, region_slug="oromia"))
    db.commit()

    assert keys(db, category="counselling") == ["local"]
    assert keys(db, language="am") == ["national"]
    assert set(keys(db, region="oromia")) == {"local", "national"}
    assert keys(db, region="afar") == ["national"]  # honest: only nationwide services match
    assert keys(db, region="oromia")[0] == "local"  # region-specific first


def test_text_search_matches_and_treats_wildcards_literally(db):
    org = make_org(db)
    make_service(db, org, "a", name="Legal advice centre", summary="Free advice")
    make_service(db, org, "b", name="Clinic", summary="Care", offers="100% free")
    db.commit()
    assert keys(db, q="legal") == ["a"]
    assert keys(db, q="ADVICE") == ["a"]
    assert keys(db, q="%") == ["b"]  # '%' is a literal character, not "match everything"
    assert keys(db, q="_") == []


def test_search_is_post_with_validated_body_and_no_query_string_needed():
    assert client.post("/api/v1/services/search", json={"category": "nope"}).status_code == 422
    assert client.post("/api/v1/services/search", json={"q": "x" * 101}).status_code == 422
    assert client.post("/api/v1/services/search", json={"surprise": 1}).status_code == 422


# ---- safety rules in the database -----------------------------------------------------

def test_shelter_never_has_an_address_in_db_or_api(db):
    org = make_org(db)
    with pytest.raises(IntegrityError):
        make_service(db, org, "sh", category="shelter", locality="Some street")
    db.rollback()
    seed_services(db)
    shelter = next(i for i in client.post("/api/v1/services/search", json={"category": "shelter"}).json()["items"])
    detail = client.get(f"/api/v1/services/{shelter['id']}").json()
    assert detail["locality"] is None
    assert not any("address" in k for k in detail)


def test_child_protection_cannot_accept_requests(db):
    org = make_org(db)
    with pytest.raises(IntegrityError):
        make_service(db, org, "cp", category="child_protection", accepts_requests=True)
    db.rollback()


@pytest.mark.parametrize(
    "kw",
    [
        dict(status="active", checklist_completed=False),  # active without completed checklist
        dict(status="active", verifier=None, verified_at=None, expires_at=None, source=None),  # active but unverified
        dict(verifier="  "),  # blank verifier
        dict(source=None),  # verifier without source
        dict(expires_at=TODAY - timedelta(days=400)),  # expires before it was verified
        dict(how_to_reach="   "),  # FR-32: direct contact required
        dict(languages=[]),
        dict(languages=["xx"]),
        dict(category="not-a-category"),
        dict(is_synthetic=True, name="Looks real"),
        dict(is_synthetic=True, name="FICTIONAL x", how_to_reach="Call 0911000000"),
    ],
)
def test_database_rejects_invalid_services(db, kw):
    org = make_org(db)
    with pytest.raises(IntegrityError):
        make_service(db, org, "bad", **kw)
    db.rollback()


def test_organisation_cannot_be_active_without_verification_record(db):
    db.add(Organisation(key="x", name="X", org_type="ngo", status="active"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


# ---- API contract and privacy ---------------------------------------------------------

def test_detail_includes_direct_contact_and_verification(db):
    seed_services(db)
    item = client.post("/api/v1/services/search", json={"category": "osc"}).json()["items"][0]
    d = client.get(f"/api/v1/services/{item['id']}").json()
    assert d["how_to_reach"] and d["verification"]["verifier"]
    assert d["synthetic"] is True and "FICTIONAL" in d["name"]


def test_regions_endpoint(db):
    seed_services(db)
    r = client.get("/api/v1/regions").json()
    assert {"slug": "oromia", "name": "Oromia"} in r


def test_uvicorn_access_log_with_client_ips_is_disabled():
    assert logging.getLogger("uvicorn.access").disabled is True


def test_api_responses_remain_no_store(db):
    seed_services(db)
    assert client.post("/api/v1/services/search", json={}).headers["cache-control"] == "no-store"
