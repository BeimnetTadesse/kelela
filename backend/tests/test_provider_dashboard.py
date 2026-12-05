"""M2: provider overview, inbox filters, timeline and read-only organisation page.
Every endpoint is scoped to the signed-in organisation and shows no survivor content."""
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select, update

from app.db.models import AuditEvent, ReferralRequest, Service
from tests.test_referrals import H, consent, new_client, refer
from tests.test_staff import _clear_ratelimit, env, full_login  # noqa: F401  (fixtures)

PHONE = "0911 223 344"
FIELDS = ("contact_method", "contact_window", "contact_detail")
PAYLOAD = {"contact_method": "sms", "contact_window": "evening", "contact_detail": PHONE}


def svc(env, key):
    return env.scalar(select(Service).where(Service.key == key))


def make_request(env, key="svc-legal-national"):
    c, s = new_client(), svc(env, key)
    cid = consent(c, s, fields=FIELDS).json()["consent_id"]
    r = refer(c, cid, s, PAYLOAD)
    assert r.status_code == 201, r.text
    return c, s, r.json()


def act(c, rid, action, code=None):
    return c.post(f"/api/v1/staff/referrals/{rid}/action", json={"action": action, "code": code}, headers=H)


# ---- overview ---------------------------------------------------------------------------
def test_overview_counts_and_attention_items(env):
    _, _, a = make_request(env)
    _, _, b = make_request(env, "svc-legal-addis")
    _, _, c_ = make_request(env, "svc-legal-adama")
    staff, _, _ = full_login(env, "org-legal")
    staff.post(f"/api/v1/staff/referrals/{b['id']}/open", headers=H)
    staff.post(f"/api/v1/staff/referrals/{c_['id']}/open", headers=H)
    assert act(staff, c_["id"], "accept").status_code == 200
    o = staff.get("/api/v1/staff/overview").json()
    assert o["counts"]["submitted"] == 1 and o["counts"]["acknowledged"] == 1 and o["counts"]["accepted"] == 1
    assert o["new_unopened"] == 1 and o["opened_waiting_decision"] == 1 and o["active"] == 3
    assert o["oldest_unopened_at"] is not None
    assert {s["name"] for s in o["per_service"]} >= {"FICTIONAL Demo Free Legal Advice", "FICTIONAL Women's Legal Aid Addis Ababa Centre"}
    assert sum(s["active"] for s in o["per_service"]) == 3
    assert len(o["recent"]) >= 3 and all(set(e) == {"request_id", "service_name", "to_state", "actor", "outcome_code", "at"} for e in o["recent"])


def test_overview_due_within_24h_and_timeouts_applied_on_read(env):
    _, _, a = make_request(env)
    _, _, b = make_request(env, "svc-legal-addis")
    env.execute(update(ReferralRequest).where(ReferralRequest.id == a["id"]).values(no_response_at=datetime.now(timezone.utc) + timedelta(hours=5)))
    env.execute(update(ReferralRequest).where(ReferralRequest.id == b["id"]).values(no_response_at=datetime.now(timezone.utc) - timedelta(minutes=1)))
    env.commit()
    staff, _, _ = full_login(env, "org-legal")
    o = staff.get("/api/v1/staff/overview").json()
    assert o["due_within_24h"] == 1 and o["counts"]["no_response"] == 1 and o["counts"]["submitted"] == 1


def test_overview_is_scoped_and_contains_no_survivor_content(env):
    make_request(env)
    other, _, _ = full_login(env, "org-housing")
    o = other.get("/api/v1/staff/overview")
    assert o.json()["active"] == 0 and o.json()["counts"]["submitted"] == 0
    legal, _, _ = full_login(env, "org-legal")
    text = legal.get("/api/v1/staff/overview").text
    assert PHONE not in text and "0911" not in text and "sms" not in text and "evening" not in text


def test_new_endpoints_need_a_full_staff_session(env):
    from tests.test_staff import login, make_staff
    u, _ = make_staff(env, "org-legal")
    c = new_client()
    login(c, u.email)  # password only
    for url in ("/api/v1/staff/overview", "/api/v1/staff/organisation"):
        assert c.get(url).status_code == 401
    assert new_client().get("/api/v1/staff/overview").status_code == 401


# ---- inbox filters ---------------------------------------------------------------------
def test_inbox_filters_status_service_search_sort_and_isolation(env):
    _, _, a = make_request(env)
    _, _, b = make_request(env, "svc-legal-addis")
    _, _, c_ = make_request(env, "svc-legal-adama")
    staff, _, _ = full_login(env, "org-legal")
    staff.post(f"/api/v1/staff/referrals/{b['id']}/open", headers=H)
    get = lambda **p: staff.get("/api/v1/staff/referrals", params=p)
    assert len(get().json()) == 3
    assert [r["id"] for r in get(status="acknowledged").json()] == [b["id"]]
    assert {r["id"] for r in get(status="submitted,acknowledged").json()} == {a["id"], b["id"], c_["id"]}
    assert len(get(status="active").json()) == 3
    assert get(status="closed").json() == []
    assert get(status="bogus").status_code == 422
    sid = str(svc(env, "svc-legal-adama").id)
    assert [r["id"] for r in get(service_id=sid).json()] == [c_["id"]]
    assert [r["id"] for r in get(q="Adama").json()] == [c_["id"]]
    assert [r["id"] for r in get(q=a["id"][:8]).json()] == [a["id"]]
    assert get(q="no-such-thing").json() == []
    newest = [r["id"] for r in get(sort="newest").json()]
    assert [r["id"] for r in get(sort="oldest").json()] == newest[::-1]
    assert len(get(limit=2).json()) == 2 and len(get(limit=2, offset=2).json()) == 1
    # another organisation's service id yields nothing, never the other organisation's rows
    foreign = str(svc(env, "svc-shelter-national").id)
    assert get(service_id=foreign).json() == []
    housing, _, _ = full_login(env, "org-housing")
    assert housing.get("/api/v1/staff/referrals", params={"q": "Legal"}).json() == []


def test_inbox_deadline_sort_and_hours_left_only_for_unopened(env):
    _, _, a = make_request(env)
    _, _, b = make_request(env, "svc-legal-addis")
    env.execute(update(ReferralRequest).where(ReferralRequest.id == b["id"]).values(no_response_at=datetime.now(timezone.utc) + timedelta(hours=3, minutes=30)))
    env.commit()
    staff, _, _ = full_login(env, "org-legal")
    rows = staff.get("/api/v1/staff/referrals", params={"sort": "deadline"}).json()
    assert rows[0]["id"] == b["id"] and rows[0]["hours_until_no_response"] == 3
    staff.post(f"/api/v1/staff/referrals/{b['id']}/open", headers=H)
    opened = [r for r in staff.get("/api/v1/staff/referrals").json() if r["id"] == b["id"]][0]
    assert opened["hours_until_no_response"] is None


def test_inbox_never_contains_contact_details(env):
    make_request(env)
    staff, _, _ = full_login(env, "org-legal")
    assert "0911" not in staff.get("/api/v1/staff/referrals").text


# ---- timeline ---------------------------------------------------------------------------
def test_detail_has_full_event_timeline_with_actors_and_no_payload_in_events(env):
    sv, _, a = make_request(env)
    staff, _, _ = full_login(env, "org-legal")
    staff.post(f"/api/v1/staff/referrals/{a['id']}/open", headers=H)
    act(staff, a["id"], "accept"); act(staff, a["id"], "start"); act(staff, a["id"], "progress", "contact_attempted")
    d = act(staff, a["id"], "close", "support_arranged").json()
    steps = [(e["to_state"], e["actor"], e["outcome_code"]) for e in d["events"]]
    assert steps == [("submitted", "system", None), ("acknowledged", "provider", None), ("accepted", "provider", None),
                     ("in_progress", "provider", None), ("in_progress", "provider", "contact_attempted"), ("closed", "provider", "support_arranged")]
    assert d["payload"] is None and "0911" not in str(d["events"])
    again = staff.get(f"/api/v1/staff/referrals/{a['id']}").json()
    assert again["events"] == d["events"]


def test_timeline_records_withdrawal_and_timeout_actors(env):
    sv, _, a = make_request(env)
    sv.post(f"/api/v1/referrals/{a['id']}/withdraw", headers=H)
    _, _, b = make_request(env, "svc-legal-addis")
    env.execute(update(ReferralRequest).where(ReferralRequest.id == b["id"]).values(no_response_at=datetime.now(timezone.utc) - timedelta(minutes=1)))
    env.commit()
    staff, _, _ = full_login(env, "org-legal")
    assert [(e["to_state"], e["actor"]) for e in staff.get(f"/api/v1/staff/referrals/{a['id']}").json()["events"]][-1] == ("cancelled", "survivor")
    assert [(e["to_state"], e["actor"]) for e in staff.get(f"/api/v1/staff/referrals/{b['id']}").json()["events"]][-1] == ("no_response", "system")


def test_timeline_of_another_organisation_is_not_found_and_audited(env):
    _, _, a = make_request(env)
    housing, _, _ = full_login(env, "org-housing")
    r = housing.get(f"/api/v1/staff/referrals/{a['id']}")
    assert r.status_code == 404 and r.json() == housing.get(f"/api/v1/staff/referrals/{uuid.uuid4()}").json()
    assert env.scalar(select(AuditEvent).where(AuditEvent.action == "cross_org_denied")) is not None


# ---- organisation page -----------------------------------------------------------------
def test_organisation_page_is_read_only_and_own_organisation_only(env):
    legal, _, _ = full_login(env, "org-legal")
    o = legal.get("/api/v1/staff/organisation").json()
    assert "Legal Aid" in o["name"] and o["status"] == "active" and o["verification_source"]
    names = {s["name"]: s for s in o["services"]}
    assert "FICTIONAL Demo Free Legal Advice" in names and len(names) >= 5
    expired = names["FICTIONAL Demo Legal Clinic (verification expired)"]
    assert expired["visible_to_survivors"] is False and expired["hidden_reason"] == "verification expired"
    visible = names["FICTIONAL Women's Legal Aid Adama Office"]
    assert visible["visible_to_survivors"] is True and visible["regions"] == ["oromia"] and "om" in visible["languages"]
    assert not any("Housing" in n or "Counselling" in n for n in names)  # nothing from other organisations
    for verb in ("post", "put", "patch", "delete"):
        assert getattr(legal, verb)("/api/v1/staff/organisation", headers=H).status_code in (404, 405)


def test_organisation_page_reflects_platform_changes_immediately(env):
    from app.db.models import Organisation
    legal, _, _ = full_login(env, "org-legal")
    env.execute(update(Organisation).where(Organisation.key == "org-legal").values(status="suspended"))
    env.commit()
    o = legal.get("/api/v1/staff/organisation").json()
    assert o["status"] == "suspended"
    assert all(s["visible_to_survivors"] is False for s in o["services"])
    assert {s["hidden_reason"] for s in o["services"] if s["status"] == "active"} <= {"organisation not active", "verification expired", "not verified"}


def test_views_are_audited(env):
    legal, _, _ = full_login(env, "org-legal")
    legal.get("/api/v1/staff/overview"); legal.get("/api/v1/staff/organisation")
    actions = {a for (a,) in env.execute(select(AuditEvent.action))}
    assert {"view_overview", "view_organisation"} <= actions
