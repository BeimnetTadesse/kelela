import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import String, cast, func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.cookies import STAFF_COOKIE
from app.core.deps import require_client_header
from app.db.models import (Consent, Organisation, ReferralEvent, ReferralRequest, Service, ServiceRegion, StaffSession,
                           StaffUser)
from app.db.session import get_db
from app.modules.knowledge import ratelimit
from app.modules.referrals import crypto
from app.modules.referrals.states import (CLOSE_CODES, DECLINE_CODES, PROGRESS_CODES, PROVIDER, InvalidTransition,
                                          apply_timeouts, record_progress, transition)
from app.modules.services.service import hidden_reason
from app.modules.staff import auth, email_code

router = APIRouter(prefix="/api/v1/staff", tags=["staff"])
NOT_FOUND = {"code": "not_found", "message": "Not found."}


class LoginIn(BaseModel):
    email: str = Field(max_length=160)
    password: str = Field(max_length=200)


class CodeIn(BaseModel):
    code: str = Field(max_length=12)


class ActionIn(BaseModel):
    action: str = Field(max_length=20)
    code: str | None = Field(default=None, max_length=30)


@router.post("/login", dependencies=[Depends(require_client_header)])
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    addr = request.client.host if request.client else "unknown"
    if not ratelimit.allow("staff:" + addr, limit=10):
        raise HTTPException(status_code=429, detail={"code": "rate_limited", "message": "Please wait and try again."})
    try:
        user, sess = auth.password_step(db, body.email, body.password, response)
    except auth.LoginFailed:
        db.commit()  # keep the failure count and audit entry
        raise HTTPException(status_code=401, detail={"code": "login_failed", "message": "Email or password not accepted."})
    sent = email_code.issue(sess, user.email)
    if sent in ("sent", "failed"):
        auth.audit(db, "mfa_email_" + sent, staff=user)
    db.commit()
    # Password alone grants nothing: the next step is mandatory.
    return {"mfa_required": True, "enrolled": user.totp_enrolled}


@router.get("/mfa")
def mfa_state(found=Depends(auth.password_session)):
    user, sess = found
    email = email_code.state(sess, user.email)
    out = {"enrolled": user.totp_enrolled, "verified": sess.mfa_verified, "email": email}
    # First-time authenticator set-up only. Never shown when a code can be emailed: the password alone
    # must not be enough to enrol a new second factor.
    if not user.totp_enrolled and email is None:
        out["secret"] = auth.secret_for(user)
        out["otpauth_uri"] = auth.provisioning_uri(user)
    return out


@router.post("/mfa/verify", dependencies=[Depends(require_client_header)])
def mfa_verify(body: CodeIn, found=Depends(auth.password_session), db: Session = Depends(get_db)):
    user, sess = found
    ok = auth.verify_code(db, user, sess, body.code)
    db.commit()
    if not ok:
        raise HTTPException(status_code=401, detail={"code": "mfa_failed", "message": "Code not accepted."})
    return {"verified": True}


@router.post("/mfa/email", dependencies=[Depends(require_client_header)])
def mfa_email(found=Depends(auth.password_session), db: Session = Depends(get_db)):
    """Send a fresh code to the account's own address."""
    user, sess = found
    result = "wait" if sess.mfa_verified else email_code.issue(sess, user.email)
    if result in ("sent", "failed"):
        auth.audit(db, "mfa_email_" + result, staff=user)
    db.commit()
    return {"result": result}


@router.post("/logout", status_code=204, dependencies=[Depends(require_client_header)])
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw = request.cookies.get(STAFF_COOKIE)
    if raw:
        s = db.scalar(select(StaffSession).where(StaffSession.token_hash == auth._hash_token(raw)))
        if s:
            db.delete(s)
            db.commit()
    response.delete_cookie(STAFF_COOKIE, path="/", httponly=True, samesite="strict")
    response.status_code = 204
    return response


@router.get("/me")
def me(staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    org = db.get(Organisation, staff.organisation_id)
    db.commit()
    return {"name": staff.display_name, "organisation": org.name}


def _meta(db: Session, r: ReferralRequest) -> dict:
    svc = db.get(Service, r.service_id)
    consent = db.get(Consent, r.consent_id)
    hours_left = None
    if r.status == "submitted":
        hours_left = max(0, int((r.no_response_at - datetime.now(timezone.utc)).total_seconds() // 3600))
    return dict(id=r.id, service_id=r.service_id, service_name=svc.name, need=r.need, hours_until_no_response=hours_left, status=r.status, outcome_code=r.outcome_code,
                created_at=r.created_at, updated_at=r.updated_at, no_response_at=r.no_response_at,
                opened=r.opened_at is not None, shared_fields=list(consent.fields),
                payload_available=r.payload_enc is not None and r.status in ("acknowledged", "accepted", "in_progress"))


def _mine(db: Session, staff: StaffUser, rid: uuid.UUID) -> ReferralRequest:
    r = db.get(ReferralRequest, rid)
    if r is None or r.organisation_id != staff.organisation_id:
        if r is not None:
            auth.audit(db, "cross_org_denied", staff=staff, target_type="referral", target_id=rid, outcome="denied")
            db.commit()
        raise HTTPException(status_code=404, detail=NOT_FOUND)  # same as unknown id
    return r


ALL_STATUSES = ("submitted", "acknowledged", "accepted", "in_progress", "closed", "declined", "cancelled", "no_response")
ACTIVE = ("submitted", "acknowledged", "accepted", "in_progress")


@router.get("/referrals")
def inbox(status: str | None = Query(default=None, max_length=120), service_id: uuid.UUID | None = None,
          q: str | None = Query(default=None, max_length=60), sort: str = Query(default="newest", pattern="^(newest|oldest|deadline)$"),
          limit: int = Query(default=100, ge=1, le=200), offset: int = Query(default=0, ge=0),
          staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    """Content-free list: kind of help, status and times. The contact details are not here.
    Filters apply only inside the signed-in staff member's own organisation."""
    wanted = None
    if status:
        wanted = ACTIVE if status == "active" else tuple(s.strip() for s in status.split(","))
        if any(s not in ALL_STATUSES for s in wanted):
            raise HTTPException(status_code=422, detail={"code": "bad_status", "message": "Unknown status."})
    apply_timeouts(db)
    stmt = (select(ReferralRequest).join(Service, Service.id == ReferralRequest.service_id)
            .where(ReferralRequest.organisation_id == staff.organisation_id))
    if wanted:
        stmt = stmt.where(ReferralRequest.status.in_(wanted))
    if service_id:
        stmt = stmt.where(ReferralRequest.service_id == service_id)  # AND org filter above: another org's id returns nothing
    if q and q.strip():
        like = f"%{q.strip().replace('%', '').replace('_', '')}%"
        stmt = stmt.where(Service.name.ilike(like) | cast(ReferralRequest.id, String).ilike(like))
    order = {"newest": ReferralRequest.created_at.desc(), "oldest": ReferralRequest.created_at.asc(),
             "deadline": ReferralRequest.no_response_at.asc()}[sort]
    rows = db.scalars(stmt.order_by(order).limit(limit).offset(offset)).all()
    out = [_meta(db, r) for r in rows]
    auth.audit(db, "inbox_list", staff=staff)
    db.commit()
    return out


@router.get("/overview")
def overview(staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    """Counts and attention items for the signed-in organisation only. No survivor content."""
    apply_timeouts(db)
    org = staff.organisation_id
    now = datetime.now(timezone.utc)
    counts = {s: 0 for s in ALL_STATUSES}
    for st, n in db.execute(select(ReferralRequest.status, func.count()).where(ReferralRequest.organisation_id == org).group_by(ReferralRequest.status)):
        counts[st] = n
    unopened = db.execute(select(func.count(), func.min(ReferralRequest.created_at)).where(
        ReferralRequest.organisation_id == org, ReferralRequest.status == "submitted")).one()
    due_soon = db.scalar(select(func.count()).where(
        ReferralRequest.organisation_id == org, ReferralRequest.status == "submitted",
        ReferralRequest.no_response_at <= now + timedelta(hours=24)))
    waiting = db.scalar(select(func.count()).where(
        ReferralRequest.organisation_id == org, ReferralRequest.status == "acknowledged"))
    per_service = []
    for s in db.scalars(select(Service).where(Service.organisation_id == org).order_by(Service.name)):
        n_active = db.scalar(select(func.count()).where(ReferralRequest.service_id == s.id, ReferralRequest.status.in_(ACTIVE)))
        n_all = db.scalar(select(func.count()).where(ReferralRequest.service_id == s.id))
        per_service.append(dict(service_id=s.id, name=s.name, active=n_active, total=n_all))
    recent = [dict(request_id=e.request_id, service_name=sn, to_state=e.to_state, actor=e.actor, outcome_code=e.outcome_code, at=e.at)
              for e, sn in db.execute(select(ReferralEvent, Service.name).join(ReferralRequest, ReferralRequest.id == ReferralEvent.request_id)
                                      .join(Service, Service.id == ReferralRequest.service_id)
                                      .where(ReferralRequest.organisation_id == org).order_by(ReferralEvent.at.desc()).limit(8))]
    auth.audit(db, "view_overview", staff=staff)
    db.commit()
    return dict(counts=counts, active=sum(counts[s] for s in ACTIVE), new_unopened=unopened[0], oldest_unopened_at=unopened[1],
                due_within_24h=due_soon, opened_waiting_decision=waiting, per_service=per_service, recent=recent)


@router.get("/organisation")
def organisation(staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    """Read-only: the signed-in organisation and its services as the directory holds them."""
    org = db.get(Organisation, staff.organisation_id)
    today = date.today()
    services = []
    for s in db.scalars(select(Service).where(Service.organisation_id == org.id).order_by(Service.name)):
        regions = [r for (r,) in db.execute(select(ServiceRegion.region_slug).where(ServiceRegion.service_id == s.id).order_by(ServiceRegion.region_slug))]
        services.append(dict(id=s.id, name=s.name, category=s.category, status=s.status, accepts_requests=s.accepts_requests,
                             visible_to_survivors=hidden_reason(s, org, today) is None, hidden_reason=hidden_reason(s, org, today),
                             verified_by=s.verifier, verified_at=s.verified_at, expires_at=s.expires_at, locality=s.locality,
                             regions=regions, covers_all_regions=s.covers_all_regions, languages=list(s.languages),
                             access_mode=s.access_mode, hours=s.hours, safe_contact=list(s.safe_contact), summary=s.summary))
    auth.audit(db, "view_organisation", staff=staff)
    db.commit()
    return dict(name=org.name, org_type=org.org_type, status=org.status, verified_by=org.verified_by,
                verified_at=org.verified_at, verification_source=org.verification_source, services=services,
                note="Only a platform administrator can change this information.")


def _detail(db: Session, staff: StaffUser, r: ReferralRequest) -> dict:
    d = _meta(db, r)
    d["events"] = [dict(from_state=e.from_state, to_state=e.to_state, actor=e.actor, outcome_code=e.outcome_code, at=e.at)
                   for e in db.scalars(select(ReferralEvent).where(ReferralEvent.request_id == r.id).order_by(ReferralEvent.at, ReferralEvent.id))]
    d["payload"] = None
    if d["payload_available"]:
        d["payload"] = crypto.decrypt(r.payload_enc)
        auth.audit(db, "view_payload", staff=staff, target_type="referral", target_id=r.id)
    return d


@router.post("/referrals/{rid}/open", dependencies=[Depends(require_client_header)])
def open_request(rid: uuid.UUID, staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    """Opening shows the shared fields and records that a staff member has seen the request."""
    r = _mine(db, staff, rid)
    if r.status == "submitted":
        transition(db, r, "acknowledged", PROVIDER, org_id=staff.organisation_id)
        auth.audit(db, "acknowledge", staff=staff, target_type="referral", target_id=r.id)
    out = _detail(db, staff, r)
    db.commit()
    return out


@router.get("/referrals/{rid}")
def detail(rid: uuid.UUID, staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    r = _mine(db, staff, rid)
    apply_timeouts(db)
    out = _detail(db, staff, r)
    db.commit()
    return out


ACTIONS = {"accept": "accepted", "decline": "declined", "start": "in_progress", "close": "closed"}


@router.post("/referrals/{rid}/action", dependencies=[Depends(require_client_header)])
def act(rid: uuid.UUID, body: ActionIn, staff: StaffUser = Depends(auth.current_staff), db: Session = Depends(get_db)):
    r = _mine(db, staff, rid)
    try:
        if body.action == "progress":
            record_progress(db, r, body.code or "", staff.organisation_id)
        elif body.action in ACTIONS:
            transition(db, r, ACTIONS[body.action], PROVIDER, org_id=staff.organisation_id, outcome_code=body.code)
        else:
            raise InvalidTransition()
    except InvalidTransition:
        db.rollback()
        auth.audit(db, "action_denied", staff=staff, target_type="referral", target_id=rid, outcome="denied")
        db.commit()
        raise HTTPException(status_code=409, detail={"code": "invalid_transition", "message": "That change is not allowed now."})
    auth.audit(db, "action_" + body.action, staff=staff, target_type="referral", target_id=r.id)
    out = _detail(db, staff, r)
    db.commit()
    return out


@router.get("/codes")
def codes(staff: StaffUser = Depends(auth.current_staff)):
    return {"decline": sorted(DECLINE_CODES), "close": sorted(CLOSE_CODES), "progress": sorted(PROGRESS_CODES)}
