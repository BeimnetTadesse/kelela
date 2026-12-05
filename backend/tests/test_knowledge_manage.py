"""M4: knowledge sources and card authoring. Proves authoring cannot bypass the review gate."""
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.exc import ProgrammingError

from app.db.models import AuditEvent, KnowledgeCard, KnowledgeSource, ReviewDecision
from app.main import app
from tests.test_platform import admin_client, env  # noqa: F401  (fixtures)
from tests.test_platform import _rl  # noqa: F401
from tests.test_referrals import H

K = "/api/v1/platform/knowledge"
CARD = dict(slug="talking-to-someone-you-trust", language="en", topic="support", title="Choosing someone you trust to talk to",
            summary="Some people find it easier to start with one person they trust. You choose who, and when.",
            body="Talking can feel hard. Some people start with one person they trust, such as a friend or relative.\n\n"
                 "You decide how much to say and when. You can stop at any time.",
            keywords="trust talk friend relative tell someone", risk_class="general")


def public_ok(slug):
    return TestClient(app).get(f"/api/v1/knowledge/cards/{slug}").status_code == 200


def audit_actions(env):
    env.expire_all()
    return [a for (a,) in env.execute(select(AuditEvent.action))]


def publish(env, cid, reviewers):
    """Approve with the given (client, role) pairs then activate with the first client."""
    for c, role in reviewers:
        assert c.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": role, "decision": "approve"}, headers=H).status_code == 200
    return reviewers[0][0].post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H)


# ---- sources ---------------------------------------------------------------------------
def test_source_create_edit_list_and_duplicate(env):
    a, _ = admin_client(env)
    r = a.post(f"{K}/sources", json={"key": "fictional-handbook", "title": "FICTIONAL Training Handbook", "publisher": "FICTIONAL Institute"}, headers=H)
    assert r.status_code == 201 and r.json()["card_count"] == 0
    sid = r.json()["id"]
    assert a.post(f"{K}/sources", json={"key": "fictional-handbook", "title": "Another title", "publisher": "X Org"}, headers=H).status_code == 409
    e = a.patch(f"{K}/sources/{sid}", json={"note": "Sample note."}, headers=H)
    assert e.status_code == 200 and e.json()["note"] == "Sample note."
    assert any(s["key"] == "fictional-handbook" for s in a.get(f"{K}/sources").json())
    assert {"create_source", "edit_source"} <= set(audit_actions(env))


def test_sources_need_verifier_and_login(env):
    anon = TestClient(app)
    assert anon.get(f"{K}/sources").status_code == 401
    rev, _ = admin_client(env, short="rev", can_verify=False, roles=["gbv_practitioner"])
    assert rev.get(f"{K}/sources").status_code == 200
    assert rev.post(f"{K}/sources", json={"key": "some-source", "title": "Some title", "publisher": "Some org"}, headers=H).status_code == 403
    assert env.query(KnowledgeSource).filter(KnowledgeSource.key == "some-source").count() == 0


def test_writes_require_client_header(env):
    a, _ = admin_client(env)
    assert a.post(f"{K}/cards", json=CARD).status_code == 403
    assert a.post(f"{K}/sources", json={"key": "some-source", "title": "Some title", "publisher": "Some org"}).status_code == 403


# ---- card authoring --------------------------------------------------------------------
def test_new_card_is_draft_authored_by_creator_and_not_public(env):
    a, u = admin_client(env, short="author")
    src = env.scalar(select(KnowledgeSource))
    r = a.post(f"{K}/cards", json={**CARD, "source_id": str(src.id)}, headers=H)
    assert r.status_code == 201, r.text
    j = r.json()
    assert j["status"] == "draft" and j["author"] == u.display_name and j["source"]["key"] == src.key
    assert not public_ok(CARD["slug"])
    assert "create_card" in audit_actions(env)
    assert a.post(f"{K}/cards", json=CARD, headers=H).status_code == 409  # duplicate slug+language


def test_authoring_rejects_forbidden_text_and_bad_input(env):
    a, _ = admin_client(env)
    bad_texts = [dict(body=CARD["body"] + " Call 0911000000."), dict(summary="This service is anonymous and safe for you."),
                 dict(title="You must report this to police now")]
    for patch in bad_texts:
        r = a.post(f"{K}/cards", json={**CARD, "slug": "bad-one", **patch}, headers=H)
        assert r.status_code == 422 and r.json()["detail"]["code"] == "text_not_allowed", patch
    assert a.post(f"{K}/cards", json={**CARD, "slug": "Bad Slug"}, headers=H).status_code == 422
    assert a.post(f"{K}/cards", json={**CARD, "slug": "ok-slug", "source_id": "00000000-0000-0000-0000-000000000000"}, headers=H).status_code == 422
    assert a.post(f"{K}/cards", json={**CARD, "slug": "ok-slug", "risk_class": "medical"}, headers=H).status_code == 422
    assert env.query(KnowledgeCard).filter(KnowledgeCard.slug.in_(["bad-one", "ok-slug"])).count() == 0


def test_author_cannot_review_or_publish_own_card_but_distinct_reviewer_can(env):
    author, _ = admin_client(env, short="author", can_verify=False, roles=["gbv_practitioner"])
    cid = author.post(f"{K}/cards", json=CARD, headers=H).json()["id"]
    # the author holds the reviewer role but is still refused, and activation fails the gate
    assert author.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H).status_code == 403
    assert author.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 409
    assert not public_ok(CARD["slug"])
    other, _ = admin_client(env, short="other", can_verify=False, roles=["gbv_practitioner"])
    assert publish(env, cid, [(other, "gbv_practitioner")]).status_code == 200
    assert public_ok(CARD["slug"])
    hist = other.get(f"{K}/cards/{cid}/history").json()
    assert [h["applies_to_current_text"] for h in hist] == [True]


def test_clinical_card_needs_clinician_and_two_different_people(env):
    author, _ = admin_client(env, short="author")
    cid = author.post(f"{K}/cards", json={**CARD, "slug": "clinical-sample", "risk_class": "clinical"}, headers=H).json()["id"]
    both, _ = admin_client(env, short="both", can_verify=False, roles=["gbv_practitioner", "clinician"])
    # one person cannot fill two required roles
    for role in ("gbv_practitioner", "clinician"):
        assert both.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": role, "decision": "approve"}, headers=H).status_code == 200
    assert both.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 409
    clin, _ = admin_client(env, short="clin", can_verify=False, roles=["clinician"])
    clin.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": "clinician", "decision": "approve"}, headers=H)
    assert clin.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 200
    assert public_ok("clinical-sample")


def test_translation_stays_unpublished_without_native_speaker(env):
    author, _ = admin_client(env, short="author")
    cid = author.post(f"{K}/cards", json={**CARD, "slug": "trust-translation", "language": "am"}, headers=H).json()["id"]
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    r = publish(env, cid, [(gbv, "gbv_practitioner")])
    assert r.status_code == 409
    native, _ = admin_client(env, short="nat", can_verify=False, roles=["native_speaker"])
    native.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": "native_speaker", "decision": "approve"}, headers=H)
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 200


# ---- editing ---------------------------------------------------------------------------
def _published(env):
    author, _ = admin_client(env, short="author")
    gbv, _ = admin_client(env, short="gbv", can_verify=False, roles=["gbv_practitioner"])
    cid = author.post(f"{K}/cards", json=CARD, headers=H).json()["id"]
    assert publish(env, cid, [(gbv, "gbv_practitioner")]).status_code == 200
    assert public_ok(CARD["slug"])
    return cid, author, gbv


def test_editing_text_unpublishes_voids_approvals_and_needs_new_review(env):
    cid, author, gbv = _published(env)
    old_hash = env.get(KnowledgeCard, cid).content_hash
    e = gbv.patch(f"{K}/cards/{cid}", json={"body": CARD["body"] + "\n\nYou can also take a break from reading."}, headers=H)
    assert e.status_code == 200
    j = e.json()
    assert j["unpublished"] is True and j["status"] == "draft" and "body" in j["changed"]
    assert not public_ok(CARD["slug"])  # gone from survivors immediately
    env.expire_all()
    c = env.get(KnowledgeCard, cid)
    assert c.content_hash != old_hash and c.author == gbv_name(env, gbv)
    # old approval is still on record (append-only) but no longer applies
    assert env.query(ReviewDecision).filter(ReviewDecision.card_id == c.id).count() == 1
    assert [h["applies_to_current_text"] for h in gbv.get(f"{K}/cards/{cid}/history").json()] == [False]
    # the editor became the author, so cannot approve their own edit nor re-publish
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{cid}/review", json={"role": "gbv_practitioner", "decision": "approve"}, headers=H).status_code == 403
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 409
    # a different reviewer approves the new text and it is live again
    second, _ = admin_client(env, short="second", can_verify=False, roles=["gbv_practitioner"])
    assert publish(env, cid, [(second, "gbv_practitioner")]).status_code == 200
    assert public_ok(CARD["slug"])
    assert "edit_card_needs_review" in audit_actions(env)


def gbv_name(env, client):
    return client.get("/api/v1/platform/me").json()["name"]


def test_editing_meta_only_keeps_card_published(env):
    cid, author, gbv = _published(env)
    e = author.patch(f"{K}/cards/{cid}", json={"keywords": "trust talk friend relative confide"}, headers=H)
    assert e.status_code == 200 and e.json()["unpublished"] is False and e.json()["status"] == "active"
    assert public_ok(CARD["slug"])
    assert "edit_card_meta" in audit_actions(env)


def test_changing_risk_class_requires_specialist_review(env):
    cid, author, gbv = _published(env)
    e = author.patch(f"{K}/cards/{cid}", json={"risk_class": "legal"}, headers=H)
    assert e.json()["status"] == "draft" and e.json()["author"] == author.get("/api/v1/platform/me").json()["name"]
    assert not public_ok(CARD["slug"])
    # the practitioner's approval of the same text still stands, but the lawyer review is missing
    assert gbv.post(f"/api/v1/platform/knowledge/cards/{cid}/activate", json={}, headers=H).status_code == 409
    lawyer, _ = admin_client(env, short="law", can_verify=False, roles=["lawyer"])
    assert publish(env, cid, [(lawyer, "lawyer")]).status_code == 200
    assert public_ok(CARD["slug"])


def test_editing_with_forbidden_text_changes_nothing(env):
    cid, author, gbv = _published(env)
    r = author.patch(f"{K}/cards/{cid}", json={"summary": "Call 0911000000 for help with this."}, headers=H)
    assert r.status_code == 422
    assert public_ok(CARD["slug"])
    assert author.patch(f"{K}/cards/{cid}", json={"source_id": "00000000-0000-0000-0000-000000000000"}, headers=H).status_code == 422


def test_identical_text_resubmitted_is_a_noop(env):
    cid, author, gbv = _published(env)
    e = gbv.patch(f"{K}/cards/{cid}", json={"title": CARD["title"], "body": CARD["body"]}, headers=H)
    assert e.json()["changed"] == [] and e.json()["status"] == "active"
    assert public_ok(CARD["slug"])


def test_edit_form_record_and_unknown_card(env):
    cid, author, _ = _published(env)
    j = author.get(f"{K}/cards/{cid}/edit").json()
    assert j["keywords"] == CARD["keywords"] and j["paragraphs"] and j["body"] == CARD["body"]
    assert author.get(f"{K}/cards/00000000-0000-0000-0000-000000000000/edit").status_code == 404
    assert author.patch(f"{K}/cards/00000000-0000-0000-0000-000000000000", json={"keywords": "x"}, headers=H).status_code == 404


def test_platform_role_still_cannot_delete_review_decisions(env):
    """Append-only evidence: the authoring feature adds no way to remove a decision."""
    cid, _, _ = _published(env)
    from app.db.platform_session import PlatformSessionLocal as PlatformSession  # restricted role
    with PlatformSession() as s:
        try:
            s.execute(text("delete from review_decision"))
            s.commit()
            deleted = True
        except ProgrammingError:
            s.rollback()
            deleted = False
    assert deleted is False
    assert env.query(ReviewDecision).count() >= 1
