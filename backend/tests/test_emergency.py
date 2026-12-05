import json
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app.db.models import EmergencyFacility, EmergencyNumber, Region
from app.main import app
from app.modules.emergency.service import build_payload
from app.seeds.emergency import seed_emergency

TODAY = date(2026, 12, 4)


def without_ids(obj):
    """Random UUIDs can contain digit runs like '991' by chance; leak checks must ignore them."""
    if isinstance(obj, dict):
        return {k: without_ids(v) for k, v in obj.items() if k != "id"}
    if isinstance(obj, list):
        return [without_ids(v) for v in obj]
    return obj


def number(**kw):
    base = dict(key="k", grp="danger_now", label="Test line", number="1234", source="unit test", is_synthetic=False)
    return EmergencyNumber(**{**base, **kw})


def verified(**kw):
    return dict(verifier="Test Verifier", verified_at=TODAY - timedelta(days=10), expires_at=TODAY + timedelta(days=80), **kw)


# ---- display rules (FR-31) -------------------------------------------------

def test_unverified_real_number_is_not_in_payload(db):
    db.add(number(key="a", number="5551"))
    db.commit()
    payload = build_payload(db, today=TODAY, include_synthetic=False)
    assert payload["numbers"] == []
    assert "5551" not in json.dumps(payload)  # excluded entirely, not just flagged


def test_verified_unexpired_number_is_shown_with_verifier_and_date(db):
    db.add(number(key="a", number="5551", **verified()))
    db.commit()
    (n,) = build_payload(db, today=TODAY, include_synthetic=False)["numbers"]
    assert n["number"] == "5551" and n["verifier"] == "Test Verifier" and n["verified_at"]


def test_expiry_boundary(db):
    db.add(number(key="last-day", number="1", verifier="V", verified_at=TODAY - timedelta(days=90), expires_at=TODAY, source="s"))
    db.add(number(key="expired", number="2", verifier="V", verified_at=TODAY - timedelta(days=91), expires_at=TODAY - timedelta(days=1), source="s"))
    db.commit()
    keys = [n["number"] for n in build_payload(db, today=TODAY, include_synthetic=False)["numbers"]]
    assert keys == ["1"]  # expiring today is still valid; yesterday is hidden


def test_synthetic_hidden_when_disabled_and_labelled_when_shown(db):
    db.add(number(key="d", label="FICTIONAL demo line", number="DEMO ONLY - NOT A NUMBER", is_synthetic=True))
    db.commit()
    assert build_payload(db, today=TODAY, include_synthetic=False)["numbers"] == []
    p = build_payload(db, today=TODAY, include_synthetic=True)
    assert p["includes_synthetic"] is True
    assert p["numbers"][0]["synthetic"] is True and "FICTIONAL" in p["numbers"][0]["label"]


def test_production_never_exports_synthetic(db, monkeypatch):
    from app.core.config import settings

    db.add(number(key="d", label="FICTIONAL demo line", number="DEMO ONLY", is_synthetic=True))
    db.commit()
    monkeypatch.setattr(settings, "environment", "production")
    assert build_payload(db, today=TODAY)["numbers"] == []


def test_public_numbers_are_shown_as_unchecked_listings_with_a_source_and_expiry(db):
    seed_emergency(db)
    p = build_payload(db)  # default: no fictional entries
    by_number = {n["number"]: n for n in p["numbers"]}
    assert set(by_number) == {"991", "907", "7711", "+251 116 672 290"}
    for n in by_number.values():
        assert n["synthetic"] is False
        assert n["source"].startswith("Public listing")  # the page says "not yet checked by KELELA"
        assert n["verified_at"] and n["expires_at"]
    assert not any(n["synthetic"] for n in p["numbers"]) and not any(f["synthetic"] for f in p["facilities"])


def test_listing_lapses_after_expiry_and_hides_again(db):
    seed_emergency(db)
    later = date.today() + timedelta(days=200)
    p = build_payload(db, today=later, include_synthetic=False)
    assert p["numbers"] == [] and p["facilities"] == []


def test_addis_places_come_from_openstreetmap_with_positions(db):
    seed_emergency(db)
    fs = build_payload(db)["facilities"]
    assert len(fs) > 50 and {f["region"] for f in fs} == {"addis-ababa"}
    assert {f["kind"] for f in fs} == {"health_facility", "police_unit"}
    for f in fs:
        assert f["lat"] is not None and f["lon"] is not None
        assert 8.7 < f["lat"] < 9.2 and 38.5 < f["lon"] < 39.1  # inside Addis Ababa
        assert f["source"].startswith("OpenStreetMap contributors (ODbL)")
        assert f["name"].strip()
    assert any("Tirunesh Dibaba" in f["name"] for f in fs)


def test_facilities_filtered_the_same_way(db):
    db.add(Region(slug="oromia", name_en="Oromia"))
    db.flush()
    db.add(EmergencyFacility(key="f1", region_slug="oromia", kind="health_facility", name="Real unverified clinic", source="s"))
    db.add(EmergencyFacility(key="f2", region_slug="oromia", kind="osc", name="Verified OSC", source="s", **verified()))
    db.commit()
    names = [f["name"] for f in build_payload(db, today=TODAY, include_synthetic=False)["facilities"]]
    assert names == ["Verified OSC"]


# ---- database constraints: the DB itself refuses bad data ------------------

@pytest.mark.parametrize(
    "kw",
    [
        dict(verifier="V"),  # verifier without dates
        dict(verified_at=TODAY, expires_at=TODAY + timedelta(days=1)),  # dates without verifier
        dict(verifier="   ", verified_at=TODAY, expires_at=TODAY + timedelta(days=1)),  # blank verifier
        dict(verifier="V", verified_at=TODAY, expires_at=TODAY - timedelta(days=1)),  # expires before verified
        dict(is_synthetic=True, label="FICTIONAL x", number="DEMO 123"),  # digits in a fictional number
        dict(is_synthetic=True, label="Looks real", number="DEMO ONLY"),  # fictional but unlabelled
        dict(grp="not_a_group"),
    ],
)
def test_database_rejects_invalid_rows(db, kw):
    db.add(number(key="bad", **kw))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


# ---- API parity -------------------------------------------------------------

def test_api_returns_same_payload_and_is_cacheable(db):
    seed_emergency(db)
    r = TestClient(app).get("/api/v1/emergency")
    assert r.status_code == 200
    assert r.headers["cache-control"] == "public, max-age=60"
    expected = build_payload(db)
    assert r.json() == json.loads(json.dumps(expected))


def test_other_api_responses_stay_no_store():
    r = TestClient(app).get("/api/v1/health")
    assert r.headers["cache-control"] == "no-store"


# ---- optional map position (Get help now: nearby map) -----------------------

def test_fictional_places_never_get_a_map_position(db):
    seed_emergency(db)
    demo = build_payload(db, today=TODAY, include_synthetic=True)["facilities"]
    fictional = [f for f in demo if f["synthetic"]]
    assert fictional and all(f["lat"] is None and f["lon"] is None for f in fictional)  # never on a real map
    numbers = build_payload(db, today=TODAY, include_synthetic=True)["numbers"]
    assert all("lat" not in n and "lon" not in n for n in numbers)


def test_a_place_without_a_known_position_exports_null_never_a_guess(db):
    db.add(Region(slug="oromia", name_en="Oromia"))
    db.flush()
    db.add(EmergencyFacility(key="f", region_slug="oromia", kind="osc", name="Verified OSC", source="s", **verified()))
    db.commit()
    (f,) = build_payload(db, today=TODAY, include_synthetic=False)["facilities"]
    assert f["lat"] is None and f["lon"] is None


def test_position_is_rounded_in_the_export(db):
    db.add(Region(slug="oromia", name_en="Oromia"))
    db.flush()
    db.add(EmergencyFacility(key="f", region_slug="oromia", kind="osc", name="Verified OSC", source="s", lat=8.123456789, lon=39.987654321, **verified()))
    db.commit()
    (f,) = build_payload(db, today=TODAY, include_synthetic=False)["facilities"]
    assert (f["lat"], f["lon"]) == (8.1235, 39.9877)


@pytest.mark.parametrize("pos", [dict(lat=8.5), dict(lon=39.0), dict(lat=91.0, lon=39.0), dict(lat=8.0, lon=181.0)])
def test_database_rejects_half_or_out_of_range_positions(db, pos):
    db.add(Region(slug="oromia", name_en="Oromia"))
    db.flush()
    db.add(EmergencyFacility(key="bad", region_slug="oromia", kind="osc", name="Verified OSC", source="s", **verified(), **pos))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_partner_places_csv_loads_real_rows_and_rejects_incomplete_ones(tmp_path, db):
    from app.seeds.emergency import load_partner_places

    good = tmp_path / "ok.csv"
    good.write_text(
        "kind,name,region,lat,lon,details,source,checked_by,checked_on\n"
        "counselling,Test Partner Centre,addis-ababa,,,Walk-in,Partner list,Test Partner,2026-12-01\n"
    )
    assert load_partner_places(db, good) == 1
    bad = tmp_path / "bad.csv"
    bad.write_text("kind,name,region,lat,lon,details,source,checked_by,checked_on\nshelter,X,addis-ababa,,,,src,,\n")
    with pytest.raises(ValueError):
        load_partner_places(db, bad)
    assert load_partner_places(db, tmp_path / "missing.csv") == 0
