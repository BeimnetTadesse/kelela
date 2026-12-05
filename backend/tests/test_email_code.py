"""Emailed sign-in code: a second option for the second step, never a way around it."""
import json
import re
import urllib.request
from datetime import datetime, timedelta, timezone

import pyotp
import pytest

from app.core import mailer
from app.core.config import settings
from app.db.models import PlatformUser, StaffSession
from app.modules.knowledge import ratelimit
from app.modules.rag import gemini
from app.modules.referrals import crypto
from app.modules.staff import email_code
from app.modules.staff.auth import hash_password
from tests.test_referrals import H, new_client
from tests.test_staff import PW, env, login, make_staff  # noqa: F401 - env is a fixture

ADDRESS = "someone@kelela-mail-check.org"


@pytest.fixture
def mail(monkeypatch):
    ratelimit.reset()
    sent = []
    monkeypatch.setattr(mailer, "can_email", lambda a: a == ADDRESS)
    monkeypatch.setattr(mailer, "send", lambda to, subject, text: sent.append((to, text)))
    return sent


def test_reserved_addresses_are_never_emailed(monkeypatch):
    monkeypatch.setattr(settings, "mail_from", "x@y.org")
    monkeypatch.setattr(settings, "brevo_api_key", "k")
    assert not mailer.can_email("staff.legal@example.test")
    assert mailer.can_email(ADDRESS)


def test_code_is_single_use_expires_and_is_not_stored_in_clear(monkeypatch, mail):
    sess = StaffSession(token_hash="a" * 64, email_code_sends=0)
    assert email_code.issue(sess, ADDRESS) == "sent"
    code = re.search(r"\b\d{6}\b", mail[-1][1]).group(0)
    assert code not in sess.email_code_hash
    assert email_code.issue(sess, ADDRESS) == "wait"  # no flooding
    assert not email_code.matches(sess, "000000" if code != "000000" else "111111")
    assert email_code.matches(sess, code)
    assert not email_code.matches(sess, code)
    sess.email_code_sent_at -= timedelta(minutes=2)
    assert email_code.issue(sess, ADDRESS) == "sent"
    sess.email_code_expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    assert not email_code.matches(sess, re.search(r"\b\d{6}\b", mail[-1][1]).group(0))


def test_send_failure_leaves_no_usable_code(monkeypatch):
    def boom(*_):
        raise OSError("down")
    monkeypatch.setattr(mailer, "can_email", lambda a: True)
    monkeypatch.setattr(mailer, "send", boom)
    sess = StaffSession(token_hash="b" * 64, email_code_sends=0)
    assert email_code.issue(sess, ADDRESS) == "failed" and sess.email_code_hash is None


def test_provider_signs_in_with_the_emailed_code_and_sees_no_authenticator_secret(env, mail):
    make_staff(env, "org-legal", ADDRESS)
    c = new_client()
    assert login(c, ADDRESS).status_code == 200
    state = c.get("/api/v1/staff/mfa").json()
    assert state["email"]["sent"] and ADDRESS not in state["email"]["to"] and "secret" not in state
    assert c.get("/api/v1/staff/me").status_code == 401  # password alone still opens nothing
    code = re.search(r"\b\d{6}\b", mail[-1][1]).group(0)
    assert c.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 200
    assert c.get("/api/v1/staff/me").status_code == 200


def test_a_code_works_only_in_the_session_that_asked_for_it(env, mail):
    make_staff(env, "org-legal", ADDRESS)
    first, second = new_client(), new_client()
    login(first, ADDRESS)
    code = re.search(r"\b\d{6}\b", mail[-1][1]).group(0)
    login(second, ADDRESS)
    if code != re.search(r"\b\d{6}\b", mail[-1][1]).group(0):
        assert second.post("/api/v1/staff/mfa/verify", json={"code": code}, headers=H).status_code == 401


def test_platform_admin_signs_in_with_the_emailed_code(env, mail):
    env.add(PlatformUser(email=ADDRESS, display_name="FICTIONAL admin", password_hash=hash_password(PW),
                         totp_secret_enc=crypto.encrypt_text(pyotp.random_base32()), can_verify=True, reviewer_roles=[]))
    env.commit()
    c = new_client()
    assert c.post("/api/v1/platform/login", json={"email": ADDRESS, "password": PW}, headers=H).status_code == 200
    assert "secret" not in c.get("/api/v1/platform/mfa").json()
    assert c.get("/api/v1/platform/me").status_code == 401
    code = re.search(r"\b\d{6}\b", mail[-1][1]).group(0)
    assert c.post("/api/v1/platform/mfa/verify", json={"code": code}, headers=H).status_code == 200
    assert c.get("/api/v1/platform/me").status_code == 200


def test_speech_endpoint_returns_audio_and_needs_the_client_header(db, monkeypatch):
    ratelimit.reset()
    monkeypatch.setattr(gemini, "speak", lambda text: b"RIFFfake")
    c = new_client()
    r = c.post("/api/v1/assistant/speech", json={"text": "ሰላም"}, headers=H)
    assert r.status_code == 200 and r.content == b"RIFFfake" and r.headers["content-type"] == "audio/wav"
    assert c.post("/api/v1/assistant/speech", json={"text": "x" * 3001}, headers=H).status_code == 422
    assert c.post("/api/v1/assistant/speech", json={"text": "hi"}).status_code >= 400


def test_resend_is_called_with_the_key_and_the_test_sender(monkeypatch):
    assert settings.resend_api_key == ""  # the real key in .env is switched off for tests
    seen = {}

    class Reply:
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def read(self): return b"{}"

    def fake(req, timeout):
        seen.update(url=req.full_url, auth=req.get_header("Authorization"), body=json.loads(req.data))
        return Reply()

    monkeypatch.setattr(settings, "resend_api_key", "test-key")
    monkeypatch.setattr(urllib.request, "urlopen", fake)
    mailer.send(ADDRESS, "s", "t")
    assert seen["url"] == "https://api.resend.com/emails" and seen["auth"] == "Bearer test-key"
    assert seen["body"]["to"] == [ADDRESS] and "onboarding@resend.dev" in seen["body"]["from"]
