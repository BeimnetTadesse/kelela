"""Provider staff authentication: password + mandatory TOTP (D6). No bypass of any kind.

A session created by the password step is `mfa_verified=False`. It may ONLY reach the MFA
endpoints and logout; every dashboard route requires `mfa_verified=True`. Login errors are
generic (no hint whether the email exists), failed attempts lock the account for a while,
and a TOTP code can be used only once.
"""
from __future__ import annotations

import hashlib
import secrets
import time
from datetime import datetime, timedelta, timezone

import pyotp
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.cookies import STAFF_COOKIE
from app.db.models import AuditEvent, StaffSession, StaffUser
from app.db.session import get_db
from app.modules.referrals import crypto
from app.modules.staff import email_code

ph = PasswordHasher()
_DUMMY = ph.hash("not-a-real-password")  # burns the same time for unknown emails
ISSUER = "KELELA (prototype)"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def hash_password(pw: str) -> str:
    return ph.hash(pw)


def new_totp_secret() -> str:
    return pyotp.random_base32()


def audit(db: Session, action: str, *, staff: StaffUser | None = None, target_type: str | None = None,
          target_id=None, outcome: str = "ok", org_id=None) -> None:
    db.add(AuditEvent(actor_type="staff", actor_id=staff.id if staff else None,
                      organisation_id=org_id or (staff.organisation_id if staff else None),
                      action=action, target_type=target_type, target_id=target_id, outcome=outcome))


def _hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


class LoginFailed(Exception):
    pass


def password_step(db: Session, email: str, password: str, response: Response) -> tuple[StaffUser, StaffSession]:
    user = db.scalar(select(StaffUser).where(StaffUser.email == email.strip().lower()))
    now = _now()
    if user is None or not user.active:
        try:
            ph.verify(_DUMMY, password)
        except Exception:
            pass
        audit(db, "login_failed", outcome="failed")
        raise LoginFailed()
    if user.locked_until and user.locked_until > now:
        audit(db, "login_locked", staff=user, outcome="denied")
        raise LoginFailed()
    try:
        ph.verify(user.password_hash, password)
    except (VerifyMismatchError, Exception):
        user.failed_attempts += 1
        if user.failed_attempts >= settings.staff_max_failed_logins:
            user.locked_until = now + timedelta(minutes=settings.staff_lockout_minutes)
            user.failed_attempts = 0
        audit(db, "login_failed", staff=user, outcome="failed")
        raise LoginFailed()
    user.failed_attempts = 0
    raw = secrets.token_urlsafe(32)
    sess = StaffSession(token_hash=_hash_token(raw), staff_id=user.id, mfa_verified=False,
                        expires_at=now + timedelta(hours=settings.staff_session_hours))
    db.add(sess)
    db.flush()
    response.set_cookie(STAFF_COOKIE, raw, max_age=settings.staff_session_hours * 3600, path="/", httponly=True,
                        samesite="strict", secure=settings.environment != "development")
    audit(db, "password_ok", staff=user)
    return user, sess


def provisioning_uri(user: StaffUser) -> str:
    return pyotp.TOTP(crypto.decrypt_text(user.totp_secret_enc)).provisioning_uri(name=user.email, issuer_name=ISSUER)


def secret_for(user: StaffUser) -> str:
    return crypto.decrypt_text(user.totp_secret_enc)


def verify_code(db: Session, user: StaffUser, sess: StaffSession, code: str) -> bool:
    """Valid code, within one 30 s step either side, never reused."""
    code = code.strip().replace(" ", "")
    if not (code.isdigit() and len(code) == 6):
        audit(db, "mfa_failed", staff=user, outcome="failed")
        return False
    if email_code.matches(sess, code):
        sess.mfa_verified = True
        audit(db, "mfa_ok_email", staff=user)
        return True
    totp = pyotp.TOTP(secret_for(user))
    now = time.time()
    for offset in (0, -1, 1):
        at = now + offset * 30
        if secrets.compare_digest(totp.at(at), code):
            step = int(at // 30)
            if user.last_totp_step is not None and step <= user.last_totp_step:
                audit(db, "mfa_replay", staff=user, outcome="denied")
                return False
            user.last_totp_step = step
            user.totp_enrolled = True
            sess.mfa_verified = True
            audit(db, "mfa_ok", staff=user)
            return True
    user.failed_attempts += 1
    if user.failed_attempts >= settings.staff_max_failed_logins:
        user.locked_until = _now() + timedelta(minutes=settings.staff_lockout_minutes)
        user.failed_attempts = 0
        db.delete(sess)  # too many wrong codes ends the half-open session
    audit(db, "mfa_failed", staff=user, outcome="failed")
    return False


def _load(db: Session, request: Request) -> tuple[StaffUser, StaffSession] | None:
    raw = request.cookies.get(STAFF_COOKIE)
    if not raw or len(raw) > 200:
        return None
    sess = db.scalar(select(StaffSession).where(StaffSession.token_hash == _hash_token(raw)))
    now = _now()
    if sess is None or sess.expires_at <= now or sess.last_seen_at < now - timedelta(minutes=settings.staff_idle_minutes):
        return None
    user = db.get(StaffUser, sess.staff_id)
    if user is None or not user.active:
        return None
    sess.last_seen_at = now
    return user, sess


UNAUTH = {"code": "unauthorised", "message": "Please sign in."}


def password_session(request: Request, db: Session = Depends(get_db)) -> tuple[StaffUser, StaffSession]:
    """Any valid staff session (including one that has not completed MFA). Used ONLY by MFA routes."""
    found = _load(db, request)
    if found is None:
        raise HTTPException(status_code=401, detail=UNAUTH)
    return found


def current_staff(request: Request, db: Session = Depends(get_db)) -> StaffUser:
    """Dashboard routes: password AND MFA completed. A password-only session is refused."""
    found = _load(db, request)
    if found is None or not found[1].mfa_verified:
        raise HTTPException(status_code=401, detail=UNAUTH)
    return found[0]
