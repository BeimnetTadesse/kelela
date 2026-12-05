"""A sign-in code sent by email: a second way to complete the mandatory second step, beside the
authenticator app. Shared by provider staff and platform administrators.

The code is only issued after a correct password, belongs to that one half-open session, is stored
only as a keyed hash, expires after ten minutes and works once. Wrong guesses count towards the same
lockout as wrong authenticator codes.
"""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from app.core import mailer
from app.core.config import settings

RESEND_SECONDS = 60
MAX_SENDS = 5


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _digest(sess, code: str) -> str:
    return hmac.new(settings.payload_key.encode(), f"{sess.token_hash}:{code}".encode(), hashlib.sha256).hexdigest()


def issue(sess, address: str) -> str:
    """Returns 'sent', 'wait' (too soon or too many), 'failed' or 'off' (this address gets no email)."""
    if not mailer.can_email(address):
        return "off"
    now = _now()
    if sess.email_code_sends >= MAX_SENDS or (sess.email_code_sent_at and now - sess.email_code_sent_at < timedelta(seconds=RESEND_SECONDS)):
        return "wait"
    code = f"{secrets.randbelow(1_000_000):06d}"
    sess.email_code_sends += 1
    sess.email_code_sent_at = now
    try:
        mailer.send(address, "Your sign-in code",
                    f"Your KELELA sign-in code is {code}\nIt works once and expires in {settings.email_code_minutes} minutes.\n"
                    "If you did not try to sign in, change your password.")
    except Exception:  # noqa: BLE001 - never leak provider details; the authenticator still works
        return "failed"
    sess.email_code_hash = _digest(sess, code)
    sess.email_code_expires_at = now + timedelta(minutes=settings.email_code_minutes)
    return "sent"


def matches(sess, code: str) -> bool:
    """True only once for the right, unexpired code of this session."""
    if not sess.email_code_hash or not sess.email_code_expires_at or sess.email_code_expires_at <= _now():
        return False
    if not hmac.compare_digest(sess.email_code_hash, _digest(sess, code)):
        return False
    sess.email_code_hash = None
    return True


def masked(address: str) -> str:
    name, _, domain = address.partition("@")
    return f"{name[:2]}{'•' * 4}@{domain}"


def state(sess, address: str) -> dict | None:
    """What the sign-in screen may say. None: this account has no email option."""
    if not mailer.can_email(address):
        return None
    return {"to": masked(address), "sent": bool(sess.email_code_hash)}
