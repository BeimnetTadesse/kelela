import time
import uuid
from datetime import datetime, timedelta, timezone

import pyotp
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text

from app.core.cookies import STAFF_COOKIE
from app.db.models import AuditEvent, Organisation, ReferralRequest, StaffSession, StaffUser
from app.main import app
from app.modules.knowledge import ratelimit
from app.modules.referrals import crypto
from app.modules.staff.auth import hash_password
from app.seeds.services import seed_services
from tests.test_referrals import CV, GOOD, H, consent, new_client, refer, svc_of

PW = "correct-horse-battery"


def make_staff(db, org_key, email=None):
    org = db.scalar(select(Organisation).where(Organisation.key == org_key))
    secret = pyotp.random_base32()
    u = StaffUser(organisation_id=org.id, email=email or f"{org_key}@example.test", display_name="FICTIONAL staff",
                  password_hash=hash_password(PW), totp_secret_enc=crypto.encrypt_text(secret))
    db.add(u)
    db.commit()
    return u, secret


def login(c, email, pw=PW):
    return c.post("/api/v1/staff/login", json={"email": email, "password": pw}, headers=H)


def full_login(db, org_key, offset=0):
    u, secret = make_staff(db, org_key)
    c = new_client()
    assert login(c, u.email).status_code == 200
    code = pyotp.TOTP(secret).at(time.time() + offset * 30)
    assert c.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 200
    return c, u, secret


@pytest.fixture(autouse=True)
def _clear_ratelimit():
    ratelimit.reset()
    yield
    ratelimit.reset()


@pytest.fixture()
def env(db):
    seed_services(db)
    return db


def request_for(env, category="legal_aid"):
    c, s = new_client(), svc_of(env, category)
    cid = consent(c, s, fields=("contact_method", "contact_window", "contact_detail")).json()["consent_id"]
    r = refer(c, cid, s, {"contact_method": "sms", "contact_window": "evening", "contact_detail": "0911 223 344"})
    assert r.status_code == 201, r.text
    return c, s, r.json()


def org_key_of(env, svc):
    return env.get(Organisation, svc.organisation_id).key


# ---- authentication -------------------------------------------------------------
def test_password_alone_grants_nothing(env):
    u, secret = make_staff(env, "org-legal")
    c = new_client()
    r = login(c, u.email)
    assert r.status_code == 200 and r.json() == {"mfa_required": True, "enrolled": False}
    for method, url in [("get", "/api/v1/staff/me"), ("get", "/api/v1/staff/referrals"), ("get", "/api/v1/staff/codes")]:
        assert getattr(c, method)(url).status_code == 401
    assert c.post(f"/api/v1/staff/referrals/{uuid.uuid4()}/open", headers=H).status_code == 401
    assert c.post(f"/api/v1/staff/referrals/{uuid.uuid4()}/action", json={"action": "accept"}, headers=H).status_code == 401
    assert c.get("/api/v1/staff/mfa").status_code == 200  # the only thing a password-only session can reach


def test_mfa_unlocks_dashboard(env):
    c, u, _ = full_login(env, "org-legal")
    me = c.get("/api/v1/staff/me")
    assert me.status_code == 200 and "Legal" in me.json()["organisation"]
    assert c.get("/api/v1/staff/referrals").status_code == 200


def test_cookie_flags_and_token_hashed(env):
    u, _ = make_staff(env, "org-legal")
    c = new_client()
    r = login(c, u.email)
    sc = r.headers["set-cookie"].lower()
    assert "httponly" in sc and "samesite=strict" in sc
    raw = c.cookies.get(STAFF_COOKIE)
    assert env.scalars(select(StaffSession)).one().token_hash != raw


def test_enrolment_secret_shown_only_before_first_verified_code(env):
    u, secret = make_staff(env, "org-legal")
    c = new_client()
    login(c, u.email)
    first = c.get("/api/v1/staff/mfa").json()
    assert first["secret"] == secret and first["otpauth_uri"].startswith("otpauth://totp/")
    c.post("/api/v1/staff/mfa/verify", json={"code": pyotp.TOTP(secret).now()}, headers=H)
    c2 = new_client()
    r = login(c2, u.email)
    assert r.json()["enrolled"] is True
    assert "secret" not in c2.get("/api/v1/staff/mfa").json()


def test_wrong_password_unknown_email_and_inactive_look_identical(env):
    u, _ = make_staff(env, "org-legal")
    a = login(new_client(), u.email, "wrong")
    b = login(new_client(), "nobody@example.test")
    u.active = False
    env.commit()
    c = login(new_client(), u.email)
    assert (a.status_code, b.status_code, c.status_code) == (401, 401, 401)
    assert a.json() == b.json() == c.json()


def test_account_locks_after_repeated_failures_even_with_right_password(env):
    u, _ = make_staff(env, "org-legal")
    for _ in range(5):
        assert login(new_client(), u.email, "wrong").status_code == 401
    assert login(new_client(), u.email).status_code == 401  # locked
    env.expire_all()
    env.get(StaffUser, u.id).locked_until = datetime.now(timezone.utc) - timedelta(seconds=1)
    env.commit()
    assert login(new_client(), u.email).status_code == 200


def test_wrong_codes_rejected_and_repeated_wrong_codes_end_session(env):
    u, secret = make_staff(env, "org-legal")
    c = new_client()
    login(c, u.email)
    for bad in ("000000", "abcdef", "12345", ""):
        assert c.post("/api/v1/staff/mfa/verify", json={"code": bad}, headers=H).status_code == 401
    assert c.get("/api/v1/staff/me").status_code == 401


def test_totp_code_cannot_be_replayed(env):
    u, secret = make_staff(env, "org-legal")
    code = pyotp.TOTP(secret).now()
    c1, c2 = new_client(), new_client()
    login(c1, u.email)
    login(c2, u.email)
    assert c1.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 200
    assert c2.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 401
    assert c2.get("/api/v1/staff/me").status_code == 401


def test_logout_and_expiry_and_idle(env):
    c, u, _ = full_login(env, "org-legal")
    s = env.scalars(select(StaffSession)).one()
    s.last_seen_at = datetime.now(timezone.utc) - timedelta(minutes=31)
    env.commit()
    assert c.get("/api/v1/staff/me").status_code == 401  # idle timeout
    c, u, _ = full_login(env, "org-hospital")
    assert c.post("/api/v1/staff/logout", headers=H).status_code == 204
    assert c.get("/api/v1/staff/me").status_code == 401
    c, u, _ = full_login(env, "org-housing")
    for s in env.scalars(select(StaffSession).where(StaffSession.staff_id == u.id)):
        s.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    env.commit()
    assert c.get("/api/v1/staff/me").status_code == 401  # absolute expiry


def test_staff_endpoints_need_client_header(env):
    u, _ = make_staff(env, "org-legal")
    assert new_client().post("/api/v1/staff/login", json={"email": u.email, "password": PW}).status_code == 403


def test_survivor_cookie_cannot_open_staff_routes(env):
    c, s, _ = request_for(env)
    assert c.get("/api/v1/staff/referrals").status_code == 401


# ---- inbox, open, actions, scoping -----------------------------------------------
def test_inbox_is_content_free_and_org_scoped(env):
    _, s, body = request_for(env, "legal_aid")
    legal, _, _ = full_login(env, org_key_of(env, s))
    other, _, _ = full_login(env, "org-housing")
    rows = legal.get("/api/v1/staff/referrals").json()
    assert [r["id"] for r in rows] == [body["id"]]
    assert "0911" not in legal.get("/api/v1/staff/referrals").text and rows[0]["payload_available"] is False
    assert other.get("/api/v1/staff/referrals").json() == []


def test_opening_acknowledges_and_reveals_payload_only_to_that_org(env):
    _, s, body = request_for(env)
    legal, staff, _ = full_login(env, org_key_of(env, s))
    other, _, _ = full_login(env, "org-housing")
    assert other.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H).status_code == 404
    assert other.get(f"/api/v1/staff/referrals/{body['id']}").status_code == 404
    assert env.scalars(select(ReferralRequest)).one().status == "submitted"  # untouched by the other org
    r = legal.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "acknowledged" and d["payload"]["contact_detail"] == "0911 223 344"
    assert set(d["payload"]) == {"contact_method", "contact_window", "contact_detail"}
    assert legal.get(f"/api/v1/staff/referrals/{body['id']}").json()["payload"] is not None


def test_cross_org_attempts_are_audited_as_denied(env):
    _, s, body = request_for(env)
    other, ou, _ = full_login(env, "org-housing")
    other.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    ev = env.scalars(select(AuditEvent).where(AuditEvent.action == "cross_org_denied")).all()
    assert len(ev) == 1 and ev[0].outcome == "denied" and ev[0].actor_id == ou.id


def test_full_provider_flow_with_codes(env):
    surv, s, body = request_for(env)
    legal, _, _ = full_login(env, org_key_of(env, s))
    rid = body["id"]
    post = lambda path, js=None: legal.post(f"/api/v1/staff/referrals/{rid}/{path}", json=js, headers=H)
    assert post("action", {"action": "accept"}).status_code == 409  # cannot skip opening
    post("open")
    assert post("action", {"action": "accept"}).json()["status"] == "accepted"
    assert post("action", {"action": "progress", "code": "contact_attempted"}).status_code == 200
    assert post("action", {"action": "start"}).json()["status"] == "in_progress"
    assert post("action", {"action": "close", "code": "made_up"}).status_code == 409
    done = post("action", {"action": "close", "code": "support_arranged"}).json()
    assert done["status"] == "closed" and done["payload"] is None
    mine = surv.get("/api/v1/referrals").json()[0]  # the survivor sees it, with codes only
    assert mine["status"] == "closed" and mine["outcome_code"] == "support_arranged"
    assert "0911" not in surv.get("/api/v1/referrals").text


def test_decline_requires_reason_code_and_deletes_payload(env):
    surv, s, body = request_for(env)
    legal, _, _ = full_login(env, org_key_of(env, s))
    rid = body["id"]
    assert legal.post(f"/api/v1/staff/referrals/{rid}/action", json={"action": "decline"}, headers=H).status_code == 409
    d = legal.post(f"/api/v1/staff/referrals/{rid}/action", json={"action": "decline", "code": "no_capacity"}, headers=H).json()
    assert d["status"] == "declined" and d["payload"] is None
    assert env.scalars(select(ReferralRequest)).one().payload_enc is None


def test_unknown_action_and_bad_code_rejected_without_side_effect(env):
    _, s, body = request_for(env)
    legal, _, _ = full_login(env, org_key_of(env, s))
    rid = body["id"]
    assert legal.post(f"/api/v1/staff/referrals/{rid}/action", json={"action": "delete_everything"}, headers=H).status_code == 409
    env.expire_all()
    assert env.scalars(select(ReferralRequest)).one().status == "submitted"


def test_survivor_withdrawal_after_open_is_visible_to_provider_without_payload(env):
    surv, s, body = request_for(env)
    legal, _, _ = full_login(env, org_key_of(env, s))
    legal.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    assert surv.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H).status_code == 200
    row = legal.get("/api/v1/staff/referrals").json()[0]
    assert row["status"] == "cancelled" and row["opened"] is True and row["payload_available"] is False
    assert legal.get(f"/api/v1/staff/referrals/{body['id']}").json()["payload"] is None


def test_timed_out_requests_show_no_response_not_accepted(env):
    _, s, body = request_for(env)
    legal, _, _ = full_login(env, org_key_of(env, s))
    env.execute(text("update referral_request set no_response_at = now() - interval '1 minute'"))
    env.commit()
    assert legal.get("/api/v1/staff/referrals").json()[0]["status"] == "no_response"


# ---- audit and leakage ------------------------------------------------------------
def test_audit_trail_records_actions_without_content(env):
    surv, s, body = request_for(env)
    legal, staff, _ = full_login(env, org_key_of(env, s))
    legal.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    legal.post(f"/api/v1/staff/referrals/{body['id']}/action", json={"action": "accept"}, headers=H)
    actions = [a.action for a in env.scalars(select(AuditEvent).order_by(AuditEvent.at))]
    for expected in ("password_ok", "mfa_ok", "acknowledge", "view_payload", "action_accept"):
        assert expected in actions
    dump = " ".join(env.execute(text("select row_to_json(t)::text from audit_event t")).scalars().all())
    assert "0911" not in dump and PW not in dump


def test_failed_logins_are_audited(env):
    u, _ = make_staff(env, "org-legal")
    login(new_client(), u.email, "wrong")
    login(new_client(), "ghost@example.test", "wrong")
    assert env.query(AuditEvent).filter(AuditEvent.action == "login_failed").count() == 2


def test_login_rate_limited(env):
    u, _ = make_staff(env, "org-legal")
    codes = [login(new_client(), u.email, "wrong").status_code for _ in range(12)]
    assert 429 in codes


def test_secrets_not_in_responses_or_logs(env, caplog):
    import logging
    caplog.set_level(logging.DEBUG)
    u, secret = make_staff(env, "org-legal")
    c = new_client()
    r = login(c, u.email)
    assert PW not in r.text and secret not in r.text and "password_hash" not in r.text
    assert PW not in caplog.text and secret not in caplog.text
    assert u.password_hash.startswith("$argon2")
