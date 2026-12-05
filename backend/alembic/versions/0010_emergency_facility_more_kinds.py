"""emergency facilities can also be counselling, legal help or a safe shelter (more filters on Get help now)

Revision ID: 0010
Revises: 0009
"""
from alembic import op

revision = '0010'
down_revision = '0009'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint('ck_emergency_facility_kind', 'emergency_facility')
    op.create_check_constraint('ck_emergency_facility_kind', 'emergency_facility',
                               "kind IN ('osc','health_facility','police_unit','counselling','legal_aid','shelter')")


def downgrade() -> None:
    op.execute("delete from emergency_facility where kind in ('counselling','legal_aid','shelter')")
    op.drop_constraint('ck_emergency_facility_kind', 'emergency_facility')
    op.create_check_constraint('ck_emergency_facility_kind', 'emergency_facility',
                               "kind IN ('osc','health_facility','police_unit')")
