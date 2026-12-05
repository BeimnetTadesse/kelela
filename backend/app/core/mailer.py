"""Sends the sign-in code by email. Nothing else is ever emailed, and no survivor information goes near this.

Delivery, in order: Resend's or Brevo's web API (hosts such as Render's free plan block the SMTP ports), then SMTP,
then, only on a development machine that asked for it, a local file instead of a real email.
"""
import json
import logging
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage
from pathlib import Path

from app.core.config import settings

log = logging.getLogger("kelela.mail")
OUTBOX = Path(__file__).resolve().parents[2] / "dev_mail.local.txt"
_UNDELIVERABLE = (".test", ".example", ".invalid", ".localhost")  # reserved names: the fictional demo accounts


def _dev_outbox() -> bool:
    return settings.mail_dev_outbox and settings.environment == "development"


def can_email(address: str) -> bool:
    if address.strip().lower().endswith(_UNDELIVERABLE):
        return False
    return bool(settings.resend_api_key or (settings.mail_from and (settings.brevo_api_key or settings.smtp_host)) or _dev_outbox())


def send(to: str, subject: str, text: str) -> None:
    """Raises on failure. The message is never logged."""
    if settings.resend_api_key:
        body = {"from": f"KELELA <{settings.mail_from or 'onboarding@resend.dev'}>", "to": [to], "subject": subject, "text": text}
        req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(body).encode(),
                                     headers={"Authorization": f"Bearer {settings.resend_api_key}", "content-type": "application/json",
                                              "User-Agent": "kelela-api"})  # the default Python agent is refused
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                r.read()
        except urllib.error.HTTPError as e:
            log.warning("Resend refused the message: HTTP %s", e.code)  # status only: never the address or the code
            raise
    elif settings.mail_from and settings.brevo_api_key:
        body = {"sender": {"email": settings.mail_from, "name": "KELELA"}, "to": [{"email": to}], "subject": subject, "textContent": text}
        req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=json.dumps(body).encode(),
                                     headers={"api-key": settings.brevo_api_key, "content-type": "application/json"})
        with urllib.request.urlopen(req, timeout=10) as r:  # raises on any 4xx or 5xx
            r.read()
    elif settings.mail_from and settings.smtp_host:
        msg = EmailMessage()
        msg["From"], msg["To"], msg["Subject"] = settings.mail_from, to, subject
        msg.set_content(text)
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as s:
            s.starttls()
            if settings.smtp_user:
                s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)
    elif _dev_outbox():
        OUTBOX.touch(mode=0o600, exist_ok=True)
        with OUTBOX.open("a", encoding="utf-8") as f:
            f.write(f"To: {to}\nSubject: {subject}\n{text}\n\n")
    else:
        raise RuntimeError("email is not configured")
