"""emergency facilities get an optional map position (lat, lon) for the Get-help nearby map

Revision ID: 0009
Revises: 0008
"""
import sqlalchemy as sa
from alembic import op

revision = '0009'
down_revision = '0008'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('emergency_facility', sa.Column('lat', sa.Float(), nullable=True))
    op.add_column('emergency_facility', sa.Column('lon', sa.Float(), nullable=True))
    op.create_check_constraint('ck_emergency_facility_position_pair', 'emergency_facility', '(lat IS NULL) = (lon IS NULL)')
    op.create_check_constraint('ck_emergency_facility_position_range', 'emergency_facility',
                               'lat IS NULL OR (lat BETWEEN -90 AND 90 AND lon BETWEEN -180 AND 180)')


def downgrade() -> None:
    op.drop_constraint('ck_emergency_facility_position_range', 'emergency_facility')
    op.drop_constraint('ck_emergency_facility_position_pair', 'emergency_facility')
    op.drop_column('emergency_facility', 'lon')
    op.drop_column('emergency_facility', 'lat')
