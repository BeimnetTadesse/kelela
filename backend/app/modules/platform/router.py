import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.cookies import PLATFORM_COOKIE
from app.core.deps import require_client_header
from app.db.models import (AssistantEvent, AuditEvent, EmergencyNumber, KnowledgeCard, Organisation, PlatformSession,
                           PlatformUser, ReviewDecision, Service)
from app.db.platform_session import get_platform_db
from app.modules.knowledge import ratelimit
from app.modules.knowledge.governance import evaluate, required_roles
from app.modules.platform import auth
from app.modules.services.service import hidden_reason
from app.modules.staff import email_code
from app.modules.staff.auth import _hash_token

router = APIRouter(prefix="/api/v1/platform", tags=["platform"])
NOT_FOUND = {"code": "not_found", "message": "Not found."}
K = 10  # suppression threshold for every aggregate shown to administrators


class LoginIn(BaseModel):
    email: str = Field(max_length=160)
    password: str = Field(max_length=200)


class CodeIn(BaseModel):
    code: str = Field(max_length=12)


class VerifyIn(BaseModel):
    source: str = Field(min_length=12, max_length=500)  # how it was checked, through an independent channel
    valid_days: int = Field(default=90, ge=1, le=365)


class ReviewIn(BaseModel):
    role: str = Field(max_length=20)
    decision: str = Field(max_length=8)


class ActivateIn(BaseModel):
    valid_days: int = Field(default=180, ge=1, le=365)


# ---- authentication (separate realm) -------------------------------------------------
@router.post("/login", dependencies=[Depends(require_client_header)])
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_platform_db)):
    addr = request.client.host if request.client else "unknown"
    if not ratelimit.allow("platform:" + addr, limit=10):
        raise HTTPException(status_code=429, detail={"code": "rate_limited", "message": "Please wait and try again."})
    try:
        u, sess = auth.password_step(db, body.email, body.password, response)
    except auth.LoginFailed:
        db.commit()
        raise HTTPException(status_code=401, detail={"code": "login_failed", "message": "Email or password not accepted."})
    sent = email_code.issue(sess, u.email)
    if sent in ("sent", "failed"):
        auth.audit(db, "mfa_email_" + sent, u)
    db.commit()
    return {"mfa_required": True, "enrolled": u.totp_enrolled}


@router.get("/mfa")
def mfa_state(found=Depends(auth.password_session)):
    u, s = found
    email = email_code.state(s, u.email)
    out = {"enrolled": u.totp_enrolled, "verified": s.mfa_verified, "email": email}
    if not u.totp_enrolled and email is None:  # see the provider route: never enrol on a password alone
        out["secret"] = auth.secret_for(u)
        out["otpauth_uri"] = auth.provisioning_uri(u)
    return out


@router.post("/mfa/verify", dependencies=[Depends(require_client_header)])
def mfa_verify(body: CodeIn, found=Depends(auth.password_session), db: Session = Depends(get_platform_db)):
    u, s = found
    ok = auth.verify_code(db, u, s, body.code)
    db.commit()
    if not ok:
        raise HTTPException(status_code=401, detail={"code": "mfa_failed", "message": "Code not accepted."})
    return {"verified": True}


@router.post("/mfa/email", dependencies=[Depends(require_client_header)])
def mfa_email(found=Depends(auth.password_session), db: Session = Depends(get_platform_db)):
    u, s = found
    result = "wait" if s.mfa_verified else email_code.issue(s, u.email)
    if result in ("sent", "failed"):
        auth.audit(db, "mfa_email_" + result, u)
    db.commit()
    return {"result": result}


@router.post("/logout", status_code=204, dependencies=[Depends(require_client_header)])
def logout(request: Request, response: Response, db: Session = Depends(get_platform_db)):
    raw = request.cookies.get(PLATFORM_COOKIE)
    if raw:
        s = db.scalar(select(PlatformSession).where(PlatformSession.token_hash == _hash_token(raw)))
        if s:
            db.delete(s)
            db.commit()
    response.delete_cookie(PLATFORM_COOKIE, path="/", httponly=True, samesite="strict")
    response.status_code = 204
    return response


@router.get("/me")
def me(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    db.commit()
    return {"name": u.display_name, "can_verify": u.can_verify, "reviewer_roles": u.reviewer_roles}


# ---- organisations --------------------------------------------------------------------
@router.get("/organisations")
def organisations(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    rows = db.scalars(select(Organisation).order_by(Organisation.name)).all()
    counts = dict(db.execute(select(Service.organisation_id, func.count()).group_by(Service.organisation_id)).all())
    db.commit()
    return [dict(id=o.id, key=o.key, service_count=counts.get(o.id, 0), name=o.name, org_type=o.org_type, status=o.status, verified_by=o.verified_by,
                 verified_at=o.verified_at, verification_source=o.verification_source) for o in rows]


def _get(db, model, id_):
    obj = db.get(model, id_)
    if obj is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return obj


@router.post("/organisations/{oid}/verify", dependencies=[Depends(require_client_header)])
def verify_org(oid: uuid.UUID, body: VerifyIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    o = _get(db, Organisation, oid)
    o.status, o.verified_by, o.verified_at, o.verification_source = "active", u.display_name, date.today(), body.source
    auth.audit(db, "verify_organisation", u, "organisation", o.id)
    db.commit()
    return {"id": o.id, "status": o.status}


@router.post("/organisations/{oid}/suspend", dependencies=[Depends(require_client_header)])
def suspend_org(oid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    o = _get(db, Organisation, oid)
    o.status = "suspended"  # its services disappear from the directory immediately (visibility is evaluated at query time)
    auth.audit(db, "suspend_organisation", u, "organisation", o.id)
    db.commit()
    return {"id": o.id, "status": o.status}


# ---- services -------------------------------------------------------------------------
@router.get("/services")
def services(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    today = date.today()
    rows = db.execute(select(Service, Organisation).join(Organisation, Organisation.id == Service.organisation_id).order_by(Service.name)).all()
    db.commit()
    return [dict(id=s.id, name=s.name, organisation=o.name, category=s.category, status=s.status,
                 verified_by=s.verifier, verified_at=s.verified_at, expires_at=s.expires_at, source=s.source,
                 hidden_reason=hidden_reason(s, o, today)) for s, o in rows]


@router.post("/services/{sid}/verify", dependencies=[Depends(require_client_header)])
def verify_service(sid: uuid.UUID, body: VerifyIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    s = _get(db, Service, sid)
    today = date.today()
    s.verifier, s.verified_at, s.expires_at, s.source = u.display_name, today, today + timedelta(days=body.valid_days), body.source
    s.checklist_completed, s.status = True, "active"
    auth.audit(db, "verify_service", u, "service", s.id)
    db.commit()
    return {"id": s.id, "status": s.status, "expires_at": s.expires_at}


@router.post("/services/{sid}/pause", dependencies=[Depends(require_client_header)])
def pause_service(sid: uuid.UUID, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    s = _get(db, Service, sid)
    s.status = "paused"
    auth.audit(db, "pause_service", u, "service", s.id)
    db.commit()
    return {"id": s.id, "status": s.status}


# ---- emergency numbers (FR-31: shown only when verified and unexpired) -----------------
@router.get("/emergency-numbers")
def emergency_numbers(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    today = date.today()
    rows = db.scalars(select(EmergencyNumber).order_by(EmergencyNumber.grp, EmergencyNumber.label)).all()
    db.commit()
    return [dict(id=r.id, label=r.label, number="(fictional)" if r.is_synthetic else r.number, group=r.grp, synthetic=r.is_synthetic,
                 verified_by=r.verifier, verified_at=r.verified_at, expires_at=r.expires_at, source=r.source,
                 shown_to_survivors=bool(r.verified_at and r.expires_at and r.expires_at >= today)) for r in rows]


@router.post("/emergency-numbers/{nid}/verify", dependencies=[Depends(require_client_header)])
def verify_number(nid: uuid.UUID, body: VerifyIn, u: PlatformUser = Depends(auth.require_verifier), db: Session = Depends(get_platform_db)):
    r = _get(db, EmergencyNumber, nid)
    today = date.today()
    r.verifier, r.verified_at, r.expires_at, r.source = u.display_name, today, today + timedelta(days=body.valid_days), body.source
    auth.audit(db, "verify_emergency_number", u, "emergency_number", r.id)
    db.commit()
    return {"id": r.id, "expires_at": r.expires_at, "note": "Re-run `python -m app.cli export-emergency` to refresh the static emergency page."}


# ---- knowledge review (distinct reviewers, specialist roles, hash-bound) ----------------
def _card_view(db: Session, c: KnowledgeCard, today: date, full: bool = False) -> dict:
    ds = list(db.scalars(select(ReviewDecision).where(ReviewDecision.card_id == c.id)))
    v = evaluate(c, ds, today)
    cur = [d for d in ds if d.content_hash == c.content_hash]
    out = dict(id=c.id, slug=c.slug, language=c.language, title=c.title, status=c.status, risk_class=c.risk_class,
               author=c.author, required_roles=sorted(required_roles(c)), servable=v.servable, reason=v.reason,
               review_expires_at=c.review_expires_at,
               current_decisions=[dict(reviewer=d.reviewer, role=d.role, decision=d.decision, on=d.decided_on) for d in cur])
    if full:
        out.update(summary=c.summary, body=[p for p in c.body.split("\n\n") if p.strip()])
    return out


@router.get("/knowledge/cards")
def cards(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    today = date.today()
    out = [_card_view(db, c, today) for c in db.scalars(select(KnowledgeCard).order_by(KnowledgeCard.title, KnowledgeCard.language))]
    db.commit()
    return out


@router.get("/knowledge/cards/{cid}")
def card(cid: uuid.UUID, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    c = _get(db, KnowledgeCard, cid)
    out = _card_view(db, c, date.today(), full=True)
    db.commit()
    return out


@router.post("/knowledge/cards/{cid}/review", dependencies=[Depends(require_client_header)])
def review(cid: uuid.UUID, body: ReviewIn, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    c = _get(db, KnowledgeCard, cid)
    if body.decision not in ("approve", "reject") or body.role not in u.reviewer_roles:
        auth.audit(db, "review_denied", u, "knowledge_card", c.id, "denied")
        db.commit()
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Not allowed for your role."})
    if u.display_name == c.author:
        auth.audit(db, "review_denied", u, "knowledge_card", c.id, "denied")
        db.commit()
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Authors cannot review their own cards."})
    # Decisions are append-only evidence (the platform role has no DELETE on this table): one
    # decision per reviewer+role on a given text. Changing your mind needs a changed card.
    again = db.scalar(select(ReviewDecision).where(ReviewDecision.card_id == c.id, ReviewDecision.reviewer == u.display_name,
                                                   ReviewDecision.role == body.role, ReviewDecision.content_hash == c.content_hash))
    if again:
        db.commit()
        raise HTTPException(status_code=409, detail={"code": "already_decided", "message": "You already recorded a decision on this text."})
    db.add(ReviewDecision(card_id=c.id, reviewer=u.display_name, role=body.role, decision=body.decision,
                          content_hash=c.content_hash, decided_on=date.today()))
    auth.audit(db, "review_" + body.decision, u, "knowledge_card", c.id)
    db.flush()
    out = _card_view(db, c, date.today())
    db.commit()
    return out


@router.post("/knowledge/cards/{cid}/activate", dependencies=[Depends(require_client_header)])
def activate(cid: uuid.UUID, body: ActivateIn, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    """Publishing requires the review gate to pass. Activating cannot bypass it."""
    c = _get(db, KnowledgeCard, cid)
    c.status, c.review_expires_at = "active", date.today() + timedelta(days=body.valid_days)
    db.flush()
    ds = list(db.scalars(select(ReviewDecision).where(ReviewDecision.card_id == c.id)))
    v = evaluate(c, ds, date.today())
    if not v.servable:
        db.rollback()
        raise HTTPException(status_code=409, detail={"code": "review_incomplete", "message": f"Not publishable: {v.reason}."})
    auth.audit(db, "activate_card", u, "knowledge_card", c.id)
    db.commit()
    return {"id": c.id, "status": "active"}


@router.post("/knowledge/cards/{cid}/retire", dependencies=[Depends(require_client_header)])
def retire(cid: uuid.UUID, u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    c = _get(db, KnowledgeCard, cid)
    c.status = "retired"  # unpublished immediately (servable is evaluated at query time)
    auth.audit(db, "retire_card", u, "knowledge_card", c.id)
    db.commit()
    return {"id": c.id, "status": "retired"}


# ---- aggregates (no referral content; every cell under K suppressed) --------------------
@router.get("/aggregates")
def aggregates(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    refs = db.execute(text("select need, status, n, suppressed from platform_referral_aggregate(:k) order by need, status"), {"k": K}).all()
    assist = db.execute(select(AssistantEvent.outcome, func.count()).group_by(AssistantEvent.outcome)).all()
    svc = db.execute(select(Service.status, func.count()).group_by(Service.status)).all()
    auth.audit(db, "view_aggregates", u)
    db.commit()
    cell = lambda n: n if n >= K else None
    return {
        "threshold": K,
        "note": f"Counts below {K} are hidden so small numbers cannot identify anyone. Administrators cannot see referral content.",
        "referrals": [dict(need=r.need, status=r.status, count=r.n, suppressed=r.suppressed) for r in refs],
        "guide_outcomes": [dict(outcome=o, count=cell(n), suppressed=n < K) for o, n in assist],
        "services_by_status": [dict(status=s, count=n) for s, n in svc],  # directory data, not personal
    }


@router.get("/audit")
def audit_trail(u: PlatformUser = Depends(auth.current_admin), db: Session = Depends(get_platform_db)):
    rows = db.scalars(select(AuditEvent).order_by(AuditEvent.at.desc()).limit(100)).all()
    db.commit()
    return [dict(at=a.at, actor_type=a.actor_type, action=a.action, target_type=a.target_type, outcome=a.outcome) for a in rows]
