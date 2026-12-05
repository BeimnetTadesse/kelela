"""M1: the larger synthetic directory and the owner demo accounts."""
import re
import pytest
from sqlalchemy import select

from app.db.models import Organisation, PlatformUser, Region, Service, StaffUser
from app.modules.services.service import search_services
from app.seeds import platform as seed_platform_mod
from app.seeds import staff as seed_staff_mod
from app.seeds.services import seed_services


@pytest.fixture()
def seeded(db):
    seed_services(db)
    return db


def test_enough_records_across_every_category(seeded):
    cats = {}
    for (c,) in seeded.execute(select(Service.category)):
        cats[c] = cats.get(c, 0) + 1
    assert sum(cats.values()) >= 50
    assert len(seeded.scalars(select(Organisation)).all()) >= 25
    for c in ("legal_aid", "osc", "health_facility", "counselling", "shelter", "police_unit",
              "child_protection", "disability_support", "anti_trafficking", "online_abuse"):
        assert cats.get(c, 0) >= 1, c
    assert cats["legal_aid"] >= 10 and cats["counselling"] >= 8


def test_every_record_is_labelled_fictional_with_no_digits_or_real_numbers(seeded):
    for s in seeded.scalars(select(Service)):
        assert "FICTIONAL" in s.name.upper()
        assert not re.search(r"\d", s.how_to_reach)
    for o in seeded.scalars(select(Organisation)):
        assert "FICTIONAL" in o.name.upper() and o.is_synthetic


def test_every_region_has_a_visible_service(seeded):
    for (slug,) in seeded.execute(select(Region.slug)):
        assert search_services(seeded, region=slug), slug


def test_hidden_states_are_all_present_and_not_searchable(seeded):
    names = {s.name for s, _org in search_services(seeded)}
    for hidden in ("expired", "not yet verified", "paused", "suspended", "organisation not verified"):
        assert not [n for n in names if hidden in n], hidden
    all_names = [s.name for s in seeded.scalars(select(Service))]
    for hidden in ("expired", "not yet verified", "paused", "suspended", "organisation not verified"):
        assert any(hidden in n for n in all_names), hidden
    assert seeded.scalar(select(Organisation).where(Organisation.status == "suspended")) is not None
    assert seeded.scalar(select(Organisation).where(Organisation.status == "pending_verification")) is not None


def test_seeding_twice_changes_nothing(seeded):
    before = len(seeded.scalars(select(Service)).all())
    seed_services(seeded)
    assert len(seeded.scalars(select(Service)).all()) == before


def test_owner_accounts_are_separate_realms_and_credentials_stay_in_the_file(seeded, tmp_path, monkeypatch):
    cred = tmp_path / "creds.txt"
    monkeypatch.setattr(seed_staff_mod, "CRED_FILE", cred)
    monkeypatch.setattr(seed_platform_mod, "CRED_FILE", cred)
    email = "owner.demo@example.test"
    assert seed_staff_mod.seed_owner_staff(seeded, email) is True
    assert seed_platform_mod.seed_owner_platform(seeded, email) is True
    assert seed_staff_mod.seed_owner_staff(seeded, email) is False  # idempotent
    staff = seeded.scalar(select(StaffUser).where(StaffUser.email == email))
    admin = seeded.scalar(select(PlatformUser).where(PlatformUser.email == email))
    assert staff and admin and staff.id != admin.id
    assert staff.password_hash != admin.password_hash and staff.totp_secret_enc != admin.totp_secret_enc
    assert staff.organisation_id == seeded.scalar(select(Organisation.id).where(Organisation.key == "org-legal"))
    assert admin.can_verify and admin.reviewer_roles == ["gbv_practitioner"]  # one role: review gate still needs others
    text = cred.read_text()
    assert email in text and text.count("password:") == 2 and text.count("totp_secret") == 2
    assert oct(cred.stat().st_mode & 0o777) == "0o600"
    assert not staff.totp_enrolled and not admin.totp_enrolled  # first sign-in enrols the authenticator
