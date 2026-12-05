"""Consent + referral creation. The backend is the authority: client confirmation alone is never
enough (FR-53). Creating a request validates the consent and inserts the request atomically."""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Consent, Organisation, ReferralEvent, ReferralRequest, Service, SurvivorSession
from app.modules.referrals import crypto
from app.modules.referrals.fields import CONSENT_TEXT_VERSION, PURPOSE, validate_field_keys, validate_payload
from app.modules.referrals.states import SURVIVOR, SYSTEM, InvalidTransition, apply_timeouts, is_active, transition
from app.modules.services.service import get_visible_service, region_slugs  # noqa: F401
from app.db.models import Region


class RefusalError(Exception):
    def __init__(self, code: str, status: int = 422):
        self.code, self.status = code, status


STATUS_TEXT = {
    "submitted": "Your request was sent to the service. This does not mean they have seen it or will help.",
    "acknowledged": "A staff member has opened your request. This does not mean they can help yet.",
    "accepted": "The service has accepted your request. Contact is still up to them reaching you as you chose.",
    "in_progress": "The service has started work on your request.",
    "closed": "The service closed this request.",
    "declined": "The service said it cannot help with this request. It was not sent anywhere else. Here are other ways to get help.",
    "cancelled": "You withdrew this request.",
    "no_response": "The service did not open your request in time. This does not mean you did anything wrong. Here are other ways to get help.",
    "draft": "Not sent.", "consent_pending": "Not sent.",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def create_consent(db: Session, sess: SurvivorSession, service_id: uuid.UUID, fields: list[str], text_version: str) -> Consent:
    found = get_visible_service(db, service_id)
    if not found:
        raise RefusalError("service_unavailable", 404)
    svc, org = found
    if not svc.accepts_requests:  # includes every child-protection entry (D5)
        raise RefusalError("requests_not_accepted")
    if text_version != CONSENT_TEXT_VERSION:
        raise RefusalError("consent_text_outdated")
    if not validate_field_keys(svc.category, fields):
        raise RefusalError("fields_not_allowed")
    c = Consent(session_id=sess.id, service_id=svc.id, organisation_id=org.id, purpose=PURPOSE,
                fields=sorted(fields), text_version=text_version,
                expires_at=_now() + timedelta(minutes=settings.consent_valid_minutes))
    db.add(c)
    db.flush()
    return c


def _out(db: Session, r: ReferralRequest, replayed: bool = False) -> dict:
    svc = db.get(Service, r.service_id)
    org = db.get(Organisation, r.organisation_id)
    consent = db.get(Consent, r.consent_id)
    events = db.scalars(select(ReferralEvent).where(ReferralEvent.request_id == r.id).order_by(ReferralEvent.at, ReferralEvent.id)).all()
    return dict(
        id=r.id, service_id=r.service_id, service_name=svc.name, organisation=org.name, need=r.need,
        status=r.status, status_text=STATUS_TEXT[r.status], outcome_code=r.outcome_code,
        created_at=r.created_at, updated_at=r.updated_at, no_response_at=r.no_response_at,
        shared_fields=list(consent.fields), can_withdraw=is_active(r.status), opened=r.opened_at is not None,
        replayed=replayed, events=[dict(to_state=e.to_state, at=e.at, outcome_code=e.outcome_code) for e in events],
    )


def create_referral(db: Session, sess: SurvivorSession, idem_key: str, consent_id: uuid.UUID, service_id: uuid.UUID,
                    purpose: str, payload: dict) -> tuple[dict, bool]:
    """Returns (response, created). Replaying the same Idempotency-Key returns the original."""
    existing = db.scalar(select(ReferralRequest).where(ReferralRequest.session_id == sess.id,
                                                       ReferralRequest.idempotency_key == idem_key))
    if existing:
        return _out(db, existing, replayed=True), False
    consent = db.get(Consent, consent_id)
    # Same generic error for missing / someone else's / expired / withdrawn / mismatched consent.
    if (consent is None or consent.session_id != sess.id or consent.withdrawn_at is not None
            or consent.expires_at <= _now() or consent.service_id != service_id or consent.purpose != purpose
            or consent.purpose != PURPOSE or consent.text_version != CONSENT_TEXT_VERSION):
        raise RefusalError("consent_invalid")
    found = get_visible_service(db, service_id)
    if not found or not found[0].accepts_requests:
        raise RefusalError("service_unavailable", 404)
    svc, org = found
    regions = {r for (r,) in db.execute(select(Region.slug))}
    if not validate_payload(svc.category, payload, list(consent.fields), regions, list(svc.safe_contact)):
        raise RefusalError("payload_not_consented")
    req = ReferralRequest(
        session_id=sess.id, consent_id=consent.id, service_id=svc.id, organisation_id=org.id, need=svc.category,
        status="submitted", idempotency_key=idem_key, payload_enc=crypto.encrypt(payload),
        no_response_at=_now() + timedelta(hours=settings.no_response_hours))
    try:
        with db.begin_nested():
            db.add(req)
            db.flush()
    except IntegrityError:
        # Either a concurrent retry with the same key, or a second active request to the same
        # organisation for the same need. Database constraints decide; nothing is half-created.
        again = db.scalar(select(ReferralRequest).where(ReferralRequest.session_id == sess.id,
                                                        ReferralRequest.idempotency_key == idem_key))
        if again:
            return _out(db, again, replayed=True), False
        raise RefusalError("duplicate_active", 409)
    db.add(ReferralEvent(request_id=req.id, from_state=None, to_state="submitted", actor=SYSTEM))
    db.flush()
    return _out(db, req), True


def list_referrals(db: Session, sess: SurvivorSession) -> list[dict]:
    apply_timeouts(db, session_id=sess.id)
    rows = db.scalars(select(ReferralRequest).where(ReferralRequest.session_id == sess.id)
                      .order_by(ReferralRequest.created_at.desc())).all()
    return [_out(db, r) for r in rows]


def get_referral(db: Session, sess: SurvivorSession, rid: uuid.UUID) -> ReferralRequest | None:
    apply_timeouts(db, session_id=sess.id)
    r = db.get(ReferralRequest, rid)
    return r if r and r.session_id == sess.id else None  # someone else's id = same as unknown


def withdraw(db: Session, req: ReferralRequest) -> dict:
    try:
        transition(db, req, "cancelled", SURVIVOR)
    except InvalidTransition:
        raise RefusalError("cannot_withdraw", 409)
    consent = db.get(Consent, req.consent_id)
    consent.withdrawn_at = _now()
    return _out(db, req)


def purge_expired(db: Session, now: datetime | None = None) -> dict:
    """Retention for synthetic data (D14): drop expired sessions (cascades consents/requests/events
    via requests) and any request older than the retention window. Short-lived test records only."""
    now = now or _now()
    cutoff = now - timedelta(days=settings.retention_days_synthetic)
    n_req = db.query(ReferralRequest).filter(ReferralRequest.created_at < cutoff).delete()
    n_sess = db.query(SurvivorSession).filter(SurvivorSession.expires_at < now - timedelta(hours=1)).delete()
    db.commit()
    return {"requests_deleted": n_req, "sessions_deleted": n_sess}
