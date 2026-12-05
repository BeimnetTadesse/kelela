"""Emailed sign-in code, held on the half-open session as a keyed hash.

Revision ID: 0012
Revises: 0011
"""
import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None
TABLES = ("staff_session", "platform_session")


def upgrade() -> None:
    for t in TABLES:
        op.add_column(t, sa.Column("email_code_hash", sa.String(64)))
        op.add_column(t, sa.Column("email_code_expires_at", sa.DateTime(timezone=True)))
        op.add_column(t, sa.Column("email_code_sent_at", sa.DateTime(timezone=True)))
        op.add_column(t, sa.Column("email_code_sends", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    for t in TABLES:
        for c in ("email_code_sends", "email_code_sent_at", "email_code_expires_at", "email_code_hash"):
            op.drop_column(t, c)
