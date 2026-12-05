import itertools
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text

from app.core.cookies import SURVIVOR_COOKIE
from app.db.models import REFERRAL_STATES, Consent, Organisation, ReferralEvent, ReferralRequest, Service, SurvivorSession
from app.main import app
from app.modules.referrals import crypto
from app.modules.referrals.service import purge_expired
from app.modules.referrals.states import (PROVIDER, SURVIVOR, SYSTEM, TRANSITIONS, InvalidTransition, apply_timeouts,
                                          can_transition, record_progress, transition)
from app.seeds.services import seed_services

H = {"X-Kelela-Client": "1"}
CV = "2026-12-v1"
GOOD = {"contact_method": "in_person", "contact_window": "any_time", "language": "en"}


@pytest.fixture()
def env(db):
    seed_services(db)
    return db


def svc_of(db, category="osc", visible=True):
    from app.modules.services.service import visible_clause
    from datetime import date
    q = select(Service).where(Service.category == category)
    for s in db.scalars(q):
        from app.modules.services.service import get_visible_service
        if bool(get_visible_service(db, s.id)) == visible:
            return s
    raise AssertionError("no such seeded service")


def new_client():
    return TestClient(app)


def consent(c, svc, fields=("contact_method", "contact_window", "language"), version=CV):
    return c.post("/api/v1/consents", json={"service_id": str(svc.id), "fields": list(fields), "text_version": version}, headers=H)


def refer(c, cid, svc, payload=None, key=None, purpose="contact_request"):
    return c.post("/api/v1/referrals", json={"consent_id": cid, "service_id": str(svc.id), "purpose": purpose,
                                             "payload": GOOD if payload is None else payload},
                  headers={**H, "Idempotency-Key": key or str(uuid.uuid4())})


def made(env, category="osc"):
    c, s = new_client(), svc_of(env, category)
    cid = consent(c, s).json()["consent_id"]
    r = refer(c, cid, s)
    assert r.status_code == 201, r.text
    return c, s, r.json()


# ---- session token ------------------------------------------------------------------
def test_browsing_creates_no_session(env):
    c = new_client()
    c.post("/api/v1/services/search", json={})
    assert env.query(SurvivorSession).count() == 0
    assert SURVIVOR_COOKIE not in c.cookies


def test_session_cookie_flags_and_hash_only_storage(env):
    c, s = new_client(), svc_of(env)
    r = consent(c, s)
    assert r.status_code == 201
    sc = r.headers["set-cookie"].lower()
    assert "httponly" in sc and "samesite=strict" in sc and "max-age=" in sc
    raw = c.cookies.get(SURVIVOR_COOKIE)
    assert len(raw) >= 40
    row = env.scalars(select(SurvivorSession)).one()
    assert row.token_hash != raw and raw not in str(row.token_hash)
    assert raw not in r.text  # never in a body or URL


def test_survivor_endpoints_require_client_header(env):
    c, s = new_client(), svc_of(env)
    assert c.post("/api/v1/consents", json={"service_id": str(s.id), "fields": [], "text_version": CV}).status_code == 403


# ---- consent enforcement (FR-53) ----------------------------------------------------
def test_valid_flow_creates_submitted_request_with_encrypted_payload(env):
    c, s, body = made(env)
    assert body["status"] == "submitted" and body["simulated"] is True
    assert "does not mean" in body["status_text"]
    row = env.scalars(select(ReferralRequest)).one()
    assert GOOD["contact_window"].encode() not in row.payload_enc  # ciphertext
    assert crypto.decrypt(row.payload_enc) == GOOD


def test_referral_without_session_or_consent_fails_and_creates_nothing(env):
    s = svc_of(env)
    c = new_client()
    assert refer(c, str(uuid.uuid4()), s).status_code == 404
    c2 = new_client()
    consent(c2, s)  # has a session, but no valid consent id
    assert refer(c2, str(uuid.uuid4()), s).status_code == 422
    assert env.query(ReferralRequest).count() == 0


@pytest.mark.parametrize("case", ["withdrawn", "expired", "other_service", "other_purpose", "extra_field", "missing_field", "other_session", "bad_value", "unsupported_method"])
def test_consent_violations_create_nothing(env, case):
    c, s = new_client(), svc_of(env)
    cid = consent(c, s).json()["consent_id"]
    row = env.get(Consent, uuid.UUID(cid))
    payload, svc_for_call, purpose, client = dict(GOOD), s, "contact_request", c
    if case == "withdrawn":
        row.withdrawn_at = datetime.now(timezone.utc)
    elif case == "expired":
        row.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    elif case == "other_service":
        svc_for_call = svc_of(env, "legal_aid")
    elif case == "other_purpose":
        purpose = "share_everything"
    elif case == "extra_field":
        payload["alias"] = "Almaz"  # not in the consent
    elif case == "missing_field":
        payload.pop("language")
    elif case == "other_session":
        client = new_client()
        consent(client, s)  # her own session, but not this consent
    elif case == "bad_value":
        payload["contact_window"] = "free text narrative here"
    elif case == "unsupported_method":
        payload["contact_method"] = "sms"
        payload["contact_detail"] = "0911000000"
    env.commit()
    r = refer(client, cid, svc_for_call, payload, purpose=purpose)
    assert r.status_code in (404, 422), (case, r.status_code)
    env.expire_all()
    assert env.query(ReferralRequest).count() == 0


def test_consent_rejects_disallowed_fields_and_old_text_version(env):
    c, s = new_client(), svc_of(env)
    assert consent(c, s, fields=("contact_method", "contact_window", "narrative")).status_code == 422
    assert consent(c, s, fields=("contact_method",)).status_code == 422  # required fields missing
    assert consent(c, s, version="old").status_code == 422
    assert consent(c, svc_of(env, "legal_aid"), fields=("contact_method", "contact_window", "pre_arrival_window")).status_code == 422  # OSC-only field


def test_service_specific_extension_allowed_for_its_category(env):
    c, s = new_client(), svc_of(env, "legal_aid")
    cid = consent(c, s, fields=("contact_method", "contact_window", "case_type")).json()["consent_id"]
    p = {"contact_method": "phone_call", "contact_window": "evening", "case_type": "family", "contact_detail": "0911 000 000"}
    r = refer(c, cid, s, p)
    assert r.status_code == 422  # contact_detail was not consented
    cid = consent(c, s, fields=("contact_method", "contact_window", "case_type", "contact_detail")).json()["consent_id"]
    r = refer(c, cid, s, p)
    assert r.status_code == 201, r.text


def test_unverified_hidden_and_child_services_cannot_receive_requests(env):
    c = new_client()
    hidden = svc_of(env, "legal_aid", visible=False) if any(True for _ in [0]) else None
    assert consent(c, hidden).status_code == 404
    child = svc_of(env, "child_protection")
    assert consent(c, child).status_code == 422  # D5: information and directory only


# ---- idempotency and duplicates -----------------------------------------------------
def test_same_idempotency_key_returns_same_request_once(env):
    c, s = new_client(), svc_of(env)
    cid = consent(c, s).json()["consent_id"]
    key = str(uuid.uuid4())
    a, b = refer(c, cid, s, key=key), refer(c, cid, s, key=key)
    assert (a.status_code, b.status_code) == (201, 200)
    assert a.json()["id"] == b.json()["id"] and b.json()["replayed"] is True
    assert env.query(ReferralRequest).count() == 1


def test_idempotency_key_required(env):
    c, s = new_client(), svc_of(env)
    cid = consent(c, s).json()["consent_id"]
    r = c.post("/api/v1/referrals", json={"consent_id": cid, "service_id": str(s.id), "purpose": "contact_request", "payload": GOOD}, headers=H)
    assert r.status_code == 422


def test_one_active_request_per_org_per_need_with_warning(env):
    c, s, first = made(env)
    cid2 = consent(c, s).json()["consent_id"]
    r = refer(c, cid2, s)
    assert r.status_code == 409 and r.json()["detail"]["code"] == "duplicate_active"
    assert env.query(ReferralRequest).count() == 1
    # after withdrawing, she may ask again with fresh consent
    assert c.post(f"/api/v1/referrals/{first['id']}/withdraw", headers=H).status_code == 200
    cid3 = consent(c, s).json()["consent_id"]
    assert refer(c, cid3, s).status_code == 201


def test_a_consent_can_be_used_only_once(env):
    c, s = new_client(), svc_of(env)
    cid = consent(c, s).json()["consent_id"]
    assert refer(c, cid, s).status_code == 201
    # a second request with the same consent but a new key hits the unique(consent) / duplicate rules
    assert refer(c, cid, s).status_code == 409


# ---- state machine: full matrix (SRS 21.2) ------------------------------------------
@pytest.mark.parametrize("frm,to,actor", list(itertools.product(REFERRAL_STATES, REFERRAL_STATES, (SURVIVOR, PROVIDER, SYSTEM))))
def test_transition_matrix(frm, to, actor):
    expected = actor in TRANSITIONS[frm].get(to, set())
    assert can_transition(frm, to, actor) is expected


def _req(env, status="submitted"):
    c, s, body = made(env)
    r = env.get(ReferralRequest, uuid.UUID(body["id"]))
    r.status = status
    env.flush()
    return r


@pytest.mark.parametrize("frm,to,actor", [(f, t, a) for f in REFERRAL_STATES for t in REFERRAL_STATES for a in (SURVIVOR, PROVIDER, SYSTEM)
                                          if a not in TRANSITIONS[f].get(t, set())])
def test_disallowed_transitions_preserve_state_and_have_no_side_effect(env, frm, to, actor):
    if frm in ("draft", "consent_pending") or True:
        r = _req(env, frm)
    n_events = env.query(ReferralEvent).count()
    payload = r.payload_enc
    with pytest.raises(InvalidTransition):
        transition(env, r, to, actor, org_id=r.organisation_id, outcome_code="other")
    assert r.status == frm and env.query(ReferralEvent).count() == n_events and r.payload_enc == payload


def test_provider_happy_path_codes_and_payload_purge(env):
    r = _req(env)
    org = r.organisation_id
    transition(env, r, "acknowledged", PROVIDER, org_id=org)
    assert r.opened_at is not None and r.payload_enc is not None
    transition(env, r, "accepted", PROVIDER, org_id=org)
    transition(env, r, "in_progress", PROVIDER, org_id=org)
    record_progress(env, r, "contact_attempted", org)
    record_progress(env, r, "contact_made", org)
    with pytest.raises(InvalidTransition):
        transition(env, r, "closed", PROVIDER, org_id=org, outcome_code="made_up_code")
    transition(env, r, "closed", PROVIDER, org_id=org, outcome_code="support_arranged")
    assert r.status == "closed" and r.payload_enc is None
    assert r.status != "accepted"


def test_staff_of_another_organisation_cannot_act(env):
    r = _req(env)
    other = env.scalars(select(Organisation).where(Organisation.id != r.organisation_id)).first()
    with pytest.raises(InvalidTransition):
        transition(env, r, "acknowledged", PROVIDER, org_id=other.id)
    assert r.status == "submitted"


def test_decline_needs_reason_code_and_never_forwards(env):
    r = _req(env)
    with pytest.raises(InvalidTransition):
        transition(env, r, "declined", PROVIDER, org_id=r.organisation_id)
    transition(env, r, "declined", PROVIDER, org_id=r.organisation_id, outcome_code="no_capacity")
    assert r.status == "declined" and env.query(ReferralRequest).count() == 1 and r.payload_enc is None


# ---- timeout, withdraw, privacy -----------------------------------------------------
def test_no_response_after_timeout_never_accepted_and_payload_deleted(env):
    c, s, body = made(env)
    now = datetime.now(timezone.utc)
    assert apply_timeouts(env, now=now) == 0
    assert apply_timeouts(env, now=now + timedelta(hours=73)) == 1
    env.commit()
    got = c.get(f"/api/v1/referrals/{body['id']}").json()
    assert got["status"] == "no_response" and "did not open" in got["status_text"] and got["can_withdraw"] is False
    assert env.scalars(select(ReferralRequest)).one().payload_enc is None


def test_opened_request_does_not_time_out(env):
    r = _req(env)
    transition(env, r, "acknowledged", PROVIDER, org_id=r.organisation_id)
    assert apply_timeouts(env, now=datetime.now(timezone.utc) + timedelta(days=30)) == 0


def test_withdraw_deletes_unopened_payload_and_marks_consent(env):
    c, s, body = made(env)
    r = c.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H)
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    env.expire_all()
    row = env.scalars(select(ReferralRequest)).one()
    assert row.payload_enc is None
    assert env.scalars(select(Consent)).one().withdrawn_at is not None
    assert c.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H).status_code == 409  # already ended


def test_cannot_see_or_withdraw_someone_elses_request(env):
    c, s, body = made(env)
    other = new_client()
    consent(other, s)  # gives it a session
    assert other.get(f"/api/v1/referrals/{body['id']}").status_code == 404
    assert other.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H).status_code == 404
    assert other.get("/api/v1/referrals").json() == []
    assert new_client().get("/api/v1/referrals").json() == []


def test_responses_never_contain_payload_values(env):
    c, s = new_client(), svc_of(env, "legal_aid")
    cid = consent(c, s, fields=("contact_method", "contact_window", "contact_detail", "alias")).json()["consent_id"]
    p = {"contact_method": "sms", "contact_window": "morning", "contact_detail": "0911 223 344", "alias": "Selam"}
    r = refer(c, cid, s, p)
    assert r.status_code == 201, r.text
    blob = r.text + c.get("/api/v1/referrals").text
    assert "0911" not in blob and "Selam" not in blob
    # nor does the event history / any table other than the encrypted column
    dump = env.execute(text("select row_to_json(t)::text from referral_event t")).scalars().all()
    assert not any("0911" in d or "Selam" in d for d in dump)


def test_logs_do_not_contain_payload(env, caplog):
    import logging
    caplog.set_level(logging.DEBUG)
    c, s = new_client(), svc_of(env, "legal_aid")
    cid = consent(c, s, fields=("contact_method", "contact_window", "contact_detail")).json()["consent_id"]
    refer(c, cid, s, {"contact_method": "sms", "contact_window": "morning", "contact_detail": "0911 223 344"})
    assert "0911" not in caplog.text


def test_simulator_uses_real_state_machine_and_is_switchable(env, monkeypatch):
    c, s, body = made(env)
    sim = lambda a: c.post("/api/v1/simulator/provider-action", json={"request_id": body["id"], "action": a})
    assert sim("accept").status_code == 409  # cannot skip acknowledge
    assert sim("acknowledge").json() == {"status": "acknowledged", "simulated": True}
    assert c.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H).json()["opened"] is True  # opened before withdrawal
    from app.core.config import settings
    monkeypatch.setattr(settings, "enable_provider_simulator", False)
    assert sim("start").status_code == 404
    monkeypatch.setattr(settings, "enable_provider_simulator", True)
    monkeypatch.setattr(settings, "environment", "production")
    assert sim("start").status_code == 404


def test_purge_removes_old_synthetic_records(env):
    c, s, body = made(env)
    env.execute(text("update referral_request set created_at = now() - interval '30 days'"))
    env.execute(text("update survivor_session set expires_at = now() - interval '3 days'"))
    env.commit()
    out = purge_expired(env)
    assert out["requests_deleted"] == 1 and out["sessions_deleted"] == 1
    assert env.query(ReferralRequest).count() == 0 and env.query(Consent).count() == 0
