"""emergency numbers get a kind (police, ambulance, helpline, counselling) so each Get-help card shows the right contact

Revision ID: 0008
Revises: 0007
"""
import sqlalchemy as sa
from alembic import op

revision = '0008'
down_revision = '0007'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('emergency_number', sa.Column('kind', sa.String(20), nullable=True))
    op.create_check_constraint('ck_emergency_number_kind', 'emergency_number',
                               "kind IS NULL OR kind IN ('police','ambulance','helpline','counselling')")
    op.execute("update emergency_number set kind = case when key like '%police%' or key = 'demo-danger' or key like '%991%' then 'police' "
               "when key like '%ambulance%' then 'ambulance' else 'helpline' end")


def downgrade() -> None:
    op.drop_constraint('ck_emergency_number_kind', 'emergency_number')
    op.drop_column('emergency_number', 'kind')
