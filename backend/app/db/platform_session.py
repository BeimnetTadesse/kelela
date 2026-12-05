"""Database connection for the platform realm: a DIFFERENT Postgres role (kelal_platform).

That role has no grants on survivor_session, consent, referral_request, referral_event, staff_user
or staff_session, so even a bug or injection in a platform route cannot read referral content:
the database refuses. Aggregates come only from a SECURITY DEFINER function that returns counts.
"""
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

_url = make_url(settings.platform_database_url or settings.database_url).set(username="kelal_platform", password=None)
platform_engine = create_engine(_url, pool_pre_ping=True)
PlatformSessionLocal = sessionmaker(bind=platform_engine, autoflush=False, expire_on_commit=False)


def get_platform_db() -> Iterator[Session]:
    with PlatformSessionLocal() as db:
        yield db
