"""Platform administrator authentication. Same rules as provider staff (password + mandatory TOTP,
generic errors, lockout, single-use codes, short sessions) but a separate table, separate cookie,
separate routes and a separate database role. A staff or survivor cookie is useless here."""
from __future__ import annotations

import secrets
import time
from datetime import datetime, timedelta, timezone

import pyotp
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.cookies import PLATFORM_COOKIE
from app.db.models import AuditEvent, PlatformSession, PlatformUser
from app.db.platform_session import get_platform_db
from app.modules.referrals import crypto
from app.modules.staff import email_code
from app.modules.staff.auth import ISSUER, _DUMMY, _hash_token, ph

UNAUTH = {"code": "unauthorised", "message": "Please sign in."}


class LoginFailed(Exception):
    pass


def _now() -> datetime:
    return datetime.now(timezone.utc)


def audit(db: Session, action: str, user: PlatformUser | None = None, target_type: str | None = None,
          target_id=None, outcome: str = "ok") -> None:
    db.add(AuditEvent(actor_type="platform", actor_id=user.id if user else None, action=action,
                      target_type=target_type, target_id=target_id, outcome=outcome))


def secret_for(u: PlatformUser) -> str:
    return crypto.decrypt_text(u.totp_secret_enc)


def provisioning_uri(u: PlatformUser) -> str:
    return pyotp.TOTP(secret_for(u)).provisioning_uri(name=u.email, issuer_name=ISSUER + " platform")


def password_step(db: Session, email: str, password: str, response: Response) -> tuple[PlatformUser, PlatformSession]:
    u = db.scalar(select(PlatformUser).where(PlatformUser.email == email.strip().lower()))
    now = _now()
    if u is None or not u.active:
        try:
            ph.verify(_DUMMY, password)
        except Exception:
            pass
        audit(db, "login_failed", outcome="failed")
        raise LoginFailed()
    if u.locked_until and u.locked_until > now:
        audit(db, "login_locked", u, outcome="denied")
        raise LoginFailed()
    try:
        ph.verify(u.password_hash, password)
    except Exception:
        u.failed_attempts += 1
        if u.failed_attempts >= settings.staff_max_failed_logins:
            u.locked_until = now + timedelta(minutes=settings.staff_lockout_minutes)
            u.failed_attempts = 0
        audit(db, "login_failed", u, outcome="failed")
        raise LoginFailed()
    u.failed_attempts = 0
    raw = secrets.token_urlsafe(32)
    sess = PlatformSession(token_hash=_hash_token(raw), platform_user_id=u.id, mfa_verified=False,
                           expires_at=now + timedelta(hours=settings.staff_session_hours))
    db.add(sess)
    db.flush()
    response.set_cookie(PLATFORM_COOKIE, raw, max_age=settings.staff_session_hours * 3600, path="/", httponly=True,
                        samesite="strict", secure=settings.environment != "development")
    audit(db, "password_ok", u)
    return u, sess


def verify_code(db: Session, u: PlatformUser, sess: PlatformSession, code: str) -> bool:
    code = code.strip().replace(" ", "")
    if not (code.isdigit() and len(code) == 6):
        audit(db, "mfa_failed", u, outcome="failed")
        return False
    if email_code.matches(sess, code):
        sess.mfa_verified = True
        audit(db, "mfa_ok_email", u)
        return True
    totp = pyotp.TOTP(secret_for(u))
    now = time.time()
    for off in (0, -1, 1):
        at = now + off * 30
        if secrets.compare_digest(totp.at(at), code):
            step = int(at // 30)
            if u.last_totp_step is not None and step <= u.last_totp_step:
                audit(db, "mfa_replay", u, outcome="denied")
                return False
            u.last_totp_step, u.totp_enrolled, sess.mfa_verified = step, True, True
            audit(db, "mfa_ok", u)
            return True
    u.failed_attempts += 1
    if u.failed_attempts >= settings.staff_max_failed_logins:
        u.locked_until = _now() + timedelta(minutes=settings.staff_lockout_minutes)
        u.failed_attempts = 0
        db.delete(sess)
    audit(db, "mfa_failed", u, outcome="failed")
    return False


def _load(db: Session, request: Request):
    raw = request.cookies.get(PLATFORM_COOKIE)
    if not raw or len(raw) > 200:
        return None
    s = db.scalar(select(PlatformSession).where(PlatformSession.token_hash == _hash_token(raw)))
    now = _now()
    if s is None or s.expires_at <= now or s.last_seen_at < now - timedelta(minutes=settings.staff_idle_minutes):
        return None
    u = db.get(PlatformUser, s.platform_user_id)
    if u is None or not u.active:
        return None
    s.last_seen_at = now
    return u, s


def password_session(request: Request, db: Session = Depends(get_platform_db)):
    f = _load(db, request)
    if f is None:
        raise HTTPException(status_code=401, detail=UNAUTH)
    return f


def current_admin(request: Request, db: Session = Depends(get_platform_db)) -> PlatformUser:
    f = _load(db, request)
    if f is None or not f[1].mfa_verified:
        raise HTTPException(status_code=401, detail=UNAUTH)
    return f[0]


def require_verifier(u: PlatformUser = Depends(current_admin)) -> PlatformUser:
    if not u.can_verify:
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Not allowed for your role."})
    return u
