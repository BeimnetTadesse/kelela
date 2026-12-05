"""M5: survivor, provider and platform admin working together on one database.

Each test crosses realms: what one side does must be reflected (or deliberately NOT reflected)
on the other two. No private request content may ever reach the platform side.
"""
import pytest
from sqlalchemy import select

from app.db.models import AuditEvent, ReferralRequest
from tests.test_platform import _rl, admin_client  # noqa: F401  (fixtures)
from tests.test_referrals import H, consent, new_client, refer
from tests.test_staff import full_login, org_key_of
from app.seeds.emergency import seed_emergency
from app.seeds.knowledge import seed_knowledge
from app.seeds.services import seed_services

P = "/api/v1/platform"
SECRET_PHONE = "0911 223 344"
PAYLOAD = {"contact_method": "phone_call", "contact_window": "evening", "contact_detail": SECRET_PHONE}


@pytest.fixture()
def env(db):
    seed_services(db)
    seed_emergency(db)
    seed_knowledge(db)
    return db


def legal_service(env):
    from tests.test_referrals import svc_of
    return svc_of(env, "legal_aid")


def ask(env, svc=None):
    svc = svc or legal_service(env)
    c = new_client()
    cid = consent(c, svc, fields=("contact_method", "contact_window", "contact_detail")).json()["consent_id"]
    r = refer(c, cid, svc, PAYLOAD)
    assert r.status_code == 201, r.text
    return c, svc, r.json()


def listed(svc):
    return svc.name in {i["name"] for i in new_client().post("/api/v1/services/search", json={}).json()["items"]}


def can_request(svc) -> bool:
    c = new_client()
    r = consent(c, svc, fields=("contact_method", "contact_window", "contact_detail"))
    if r.status_code != 201:
        return False
    return refer(c, r.json()["consent_id"], svc, {**PAYLOAD, "contact_method": "phone_call"}).status_code == 201


def admin_text(a) -> str:
    """Everything a platform administrator can read, as one string."""
    paths = ["/aggregates", "/audit", "/organisations", "/services", "/emergency-numbers", "/knowledge/cards", "/staff", "/me"]
    return "".join(a.get(P + p).text for p in paths)


def test_full_journey_each_side_sees_only_its_own_view(env):
    a, _ = admin_client(env)
    surv, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    rid = body["id"]
    act = lambda **j: legal.post(f"/api/v1/staff/referrals/{rid}/action", json=j, headers=H)

    # provider: sees it only after opening; the person's contact detail is shown to them alone
    assert SECRET_PHONE not in legal.get("/api/v1/staff/referrals").text
    assert legal.post(f"/api/v1/staff/referrals/{rid}/open", headers=H).status_code == 200
    assert SECRET_PHONE in legal.get(f"/api/v1/staff/referrals/{rid}").text
    assert act(action="accept").json()["status"] == "accepted"
    assert surv.get(f"/api/v1/referrals/{rid}").json()["status"] == "accepted"
    assert act(action="start").json()["status"] == "in_progress"
    assert act(action="close", code="support_arranged").json()["status"] == "closed"

    # survivor: status and a code only
    mine = surv.get(f"/api/v1/referrals/{rid}")
    assert mine.json()["status"] == "closed" and SECRET_PHONE not in mine.text
    # platform: never the number, never a request id, and the content is gone from the database
    assert SECRET_PHONE not in admin_text(a) and rid not in admin_text(a)
    env.expire_all()
    assert env.get(ReferralRequest, rid).payload_enc is None
    # every audit row on both sides is content-free
    assert not any(SECRET_PHONE in str(r) for r in env.execute(select(AuditEvent)).all())


def test_admin_never_sees_open_request_content(env):
    a, _ = admin_client(env)
    _, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    legal.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    t = admin_text(a)
    assert SECRET_PHONE not in t and "evening" not in t and body["id"] not in t
    assert a.get(f"{P}/referrals").status_code == 404 and a.get(f"{P}/referrals/{body['id']}").status_code == 404


def test_decline_is_shown_to_survivor_with_code_and_frees_a_new_request(env):
    surv, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    r = legal.post(f"/api/v1/staff/referrals/{body['id']}/action", json={"action": "decline", "code": "no_capacity"}, headers=H)
    assert r.json()["status"] == "declined"
    seen = surv.get(f"/api/v1/referrals/{body['id']}").json()
    assert seen["status"] == "declined" and seen["outcome_code"] == "no_capacity" and SECRET_PHONE not in str(seen)
    # a decline is final for that request, but nothing blocks asking again
    cid = consent(surv, svc, fields=("contact_method", "contact_window", "contact_detail")).json()["consent_id"]
    assert refer(surv, cid, svc, PAYLOAD).status_code == 201


def test_withdrawal_reaches_provider_and_deletes_content(env):
    surv, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    assert surv.post(f"/api/v1/referrals/{body['id']}/withdraw", headers=H).status_code == 200
    row = legal.get("/api/v1/staff/referrals").json()[0]
    assert row["status"] == "cancelled"
    d = legal.get(f"/api/v1/staff/referrals/{body['id']}").json()
    assert d["payload"] is None and SECRET_PHONE not in str(d)
    # provider can no longer act on it
    assert legal.post(f"/api/v1/staff/referrals/{body['id']}/action", json={"action": "accept"}, headers=H).status_code == 409


def test_pausing_a_service_hides_it_and_blocks_new_requests_but_keeps_open_ones(env):
    a, _ = admin_client(env)
    surv, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    legal.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H)
    legal.post(f"/api/v1/staff/referrals/{body['id']}/action", json={"action": "accept"}, headers=H)
    assert listed(svc)
    assert a.post(f"{P}/services/{svc.id}/pause", headers=H).status_code == 200
    assert not listed(svc) and not can_request(svc)
    # the request already accepted is untouched and the provider can still finish it
    assert surv.get(f"/api/v1/referrals/{body['id']}").json()["status"] == "accepted"
    assert legal.post(f"/api/v1/staff/referrals/{body['id']}/action", json={"action": "start"}, headers=H).json()["status"] == "in_progress"
    # reactivating restores it for survivors
    assert a.post(f"{P}/services/{svc.id}/reactivate", headers=H).status_code == 200
    assert listed(svc)


def test_suspending_an_organisation_hides_all_its_services_and_keeps_requests(env):
    a, _ = admin_client(env)
    surv, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    assert a.post(f"{P}/organisations/{svc.organisation_id}/suspend", headers=H).status_code == 200
    assert not listed(svc) and not can_request(svc)
    assert surv.get(f"/api/v1/referrals/{body['id']}").json()["status"] == "submitted"  # not rewritten by the suspension
    assert legal.get(f"/api/v1/staff/referrals/{body['id']}").status_code == 200  # still readable by its organisation
    assert a.post(f"{P}/organisations/{svc.organisation_id}/reactivate", headers=H).status_code == 200
    assert listed(svc) and can_request(svc)


def test_provider_cannot_use_platform_routes_and_admin_cannot_use_staff_routes(env):
    a, _ = admin_client(env)
    _, svc, body = ask(env)
    legal, _, _ = full_login(env, org_key_of(env, svc))
    assert legal.post(f"{P}/services/{svc.id}/pause", headers=H).status_code == 401
    assert legal.get(f"{P}/aggregates").status_code == 401
    assert a.get("/api/v1/staff/referrals").status_code == 401
    assert a.post(f"/api/v1/staff/referrals/{body['id']}/open", headers=H).status_code == 401


def test_provider_sees_only_own_organisations_requests_across_two_organisations(env):
    from tests.test_referrals import svc_of
    _, s1, b1 = ask(env, legal_service(env))
    _, s2, b2 = ask(env, svc_of(env, "counselling"))
    assert s1.organisation_id != s2.organisation_id
    p1, _, _ = full_login(env, org_key_of(env, s1))
    ids = {r["id"] for r in p1.get("/api/v1/staff/referrals").json()}
    assert b1["id"] in ids and b2["id"] not in ids
    assert p1.get(f"/api/v1/staff/referrals/{b2['id']}").status_code == 404
