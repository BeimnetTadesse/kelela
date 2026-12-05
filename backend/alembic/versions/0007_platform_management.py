"""platform management: staff accounts through narrow functions, region edits

Revision ID: 0007
Revises: 0006
"""
from alembic import op

revision = '0007'
down_revision = '0006'
branch_labels = None
depends_on = None

FUNCS = [
    "platform_staff_list()",
    "platform_staff_create(uuid, text, text, text, bytea)",
    "platform_staff_set_active(uuid, boolean)",
    "platform_staff_unlock(uuid)",
    "platform_staff_reset(uuid, text, bytea)",
]


def upgrade() -> None:
    # Editing a service's regions replaces its rows. Directory data only.
    op.execute("GRANT DELETE ON service_region TO kelal_platform")

    # The platform role still has NO table privileges on staff_user / staff_session. Account
    # management goes only through these functions, which never return a password hash or an
    # authenticator secret and never touch referral tables.
    op.execute("""
    CREATE OR REPLACE FUNCTION platform_staff_list()
    RETURNS TABLE(id uuid, organisation_id uuid, email text, display_name text, active boolean, totp_enrolled boolean, locked boolean)
    LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
      SELECT s.id, s.organisation_id, s.email::text, s.display_name::text, s.active, s.totp_enrolled,
             (s.locked_until IS NOT NULL AND s.locked_until > now())
      FROM staff_user s ORDER BY s.email
    $$;
    """)
    op.execute("""
    CREATE OR REPLACE FUNCTION platform_staff_create(org uuid, p_email text, p_name text, p_hash text, p_totp bytea)
    RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
    DECLARE new_id uuid := gen_random_uuid();
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM organisation WHERE organisation.id = org) THEN
        RAISE EXCEPTION 'organisation_not_found';
      END IF;
      INSERT INTO staff_user (id, organisation_id, email, display_name, password_hash, totp_secret_enc,
                              totp_enrolled, failed_attempts, active, is_synthetic)
      VALUES (new_id, org, lower(p_email), p_name, p_hash, p_totp, false, 0, true, true);
      RETURN new_id;
    END $$;
    """)
    op.execute("""
    CREATE OR REPLACE FUNCTION platform_staff_set_active(sid uuid, on_off boolean)
    RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
    BEGIN
      UPDATE staff_user SET active = on_off WHERE id = sid;
      IF NOT FOUND THEN RETURN false; END IF;
      IF NOT on_off THEN DELETE FROM staff_session WHERE staff_id = sid; END IF;  -- sign out at once
      RETURN true;
    END $$;
    """)
    op.execute("""
    CREATE OR REPLACE FUNCTION platform_staff_unlock(sid uuid)
    RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
    BEGIN
      UPDATE staff_user SET failed_attempts = 0, locked_until = NULL WHERE id = sid;
      RETURN FOUND;
    END $$;
    """)
    op.execute("""
    CREATE OR REPLACE FUNCTION platform_staff_reset(sid uuid, p_hash text, p_totp bytea)
    RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
    BEGIN
      UPDATE staff_user SET password_hash = p_hash, totp_secret_enc = p_totp, totp_enrolled = false,
                            last_totp_step = NULL, failed_attempts = 0, locked_until = NULL WHERE id = sid;
      IF NOT FOUND THEN RETURN false; END IF;
      DELETE FROM staff_session WHERE staff_id = sid;
      RETURN true;
    END $$;
    """)
    for f in FUNCS:
        op.execute(f"REVOKE ALL ON FUNCTION {f} FROM PUBLIC")
        op.execute(f"GRANT EXECUTE ON FUNCTION {f} TO kelal_platform")


def downgrade() -> None:
    for f in FUNCS:
        op.execute(f"DROP FUNCTION IF EXISTS {f}")
    op.execute("REVOKE DELETE ON service_region FROM kelal_platform")
