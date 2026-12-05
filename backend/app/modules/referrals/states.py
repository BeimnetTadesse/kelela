"""Canonical referral state machine (SRS 21.2, decision D1: ten states).

Draft and Consent Pending exist on the survivor's device (D2): the server only ever stores a
request after valid consent, born as Submitted. They are still part of this machine so the
full transition matrix is defined and tested in one place.

Every transition names WHO may make it. The backend refuses anything else, leaves state
unchanged, and creates no side effect.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.db.models import ACTIVE_STATES, REFERRAL_STATES, ReferralEvent, ReferralRequest

SURVIVOR, PROVIDER, SYSTEM = "survivor", "provider", "system"
TERMINAL = ("declined", "closed", "cancelled", "no_response")

# from_state -> {to_state: actors allowed}
TRANSITIONS: dict[str, dict[str, set[str]]] = {
    "draft": {"consent_pending": {SURVIVOR}, "cancelled": {SURVIVOR}},
    "consent_pending": {"submitted": {SYSTEM}, "cancelled": {SURVIVOR}},
    "submitted": {"acknowledged": {PROVIDER}, "declined": {PROVIDER}, "cancelled": {SURVIVOR}, "no_response": {SYSTEM}},
    "acknowledged": {"accepted": {PROVIDER}, "declined": {PROVIDER}, "cancelled": {SURVIVOR}},
    "accepted": {"in_progress": {PROVIDER}, "cancelled": {SURVIVOR}},
    "in_progress": {"closed": {PROVIDER}, "cancelled": {SURVIVOR}},
    "declined": {}, "closed": {}, "cancelled": {}, "no_response": {},
}
assert set(TRANSITIONS) == set(REFERRAL_STATES)

# Non-sensitive reason / outcome codes (D1: contact attempted / made / support arranged are
# outcome codes on a transition, NOT states).
DECLINE_CODES = {"out_of_scope", "no_capacity", "not_served_here", "other"}
CLOSE_CODES = {"support_arranged", "contact_made", "no_contact_possible", "survivor_declined", "other"}
PROGRESS_CODES = {"contact_attempted", "contact_made", "support_arranged"}


class InvalidTransition(Exception):
    """Raised for any disallowed transition. Callers return a generic error."""


def can_transition(from_state: str, to_state: str, actor: str) -> bool:
    return actor in TRANSITIONS.get(from_state, {}).get(to_state, set())


def _now() -> datetime:
    return datetime.now(timezone.utc)


def transition(db: Session, req: ReferralRequest, to_state: str, actor: str, *, org_id=None,
               outcome_code: str | None = None, now: datetime | None = None) -> ReferralRequest:
    now = now or _now()
    if not can_transition(req.status, to_state, actor):
        raise InvalidTransition()
    if actor == PROVIDER and org_id != req.organisation_id:
        raise InvalidTransition()  # staff cannot act on another organisation's request
    if to_state == "declined" and outcome_code not in DECLINE_CODES:
        raise InvalidTransition()
    if to_state == "closed" and outcome_code not in CLOSE_CODES:
        raise InvalidTransition()
    if to_state in ("acknowledged", "accepted", "in_progress", "cancelled", "no_response") and outcome_code not in (None, *PROGRESS_CODES):
        raise InvalidTransition()
    prev = req.status
    req.status = to_state
    req.outcome_code = outcome_code
    if to_state == "acknowledged":
        req.opened_at = now
    if to_state in TERMINAL:
        req.payload_enc = None  # contact details deleted as soon as the request ends
    db.add(ReferralEvent(request_id=req.id, from_state=prev, to_state=to_state, actor=actor,
                         outcome_code=outcome_code, at=now))
    db.flush()
    return req


def record_progress(db: Session, req: ReferralRequest, code: str, org_id, now: datetime | None = None) -> None:
    """Provider notes Contact attempted / Contact made / Support arranged without a state change."""
    if req.status not in ("accepted", "in_progress") or code not in PROGRESS_CODES or org_id != req.organisation_id:
        raise InvalidTransition()
    db.add(ReferralEvent(request_id=req.id, from_state=req.status, to_state=req.status, actor=PROVIDER,
                         outcome_code=code, at=now or _now()))
    req.outcome_code = code
    db.flush()


def is_active(status: str) -> bool:
    return status in ACTIVE_STATES


def apply_timeouts(db: Session, now: datetime | None = None, session_id=None) -> int:
    """Submitted requests nobody opened in time become No response (never Accepted)."""
    now = now or _now()
    q = db.query(ReferralRequest).filter(ReferralRequest.status == "submitted", ReferralRequest.no_response_at <= now)
    if session_id is not None:
        q = q.filter(ReferralRequest.session_id == session_id)
    n = 0
    for r in q.all():
        transition(db, r, "no_response", SYSTEM, now=now)
        n += 1
    return n
