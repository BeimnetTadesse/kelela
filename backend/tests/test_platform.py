import time
import uuid
from datetime import date, datetime, timedelta, timezone

import pyotp
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ProgrammingError

from app.core.config import settings
from app.db.models import (AuditEvent, Consent, EmergencyNumber, KnowledgeCard, Organisation, PlatformUser, ReferralRequest,
                           ReviewDecision, Service, SurvivorSession)
from app.main import app
from app.modules.knowledge import ratelimit
from app.modules.knowledge.assistant import ask
from app.modules.referrals import crypto
from app.modules.staff.auth import hash_password
from app.seeds.emergency import seed_emergency
from app.seeds.knowledge import CARDS, seed_knowledge
from app.seeds.services import seed_services
from tests.test_referrals import H, new_client, svc_of
from tests.test_staff import PW, full_login as staff_full_login, request_for

CV = "x"


def make_admin(db, short="verifier", can_verify=True, roles=(), name=None):
    secret = pyotp.random_base32()
    u = PlatformUser(email=f"{short}-{uuid.uuid4().hex[:6]}@example.test", display_name=name or f"FICTIONAL {short}",
                     password_hash=hash_password(PW), totp_secret_enc=crypto.encrypt_text(secret),
                     can_verify=can_verify, reviewer_roles=list(roles))
    db.add(u)
    db.commit()
    return u, secret


def admin_client(db, offset=0, **kw):
    u, secret = make_admin(db, **kw)
    c = new_client()
    r = c.post("/api/v1/platform/login", json={"email": u.email, "password": PW}, headers=H)
    assert r.status_code == 200, r.text
    code = pyotp.TOTP(secret).at(time.time() + offset * 30)
    assert c.post("/api/v1/platform/mfa/verify", json={"code": code}, headers=H).status_code == 200
    return c, u


@pytest.fixture(autouse=True)
def _rl():
    ratelimit.reset()
    yield
    ratelimit.reset()


@pytest.fixture()
def env(db):
    seed_services(db)
    seed_emergency(db)
    seed_knowledge(db)
    return db


def card_by(db, slug, lang="en"):
    return db.scalar(select(KnowledgeCard).where(KnowledgeCard.slug == slug, KnowledgeCard.language == lang))


# ---- separate realm --------------------------------------------------------------------
def test_password_only_platform_session_grants_nothing(env):
    u, _ = make_admin(env)
    c = new_client()
    assert c.post("/api/v1/platform/login", json={"email": u.email, "password": PW}, headers=H).status_code == 200
    for url in ("/api/v1/platform/me", "/api/v1/platform/organisations", "/api/v1/platform/aggregates", "/api/v1/platform/audit"):
        assert c.get(url).status_code == 401
    assert c.get("/api/v1/platform/mfa").status_code == 200


def test_staff_and_survivor_sessions_do_not_open_platform_and_vice_versa(env):
    staff, _, _ = staff_full_login(env, "org-legal")
    assert staff.get("/api/v1/platform/organisations").status_code == 401
    admin, _ = admin_client(env)
    assert admin.get("/api/v1/staff/referrals").status_code == 401
    surv, _, _ = request_for(env)
    assert surv.get("/api/v1/platform/me").status_code == 401


def test_platform_login_failures_are_generic(env):
    u, _ = make_admin(env)
    a = new_client().post("/api/v1/platform/login", json={"email": u.email, "password": "no"}, headers=H)
    b = new_client().post("/api/v1/platform/login", json={"email": "ghost@example.test", "password": "no"}, headers=H)
    assert a.status_code == b.status_code == 401 and a.json() == b.json()


def test_platform_replay_and_lockout(env):
    u, secret = make_admin(env)
    code = pyotp.TOTP(secret).now()
    c1, c2 = new_client(), new_client()
    for c in (c1, c2):
        c.post("/api/v1/platform/login", json={"email": u.email, "password": PW}, headers=H)
    assert c1.post("/api/v1/platform/mfa/verify", json={"code": code}, headers=H).status_code == 200
    assert c2.post("/api/v1/platform/mfa/verify", json={"code": code}, headers=H).status_code == 401
    u2, _ = make_admin(env)
    for _ in range(5):
        new_client().post("/api/v1/platform/login", json={"email": u2.email, "password": "no"}, headers=H)
    assert new_client().post("/api/v1/platform/login", json={"email": u2.email, "password": PW}, headers=H).status_code == 401


# ---- the database itself refuses referral content --------------------------------------
def _platform_conn():
    url = make_url(settings.database_url).set(username="kelal_platform", password=None)
    return create_engine(url).connect()


@pytest.mark.parametrize("table", ["referral_request", "referral_event", "consent", "survivor_session", "staff_user", "staff_session"])
def test_platform_role_cannot_read_survivor_or_staff_tables(env, table):
    request_for(env)
    with _platform_conn() as conn:
        with pytest.raises(ProgrammingError, match="permission denied"):
            conn.execute(text(f"select * from {table}"))


def test_platform_role_cannot_write_referrals_or_staff(env):
    with _platform_conn() as conn:
        for stmt in ("delete from referral_request", "update staff_user set active=false", "insert into consent default values"):
            with pytest.raises(ProgrammingError, match="permission denied"):
                conn.execute(text(stmt))
            conn.rollback()


def test_platform_role_can_use_the_aggregate_function_only(env):
    request_for(env)
    with _platform_conn() as conn:
        rows = conn.execute(text("select * from platform_referral_aggregate(10)")).all()
    assert rows and all(r.n is None and r.suppressed for r in rows)


# ---- aggregates ------------------------------------------------------------------------
def _bulk_requests(db, n, need, status, org):
    svc = db.scalar(select(Service).where(Service.category == need))
    for i in range(n):
        s = SurvivorSession(token_hash=uuid.uuid4().hex + uuid.uuid4().hex, expires_at=datetime.now(timezone.utc) + timedelta(hours=1))
        db.add(s)
        db.flush()
        c = Consent(session_id=s.id, service_id=svc.id, organisation_id=svc.organisation_id, purpose="contact_request",
                    fields=["contact_method"], text_version="2026-12-v1", expires_at=datetime.now(timezone.utc) + timedelta(hours=1))
        db.add(c)
        db.flush()
        db.add(ReferralRequest(session_id=s.id, consent_id=c.id, service_id=svc.id, organisation_id=svc.organisation_id, need=need,
                               status=status, idempotency_key=uuid.uuid4().hex, no_response_at=datetime.now(timezone.utc)))
    db.commit()


def test_small_cells_are_suppressed_large_cells_shown(env):
    _bulk_requests(env, 3, "legal_aid", "submitted", None)
    _bulk_requests(env, 12, "legal_aid", "closed", None)
    admin, _ = admin_client(env)
    d = admin.get("/api/v1/platform/aggregates").json()
    cells = {(r["need"], r["status"]): r for r in d["referrals"]}
    assert cells[("legal_aid", "submitted")]["count"] is None and cells[("legal_aid", "submitted")]["suppressed"] is True
    assert cells[("legal_aid", "closed")]["count"] == 12
    assert d["threshold"] == 10
    blob = str(d)
    assert "payload" not in blob and "contact" not in blob.replace("Administrators cannot see referral content", "")


def test_guide_outcome_counts_suppressed_when_small(env):
    for _ in range(3):
        ask(env, "my husband hits me")
    admin, _ = admin_client(env)
    g = admin.get("/api/v1/platform/aggregates").json()["guide_outcomes"]
    assert g and all(x["count"] is None for x in g)


# ---- verification ----------------------------------------------------------------------
def test_verification_requires_the_verifier_permission(env):
    org = env.scalar(select(Organisation).where(Organisation.key == "org-pending"))
    reviewer, _ = admin_client(env, short="rev", can_verify=False, roles=["gbv_practitioner"])
    r = reviewer.post(f"/api/v1/platform/organisations/{org.id}/verify", json={"source": "called the registered number"}, headers=H)
    assert r.status_code == 403
    env.expire_all()
    assert env.get(Organisation, org.id).status == "pending_verification"


def test_org_verification_needs_source_and_activates_with_record(env):
    org = env.scalar(select(Organisation).where(Organisation.key == "org-pending"))
    admin, u = admin_client(env)
    assert admin.post(f"/api/v1/platform/organisations/{org.id}/verify", json={"source": "short"}, headers=H).status_code == 422
    assert admin.post(f"/api/v1/platform/organisations/{org.id}/verify", json={"source": "Confirmed by calling the registered office"}, headers=H).status_code == 200
    env.expire_all()
    o = env.get(Organisation, org.id)
    assert o.status == "active" and o.verified_by == u.display_name and o.verified_at == date.today()
    assert "registered office" in o.verification_source


def test_service_verification_makes_it_visible_in_public_directory_and_suspension_hides_it(env):
    hidden = svc_of(env, "legal_aid", visible=False)
    pub = TestClient(app)
    assert pub.get(f"/api/v1/services/{hidden.id}").status_code == 404
    admin, _ = admin_client(env)
    org = env.get(Organisation, hidden.organisation_id)
    if org.status != "active":
        admin.post(f"/api/v1/platform/organisations/{org.id}/verify", json={"source": "Confirmed by calling the registered office"}, headers=H)
    r = admin.post(f"/api/v1/platform/services/{hidden.id}/verify", json={"source": "Phone check with the service manager", "valid_days": 30}, headers=H)
    assert r.status_code == 200
    assert pub.get(f"/api/v1/services/{hidden.id}").status_code == 200
    assert admin.post(f"/api/v1/platform/organisations/{org.id}/suspend", headers=H).status_code == 200
    assert pub.get(f"/api/v1/services/{hidden.id}").status_code == 404  # evaluated at query time
    rows = {s["id"]: s for s in admin.get("/api/v1/platform/services").json()}
    assert rows[str(hidden.id)]["hidden_reason"] == "organisation not active"


def test_pause_service_hides_it(env):
    s = svc_of(env, "osc")
    admin, _ = admin_client(env)
    assert admin.post(f"/api/v1/platform/services/{s.id}/pause", headers=H).status_code == 200
    assert TestClient(app).get(f"/api/v1/services/{s.id}").status_code == 404


def test_verifying_an_emergency_number_publishes_it_to_the_payload(env):
    from app.modules.emergency.service import build_payload
    real = env.scalar(select(EmergencyNumber).where(EmergencyNumber.is_synthetic.is_(False)))
    # The seed now lists public-listing numbers; put this one back to "never checked" to test the admin check.
    real.verified_at = real.expires_at = real.verifier = None
    env.commit()
    before = build_payload(env)
    assert real.number not in [n["number"] for n in before["numbers"]]  # compare values, not text: random ids can contain digits
    admin, _ = admin_client(env)
    r = admin.post(f"/api/v1/platform/emergency-numbers/{real.id}/verify", json={"source": "Called the number and confirmed with the operator", "valid_days": 30}, headers=H)
    assert r.status_code == 200
    env.expire_all()
    assert real.number in [n["number"] for n in build_payload(env)["numbers"]]
    listing = {n["id"]: n for n in admin.get("/api/v1/platform/emergency-numbers").json()}
    assert listing[str(real.id)]["shown_to_survivors"] is True


def test_unverified_numbers_listed_as_hidden(env):
    real = env.scalar(select(EmergencyNumber).where(EmergencyNumber.is_synthetic.is_(False)))
    real.verified_at = real.expires_at = real.verifier = None
    env.commit()
    admin, _ = admin_client(env)
    rows = admin.get("/api/v1/platform/emergency-numbers").json()
    assert any(r["shown_to_survivors"] is False and not r["synthetic"] for r in rows)


# ---- knowledge review ------------------------------------------------------------------
def _draft_card(env):
    c = card_by(env, "trusted-person")
    env.query(ReviewDecision).filter(ReviewDecision.card_id == c.id).delete()
    c.status = "draft"
    env.commit()
    return c


def test_review_only_in_own_role_and_not_own_card(env):
    c = _draft_card(env)
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "lawyer", "decision": "approve"}, headers=H).status_code == 403
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "maybe"}, headers=H).status_code == 403
    author, _ = admin_client(env, short="auth", can_verify=False, roles=["gbv_practitioner"], name=c.author)
    assert author.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H).status_code == 403
    assert env.query(ReviewDecision).filter(ReviewDecision.card_id == c.id).count() == 0


def test_activation_blocked_until_review_passes_then_published_to_survivors(env):
    c = _draft_card(env)
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/activate", json={}, headers=H).status_code == 409
    env.expire_all()
    assert env.get(KnowledgeCard, c.id).status == "draft"
    assert TestClient(app).get("/api/v1/knowledge/cards/trusted-person").status_code == 404
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H).status_code == 200
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/activate", json={}, headers=H).status_code == 200
    assert TestClient(app).get("/api/v1/knowledge/cards/trusted-person").status_code == 200


def test_specialist_cards_need_specialist_approval_before_activation(env):
    c = card_by(env, "legal-options")
    env.query(ReviewDecision).filter(ReviewDecision.card_id == c.id).delete()
    c.status = "draft"
    env.commit()
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H)
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/activate", json={}, headers=H).status_code == 409
    lawyer, _ = admin_client(env, short="law", can_verify=False, roles=["lawyer"], offset=1)
    lawyer.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "lawyer", "decision": "approve"}, headers=H)
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/activate", json={}, headers=H).status_code == 200


def test_reject_blocks_and_retire_unpublishes_immediately(env):
    c = card_by(env, "device-safety")
    pub = TestClient(app)
    assert pub.get("/api/v1/knowledge/cards/device-safety").status_code == 200
    rev, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    rev.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "reject"}, headers=H)
    assert pub.get("/api/v1/knowledge/cards/device-safety").status_code == 404
    c2 = card_by(env, "trusted-person")
    assert pub.get("/api/v1/knowledge/cards/trusted-person").status_code == 200
    assert rev.post(f"/api/v1/platform/knowledge/cards/{c2.id}/retire", headers=H).status_code == 200
    assert pub.get("/api/v1/knowledge/cards/trusted-person").status_code == 404


def test_translation_stays_unpublished_even_if_activated_without_native_review(env):
    am = card_by(env, "what-is-gbv", "am")
    rev, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    rev.post(f"/api/v1/platform/knowledge/cards/{am.id}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H)
    assert rev.post(f"/api/v1/platform/knowledge/cards/{am.id}/activate", json={}, headers=H).status_code == 409


# ---- audit and misc --------------------------------------------------------------------
def test_actions_are_audited_without_content(env):
    org = env.scalar(select(Organisation).where(Organisation.key == "org-pending"))
    admin, _ = admin_client(env)
    admin.post(f"/api/v1/platform/organisations/{org.id}/verify", json={"source": "Confirmed by calling the registered office"}, headers=H)
    admin.get("/api/v1/platform/aggregates")
    acts = [a.action for a in env.scalars(select(AuditEvent).where(AuditEvent.actor_type == "platform"))]
    for expected in ("password_ok", "mfa_ok", "verify_organisation", "view_aggregates"):
        assert expected in acts
    trail = admin.get("/api/v1/platform/audit").json()
    assert trail and set(trail[0]) == {"at", "actor_type", "action", "target_type", "outcome"}


def test_state_changing_platform_calls_need_client_header(env):
    org = env.scalar(select(Organisation).where(Organisation.key == "org-pending"))
    admin, _ = admin_client(env)
    assert admin.post(f"/api/v1/platform/organisations/{org.id}/suspend").status_code == 403


def test_platform_cannot_see_referral_content_through_any_endpoint(env):
    request_for(env)
    admin, _ = admin_client(env)
    blob = ""
    for url in ("organisations", "services", "emergency-numbers", "knowledge/cards", "aggregates", "audit"):
        blob += admin.get(f"/api/v1/platform/{url}").text
    assert "0911" not in blob and "contact_detail" not in blob


def test_a_reviewer_cannot_record_two_decisions_on_the_same_text(env):
    c = _draft_card(env)
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "reject"}, headers=H).status_code == 200
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{c.id}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H).status_code == 409
