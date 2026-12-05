"""M3: platform organisation/service management and provider staff accounts."""
import time
import uuid

import pyotp
import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import ProgrammingError

from app.db.models import AuditEvent, Organisation, ReferralRequest, Service, StaffUser
from app.modules.referrals import crypto
from tests.test_platform import _rl, admin_client, env  # noqa: F401  (fixtures)
from tests.test_referrals import H, consent, new_client, refer
from tests.test_staff import PW

P = "/api/v1/platform"
SERVICE = dict(name="FICTIONAL Test Counselling Gondar", category="counselling", summary="A fictional test entry.",
               offers="Sample text: counselling.", serves="Sample text: anyone.", regions=["amhara"], covers_all_regions=False,
               languages=["am", "en"], access_mode="appointment", cost="Sample entry: free.", hours="Sample text: weekdays.",
               safe_contact=["phone_call"], how_to_reach="Ask at the sample reception.", locality="Gondar", accepts_requests=True)


def org_by(env, key):
    return env.scalar(select(Organisation).where(Organisation.key == key))


def actions(env):
    env.expire_all()
    return [a for (a,) in env.execute(select(AuditEvent.action))]


def visible_names():
    return {i["name"] for i in new_client().post("/api/v1/services/search", json={}).json()["items"]}


# ---- organisations ---------------------------------------------------------------------
def test_create_edit_verify_suspend_reactivate_organisation(env):
    a, _ = admin_client(env)
    r = a.post(f"{P}/organisations", json={"name": "FICTIONAL Test Women's Centre", "org_type": "ngo"}, headers=H)
    assert r.status_code == 201 and r.json()["status"] == "pending_verification"
    oid = r.json()["id"]
    assert [o for o in a.get(f"{P}/organisations").json() if o["id"] == oid][0]["service_count"] == 0
    e = a.patch(f"{P}/organisations/{oid}", json={"name": "FICTIONAL Test Women's Centre Renamed", "org_type": "hospital"}, headers=H)
    assert e.json()["changed"] == ["name", "org_type"]
    assert a.post(f"{P}/organisations/{oid}/reactivate", headers=H).status_code == 409  # not suspended
    assert a.post(f"{P}/organisations/{oid}/verify", json={"source": "Fictional independent check"}, headers=H).status_code == 200
    assert a.post(f"{P}/organisations/{oid}/suspend", headers=H).json()["status"] == "suspended"
    assert a.post(f"{P}/organisations/{oid}/reactivate", headers=H).json()["status"] == "active"
    env.expire_all()
    o = env.get(Organisation, uuid.UUID(oid))
    assert o.status == "active" and o.org_type == "hospital" and o.verified_by and o.is_synthetic
    acts = actions(env)
    for x in ("create_organisation", "verify_organisation", "suspend_organisation", "reactivate_organisation"):
        assert x in acts
    assert "edit_organisation" in acts


def test_organisation_validation_and_never_verified_cannot_be_reactivated(env):
    a, _ = admin_client(env)
    assert a.post(f"{P}/organisations", json={"name": "Real Sounding Women's Centre", "org_type": "ngo"}, headers=H).status_code == 422
    assert a.post(f"{P}/organisations", json={"name": "FICTION", "org_type": "ngo"}, headers=H).status_code == 422  # too short
    assert a.post(f"{P}/organisations", json={"name": "FICTIONAL Test Centre", "org_type": "bank"}, headers=H).status_code == 422
    pend = org_by(env, "org-pending")
    env.execute(text("update organisation set status='suspended' where key='org-pending'")); env.commit()
    r = a.post(f"{P}/organisations/{pend.id}/reactivate", headers=H)
    assert r.status_code == 409 and r.json()["detail"]["code"] == "never_verified"


def test_duplicate_names_get_unique_keys(env):
    a, _ = admin_client(env)
    ids = [a.post(f"{P}/organisations", json={"name": "FICTIONAL Twin Centre", "org_type": "ngo"}, headers=H).json()["key"] for _ in range(2)]
    assert ids[0] != ids[1]


# ---- services --------------------------------------------------------------------------
def test_new_service_is_hidden_until_verified_then_visible(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-counselling")
    r = a.post(f"{P}/services", json={**SERVICE, "organisation_id": str(org.id)}, headers=H)
    assert r.status_code == 201, r.text
    sid = r.json()["id"]
    assert r.json()["status"] == "draft" and r.json()["hidden_reason"] == "status is draft"
    assert SERVICE["name"] not in visible_names()
    assert a.post(f"{P}/services/{sid}/verify", json={"source": "Fictional independent check", "valid_days": 30}, headers=H).status_code == 200
    assert SERVICE["name"] in visible_names()
    got = a.get(f"{P}/services/{sid}").json()
    assert got["regions"] == ["amhara"] and got["languages"] == ["am", "en"] and got["hidden_reason"] is None
    assert [s for s in a.get(f"{P}/services").json() if s["id"] == sid]


@pytest.mark.parametrize("patch,code", [
    (dict(name="No label here at all"), "fictional_label"),
    (dict(category="child_protection", accepts_requests=True), "child_no_requests"),
    (dict(category="shelter", locality="Gondar"), "shelter_no_locality"),
    (dict(regions=[], covers_all_regions=False), "region_required"),
    (dict(regions=["atlantis"]), "unknown_region"),
])
def test_service_rules_are_enforced(env, patch, code):
    a, _ = admin_client(env)
    org = org_by(env, "org-counselling")
    r = a.post(f"{P}/services", json={**SERVICE, **patch, "organisation_id": str(org.id)}, headers=H)
    assert r.status_code == 422 and r.json()["detail"]["code"] == code, r.text


def test_service_input_validation(env):
    a, _ = admin_client(env)
    org = str(org_by(env, "org-counselling").id)
    for bad in (dict(how_to_reach="Phone 0911 223 344"), dict(languages=["fr"]), dict(safe_contact=["email"]),
                dict(access_mode="drop_in"), dict(category="spa")):
        assert a.post(f"{P}/services", json={**SERVICE, **bad, "organisation_id": org}, headers=H).status_code == 422
    assert a.post(f"{P}/services", json={**SERVICE, "organisation_id": str(uuid.uuid4())}, headers=H).status_code == 404


def test_editing_a_live_service_non_material_keeps_it_visible_material_hides_it(env):
    a, _ = admin_client(env)
    s = env.scalar(select(Service).where(Service.key == "svc-legal-adama"))
    assert s.name in visible_names()
    r = a.patch(f"{P}/services/{s.id}", json={"summary": "A new fictional summary.", "hours": "Sample text: new hours."}, headers=H).json()
    assert r["changed"] == ["summary", "hours"] and r["needs_reverification"] is False and s.name in visible_names()
    r = a.patch(f"{P}/services/{s.id}", json={"how_to_reach": "Ask at the new sample desk."}, headers=H).json()
    assert r["needs_reverification"] is True and r["status"] == "draft" and s.name not in visible_names()
    assert a.post(f"{P}/services/{s.id}/verify", json={"source": "Fictional re-check by phone"}, headers=H).status_code == 200
    assert s.name in visible_names()
    r = a.patch(f"{P}/services/{s.id}", json={"regions": ["oromia", "sidama"], "languages": ["om"]}, headers=H).json()
    assert r["regions"] == ["oromia", "sidama"] and r["languages"] == ["om"]
    acts = actions(env)
    assert "edit_service" in acts and "service_needs_reverification" in acts


def test_noop_edit_changes_nothing(env):
    a, _ = admin_client(env)
    s = env.scalar(select(Service).where(Service.key == "svc-legal-adama"))
    r = a.patch(f"{P}/services/{s.id}", json={"name": s.name, "regions": ["oromia"]}, headers=H).json()
    assert r["changed"] == [] and r["status"] == "active" and "edit_service" not in actions(env)


def test_pause_and_reactivate_service_and_rules(env):
    a, _ = admin_client(env)
    s = env.scalar(select(Service).where(Service.key == "svc-legal-adama"))
    assert a.post(f"{P}/services/{s.id}/reactivate", headers=H).status_code == 409  # not paused
    a.post(f"{P}/services/{s.id}/pause", headers=H)
    assert s.name not in visible_names()
    r = a.post(f"{P}/services/{s.id}/reactivate", headers=H).json()
    assert r["status"] == "active" and r["hidden_reason"] is None and s.name in visible_names()
    # a paused service whose verification has since expired comes back as "expired", never visible
    exp = env.scalar(select(Service).where(Service.key == "svc-hidden-expired"))
    env.execute(text("update service set status='paused' where key='svc-hidden-expired'")); env.commit()
    r = a.post(f"{P}/services/{exp.id}/reactivate", headers=H).json()
    assert r["hidden_reason"] == "verification expired" and exp.name not in visible_names()
    # never verified: refuse
    draft = env.scalar(select(Service).where(Service.key == "svc-hidden-unverified"))
    env.execute(text("update service set status='paused' where key='svc-hidden-unverified'")); env.commit()
    assert a.post(f"{P}/services/{draft.id}/reactivate", headers=H).status_code == 409


def test_retire_service(env):
    a, _ = admin_client(env)
    s = env.scalar(select(Service).where(Service.key == "svc-legal-adama"))
    assert a.post(f"{P}/services/{s.id}/retire", headers=H).json()["status"] == "retired" and s.name not in visible_names()
    assert a.post(f"{P}/services/{s.id}/reactivate", headers=H).status_code == 409


def test_suspending_organisation_hides_and_reactivating_restores_its_services(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    n = "FICTIONAL Women's Legal Aid Adama Office"
    assert n in visible_names()
    a.post(f"{P}/organisations/{org.id}/suspend", headers=H)
    assert n not in visible_names() and "FICTIONAL Demo Free Legal Advice" not in visible_names()
    a.post(f"{P}/organisations/{org.id}/reactivate", headers=H)
    assert n in visible_names()


# ---- permissions -----------------------------------------------------------------------
def test_management_needs_verifier_permission_and_a_platform_session(env):
    reviewer, _ = admin_client(env, short="rev", can_verify=False, roles=["gbv_practitioner"])
    org = str(org_by(env, "org-legal").id)
    s = env.scalar(select(Service).where(Service.key == "svc-legal-adama"))
    calls = [("post", f"{P}/organisations", {"name": "FICTIONAL Nope Centre", "org_type": "ngo"}),
             ("patch", f"{P}/organisations/{org}", {"name": "FICTIONAL Nope Renamed"}),
             ("post", f"{P}/organisations/{org}/reactivate", {}),
             ("post", f"{P}/services", {**SERVICE, "organisation_id": org}),
             ("patch", f"{P}/services/{s.id}", {"summary": "Nope nope"}),
             ("post", f"{P}/services/{s.id}/reactivate", {}), ("post", f"{P}/services/{s.id}/retire", {}),
             ("post", f"{P}/organisations/{org}/staff", {"email": "x@example.test", "display_name": "FICTIONAL X"}),
             ("post", f"{P}/staff/{uuid.uuid4()}/deactivate", {}), ("post", f"{P}/staff/{uuid.uuid4()}/reset-credentials", {})]
    for verb, url, body in calls:
        assert getattr(reviewer, verb)(url, json=body, headers=H).status_code == 403, url
        assert getattr(new_client(), verb)(url, json=body, headers=H).status_code == 401, url
        assert getattr(reviewer, verb)(url, json=body).status_code == 403  # no CSRF header
    assert reviewer.get(f"{P}/services/{s.id}").status_code == 200  # reading is fine
    assert env.get(Organisation, uuid.UUID(org)).name != "FICTIONAL Nope Renamed"


def test_a_provider_session_cannot_use_management_endpoints(env):
    from tests.test_staff import full_login
    staff, _, _ = full_login(env, "org-legal")
    org = str(org_by(env, "org-legal").id)
    assert staff.post(f"{P}/organisations", json={"name": "FICTIONAL Nope Centre", "org_type": "ngo"}, headers=H).status_code == 401
    assert staff.post(f"{P}/organisations/{org}/staff", json={"email": "x@example.test", "display_name": "FICTIONAL X"}, headers=H).status_code == 401


# ---- staff accounts --------------------------------------------------------------------
def enrol_and_login(env, email, pw, offset=0):
    c = new_client()
    assert c.post("/api/v1/staff/login", json={"email": email, "password": pw}, headers=H).status_code == 200
    secret = c.get("/api/v1/staff/mfa").json()["secret"]
    code = pyotp.TOTP(secret).at(time.time() + offset * 30)
    assert c.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 200
    return c


def test_create_staff_account_end_to_end_with_mandatory_enrolment(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal-amhara")
    r = a.post(f"{P}/organisations/{org.id}/staff", json={"email": "New.Person@Example.test", "display_name": "FICTIONAL New Person"}, headers=H)
    assert r.status_code == 201 and r.headers["cache-control"] == "no-store"
    pw = r.json()["temporary_password"]
    assert r.json()["email"] == "new.person@example.test" and len(pw) >= 12
    row = env.scalar(select(StaffUser).where(StaffUser.email == "new.person@example.test"))
    assert row.organisation_id == org.id and row.active and not row.totp_enrolled and row.is_synthetic
    assert pw not in str(row.password_hash) and row.password_hash.startswith("$argon2")
    c = new_client()
    c.post("/api/v1/staff/login", json={"email": "new.person@example.test", "password": pw}, headers=H)
    assert c.get("/api/v1/staff/me").status_code == 401  # password alone grants nothing
    c = enrol_and_login(env, "new.person@example.test", pw)
    me = c.get("/api/v1/staff/me").json()
    assert "Abay" in me["organisation"]
    assert c.get("/api/v1/staff/organisation").json()["name"] == org.name
    assert pw not in "".join(actions(env))  # the password is never written to the audit trail
    assert "create_staff" in actions(env)


def test_duplicate_or_bad_email_is_refused(env):
    a, _ = admin_client(env)
    org = str(org_by(env, "org-legal").id)
    body = {"email": "dup@example.test", "display_name": "FICTIONAL Dup Person"}
    assert a.post(f"{P}/organisations/{org}/staff", json=body, headers=H).status_code == 201
    r = a.post(f"{P}/organisations/{org}/staff", json=body, headers=H)
    assert r.status_code == 409 and r.json()["detail"]["code"] == "email_in_use"
    assert a.post(f"{P}/organisations/{org}/staff", json={**body, "email": "not-an-email"}, headers=H).status_code == 422
    assert a.post(f"{P}/organisations/{uuid.uuid4()}/staff", json=body, headers=H).status_code == 404


def test_deactivate_signs_out_immediately_and_activate_restores(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    r = a.post(f"{P}/organisations/{org.id}/staff", json={"email": "gone@example.test", "display_name": "FICTIONAL Gone Person"}, headers=H).json()
    c = enrol_and_login(env, "gone@example.test", r["temporary_password"])
    assert c.get("/api/v1/staff/me").status_code == 200
    assert a.post(f"{P}/staff/{r['id']}/deactivate", headers=H).json() == {"id": r["id"], "active": False}
    assert c.get("/api/v1/staff/me").status_code == 401  # session removed at once
    assert new_client().post("/api/v1/staff/login", json={"email": "gone@example.test", "password": r["temporary_password"]}, headers=H).status_code == 401
    a.post(f"{P}/staff/{r['id']}/activate", headers=H)
    c2 = new_client()
    assert c2.post("/api/v1/staff/login", json={"email": "gone@example.test", "password": r["temporary_password"]}, headers=H).status_code == 200


def test_reset_credentials_invalidates_old_password_and_sessions(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    r = a.post(f"{P}/organisations/{org.id}/staff", json={"email": "reset@example.test", "display_name": "FICTIONAL Reset Person"}, headers=H).json()
    c = enrol_and_login(env, "reset@example.test", r["temporary_password"])
    n = a.post(f"{P}/staff/{r['id']}/reset-credentials", headers=H)
    assert n.status_code == 200 and n.json()["temporary_password"] != r["temporary_password"]
    assert c.get("/api/v1/staff/me").status_code == 401
    assert new_client().post("/api/v1/staff/login", json={"email": "reset@example.test", "password": r["temporary_password"]}, headers=H).status_code == 401
    enrol_and_login(env, "reset@example.test", n.json()["temporary_password"], offset=1)


def test_unlock_after_lockout(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    r = a.post(f"{P}/organisations/{org.id}/staff", json={"email": "lock@example.test", "display_name": "FICTIONAL Lock Person"}, headers=H).json()
    for _ in range(6):
        new_client().post("/api/v1/staff/login", json={"email": "lock@example.test", "password": "wrong-password-x"}, headers=H)
    from app.modules.knowledge import ratelimit
    ratelimit.reset()
    assert new_client().post("/api/v1/staff/login", json={"email": "lock@example.test", "password": r["temporary_password"]}, headers=H).status_code == 401
    listed = [s for s in a.get(f"{P}/staff").json() if s["id"] == r["id"]][0]
    assert listed["locked"] is True
    a.post(f"{P}/staff/{r['id']}/unlock", headers=H)
    assert new_client().post("/api/v1/staff/login", json={"email": "lock@example.test", "password": r["temporary_password"]}, headers=H).status_code == 200


def test_staff_list_shows_no_secrets_and_unknown_ids_are_404(env):
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    a.post(f"{P}/organisations/{org.id}/staff", json={"email": "list@example.test", "display_name": "FICTIONAL List Person"}, headers=H)
    r = a.get(f"{P}/staff")
    assert r.status_code == 200 and r.json()
    item = [s for s in r.json() if s["email"] == "list@example.test"][0]
    assert set(item) == {"id", "organisation_id", "email", "display_name", "active", "totp_enrolled", "locked"}
    assert "argon2" not in r.text and "totp_secret" not in r.text and "password" not in r.text
    for path in ("deactivate", "activate", "unlock", "reset-credentials"):
        assert a.post(f"{P}/staff/{uuid.uuid4()}/{path}", headers=H).status_code == 404


# ---- privacy boundary stays intact ------------------------------------------------------
def test_platform_role_still_cannot_read_staff_or_referral_tables(env):
    from sqlalchemy import create_engine
    from sqlalchemy.engine import make_url
    from app.core.config import settings
    url = make_url(settings.database_url).set(username="kelal_platform", password=None)
    eng = create_engine(url)
    with eng.connect() as conn:
        for t in ("staff_user", "staff_session", "referral_request", "referral_event", "consent", "survivor_session"):
            with pytest.raises(ProgrammingError):
                conn.execute(text(f"select count(*) from {t}"))
            conn.rollback()
        # the only door to staff data is the narrow function, which exposes no hash or secret
        cols = conn.execute(text("select * from platform_staff_list() limit 0")).keys()
        assert set(cols) == {"id", "organisation_id", "email", "display_name", "active", "totp_enrolled", "locked"}


def test_managing_does_not_expose_or_alter_referrals(env):
    sv = new_client()
    from tests.test_staff import request_for
    c, s, ref = request_for(env)
    a, _ = admin_client(env)
    org = org_by(env, "org-legal")
    a.post(f"{P}/organisations/{org.id}/suspend", headers=H)
    env.expire_all()
    assert env.get(ReferralRequest, uuid.UUID(ref["id"])).status == "submitted"  # a suspension never edits a request
    for path in (f"{P}/referrals", f"{P}/consents", f"/api/v1/staff/referrals/{ref['id']}"):
        assert a.get(path).status_code in (401, 404)
