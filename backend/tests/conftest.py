"""Tests run against a separate PostgreSQL database (kelal_test), migrated with Alembic so the
migrations themselves are tested. Your dev database is never touched."""
import os

import psycopg
import pytest

TEST_DB = "kelal_test"
os.environ["DATABASE_URL"] = f"postgresql+psycopg://localhost/{TEST_DB}"  # before app imports
os.environ["ENVIRONMENT"] = "development"
from cryptography.fernet import Fernet  # noqa: E402

os.environ["PAYLOAD_KEY"] = Fernet.generate_key().decode()
os.environ["ENABLE_PROVIDER_SIMULATOR"] = "true"
# Tests must never send real email, whatever keys are in backend/.env.
for _name in ("RESEND_API_KEY", "KELELA_RESEND", "BREVO_API_KEY", "SMTP_HOST", "MAIL_FROM"):
    os.environ[_name] = ""
os.environ["MAIL_DEV_OUTBOX"] = "false"


def _ensure_test_db() -> None:
    with psycopg.connect("dbname=postgres", autocommit=True) as conn:
        exists = conn.execute("select 1 from pg_database where datname=%s", (TEST_DB,)).fetchone()
        if not exists:
            conn.execute(f'create database "{TEST_DB}"')


@pytest.fixture(scope="session", autouse=True)
def _migrated_db():
    _ensure_test_db()
    from alembic import command
    from alembic.config import Config

    cfg = Config("alembic.ini")
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    yield


@pytest.fixture()
def db():
    from sqlalchemy import text

    from app.db.session import SessionLocal

    with SessionLocal() as session:
        tables = session.execute(text("select tablename from pg_tables where schemaname='public' and tablename <> 'alembic_version'")).scalars().all()
        session.execute(text("truncate " + ", ".join(tables) + " cascade"))
        session.commit()
        yield session
        session.rollback()
