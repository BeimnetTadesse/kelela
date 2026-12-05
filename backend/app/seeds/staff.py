"""Synthetic staff accounts (one per organisation that receives requests).

Passwords are random and written ONLY to backend/seed_credentials.local.txt (git-ignored).
Nothing is printed to the terminal or committed. Each account has its own TOTP secret; the
person adds it to an authenticator app on first sign-in. There is no default password and no
bypass. Re-seeding keeps existing accounts untouched.
"""
import secrets
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Organisation, StaffUser
from app.modules.referrals import crypto
from app.modules.staff.auth import hash_password, new_totp_secret

CRED_FILE = Path(__file__).resolve().parents[2] / "seed_credentials.local.txt"
ACCOUNTS = [("org-hospital", "hospital"), ("org-legal", "legal"), ("org-counselling", "counselling"), ("org-housing", "housing")]


def seed_staff(db: Session) -> list[str]:
    lines = []
    for org_key, short in ACCOUNTS:
        org = db.scalar(select(Organisation).where(Organisation.key == org_key))
        if org is None:
            continue
        email = f"staff.{short}@example.test"
        if db.scalar(select(StaffUser).where(StaffUser.email == email)):
            continue
        pw, secret = secrets.token_urlsafe(12), new_totp_secret()
        db.add(StaffUser(organisation_id=org.id, email=email, display_name=f"FICTIONAL {short.title()} staff member",
                         password_hash=hash_password(pw), totp_secret_enc=crypto.encrypt_text(secret)))
        lines.append(f"{org.name}\n  email: {email}\n  password: {pw}\n  totp_secret (add to an authenticator app): {secret}\n")
    db.commit()
    if lines:
        with CRED_FILE.open("a", encoding="utf-8") as f:
            f.write("".join(lines))
        CRED_FILE.chmod(0o600)
    return [l.splitlines()[1].split(": ")[1] for l in lines]


def seed_owner_staff(db: Session, email: str, org_key: str = "org-legal") -> bool:
    """Provider account for the person running the demo (email given on the command line, never
    stored in source). Random password and TOTP secret go only to the git-ignored credentials file."""
    email = email.strip().lower()
    org = db.scalar(select(Organisation).where(Organisation.key == org_key))
    if org is None or db.scalar(select(StaffUser).where(StaffUser.email == email)):
        return False
    pw, secret = secrets.token_urlsafe(14), new_totp_secret()
    db.add(StaffUser(organisation_id=org.id, email=email, display_name="FICTIONAL Legal Aid staff (owner demo account)",
                     password_hash=hash_password(pw), totp_secret_enc=crypto.encrypt_text(secret)))
    db.commit()
    with CRED_FILE.open("a", encoding="utf-8") as f:
        f.write(f"PROVIDER (owner demo account) {org.name}\n  email: {email}\n  password: {pw}\n  totp_secret (add to an authenticator app): {secret}\n\n")
    CRED_FILE.chmod(0o600)
    return True
