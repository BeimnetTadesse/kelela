"""Survivor session token (D3). Opaque, high-entropy, only the hash is stored, raw value lives
only in an HttpOnly SameSite=Strict cookie. Never in a URL or localStorage."""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.cookies import SURVIVOR_COOKIE
from app.db.models import SurvivorSession


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def current_session(db: Session, request: Request) -> SurvivorSession | None:
    raw = request.cookies.get(SURVIVOR_COOKIE)
    if not raw or len(raw) > 200:
        return None
    s = db.scalar(select(SurvivorSession).where(SurvivorSession.token_hash == hash_token(raw)))
    if s is None or s.expires_at <= datetime.now(timezone.utc):
        return None
    return s


def create_session(db: Session, response: Response) -> SurvivorSession:
    raw = secrets.token_urlsafe(32)  # 256 bits
    max_age = settings.survivor_session_hours * 3600
    s = SurvivorSession(token_hash=hash_token(raw), expires_at=datetime.now(timezone.utc) + timedelta(seconds=max_age))
    db.add(s)
    db.flush()
    response.set_cookie(SURVIVOR_COOKIE, raw, max_age=max_age, path="/", httponly=True,
                        samesite="strict", secure=settings.environment != "development")
    return s
