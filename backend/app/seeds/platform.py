"""Synthetic platform accounts: one verifier and one reviewer per expert role. Random passwords
and TOTP secrets go ONLY to backend/seed_credentials.local.txt (git-ignored); nothing is printed."""
import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import PlatformUser
from app.modules.referrals import crypto
from app.modules.staff.auth import hash_password, new_totp_secret
from app.seeds.staff import CRED_FILE

ACCOUNTS = [
    ("verifier", "FICTIONAL Platform verifier", True, []),
    ("gbv", "FICTIONAL Reviewer A (GBV practitioner)", False, ["gbv_practitioner"]),
    ("clinician", "FICTIONAL Reviewer B (clinician)", False, ["clinician"]),
    ("lawyer", "FICTIONAL Reviewer C (lawyer)", False, ["lawyer"]),
    ("native", "FICTIONAL Reviewer D (native speaker)", False, ["native_speaker"]),
]


def seed_platform(db: Session) -> int:
    lines = []
    for short, name, can_verify, roles in ACCOUNTS:
        email = f"platform.{short}@example.test"
        if db.scalar(select(PlatformUser).where(PlatformUser.email == email)):
            continue
        pw, secret = secrets.token_urlsafe(12), new_totp_secret()
        db.add(PlatformUser(email=email, display_name=name, password_hash=hash_password(pw),
                            totp_secret_enc=crypto.encrypt_text(secret), can_verify=can_verify, reviewer_roles=roles))
        lines.append(f"PLATFORM {name}\n  email: {email}\n  password: {pw}\n  totp_secret (add to an authenticator app): {secret}\n")
    db.commit()
    if lines:
        with CRED_FILE.open("a", encoding="utf-8") as f:
            f.write("".join(lines))
        CRED_FILE.chmod(0o600)
    return len(lines)


def seed_owner_platform(db: Session, email: str) -> bool:
    """Platform administrator for the person running the demo. Separate table, cookie and DB role
    from the provider account even if the email is the same. Verifier plus ONE reviewer role, so the
    knowledge review gate (distinct reviewers, several roles) still needs other people."""
    email = email.strip().lower()
    if db.scalar(select(PlatformUser).where(PlatformUser.email == email)):
        return False
    pw, secret = secrets.token_urlsafe(14), new_totp_secret()
    db.add(PlatformUser(email=email, display_name="FICTIONAL Platform administrator (owner demo account)",
                        password_hash=hash_password(pw), totp_secret_enc=crypto.encrypt_text(secret),
                        can_verify=True, reviewer_roles=["gbv_practitioner"]))
    db.commit()
    with CRED_FILE.open("a", encoding="utf-8") as f:
        f.write(f"PLATFORM (owner demo account)\n  email: {email}\n  password: {pw}\n  totp_secret (add to an authenticator app): {secret}\n\n")
    CRED_FILE.chmod(0o600)
    return True
