"""P3: historial de cambios de datos de personas y cargo/area en la invitacion.

- `membership_events.details` (jsonb): para la accion `details_changed` guarda, por campo
  (`display_name`, `job_title`, `area`), el valor anterior y el nuevo. El rol no cambia
  (`role_after = role_before`). El historial sigue siendo de solo agregado.
- `organization_invitations.job_title` y `.area`: opcionales, con las mismas reglas que en la
  membresia. `accept_organization_invitation` los copia a la membresia al aceptar y
  `invitation_guard` los vuelve inmutables como el resto de la invitacion.
"""

import sqlalchemy as sa

from alembic import op

revision = "c4e9a1b7d052"
down_revision = "b7c3d91e5a46"
branch_labels = None
depends_on = None

OLD_ACTION_CHECK = (
    "(action = 'role_changed' AND role_after IS NOT NULL AND role_after <> role_before) "
    "OR (action = 'removed' AND role_after IS NULL)"
)
NEW_ACTION_CHECK = (
    OLD_ACTION_CHECK
    + " OR (action = 'details_changed' AND role_after = role_before AND details IS NOT NULL)"
)

NEW_GUARD = """
CREATE OR REPLACE FUNCTION public.invitation_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.organization_id IS DISTINCT FROM OLD.organization_id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.job_title IS DISTINCT FROM OLD.job_title
       OR NEW.area IS DISTINCT FROM OLD.area
       OR NEW.token_hash IS DISTINCT FROM OLD.token_hash
       OR NEW.created_by_profile_id IS DISTINCT FROM OLD.created_by_profile_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
        RAISE EXCEPTION 'invitacion_inmutable' USING ERRCODE = 'P0001';
    END IF;
    IF OLD.status <> 'pending' THEN
        RAISE EXCEPTION 'invitacion_ya_resuelta' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
END
$$
"""

OLD_GUARD = """
CREATE OR REPLACE FUNCTION public.invitation_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.organization_id IS DISTINCT FROM OLD.organization_id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.token_hash IS DISTINCT FROM OLD.token_hash
       OR NEW.created_by_profile_id IS DISTINCT FROM OLD.created_by_profile_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
        RAISE EXCEPTION 'invitacion_inmutable' USING ERRCODE = 'P0001';
    END IF;
    IF OLD.status <> 'pending' THEN
        RAISE EXCEPTION 'invitacion_ya_resuelta' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
END
$$
"""

NEW_ACCEPT = """
CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash text, p_email text)
RETURNS TABLE (organization_id uuid, role user_role)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_profile uuid;
    v_inv organization_invitations%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT id INTO v_profile FROM profiles WHERE auth_user_id = v_uid;
    IF v_profile IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT * INTO v_inv FROM organization_invitations
    WHERE token_hash = p_token_hash AND status = 'pending' AND expires_at > now()
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'invitacion_no_valida' USING ERRCODE = 'P0001';
    END IF;
    IF lower(btrim(coalesce(p_email, ''))) <> v_inv.email THEN
        RAISE EXCEPTION 'correo_no_coincide' USING ERRCODE = 'P0001';
    END IF;
    IF EXISTS (
        SELECT 1 FROM memberships m
        WHERE m.organization_id = v_inv.organization_id AND m.profile_id = v_profile
    ) THEN
        RAISE EXCEPTION 'ya_es_miembro' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO memberships (organization_id, profile_id, role, job_title, area)
    VALUES (v_inv.organization_id, v_profile, v_inv.role, v_inv.job_title, v_inv.area);
    UPDATE organization_invitations
    SET status = 'accepted', resolved_at = clock_timestamp(), resolved_by_profile_id = v_profile
    WHERE id = v_inv.id;
    RETURN QUERY SELECT v_inv.organization_id, v_inv.role;
END
$$
"""

OLD_ACCEPT = """
CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash text, p_email text)
RETURNS TABLE (organization_id uuid, role user_role)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_profile uuid;
    v_inv organization_invitations%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT id INTO v_profile FROM profiles WHERE auth_user_id = v_uid;
    IF v_profile IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT * INTO v_inv FROM organization_invitations
    WHERE token_hash = p_token_hash AND status = 'pending' AND expires_at > now()
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'invitacion_no_valida' USING ERRCODE = 'P0001';
    END IF;
    IF lower(btrim(coalesce(p_email, ''))) <> v_inv.email THEN
        RAISE EXCEPTION 'correo_no_coincide' USING ERRCODE = 'P0001';
    END IF;
    IF EXISTS (
        SELECT 1 FROM memberships m
        WHERE m.organization_id = v_inv.organization_id AND m.profile_id = v_profile
    ) THEN
        RAISE EXCEPTION 'ya_es_miembro' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO memberships (organization_id, profile_id, role)
    VALUES (v_inv.organization_id, v_profile, v_inv.role);
    UPDATE organization_invitations
    SET status = 'accepted', resolved_at = clock_timestamp(), resolved_by_profile_id = v_profile
    WHERE id = v_inv.id;
    RETURN QUERY SELECT v_inv.organization_id, v_inv.role;
END
$$
"""


def upgrade() -> None:
    op.execute("ALTER TABLE membership_events ADD COLUMN details JSONB")
    op.execute(
        "ALTER TABLE membership_events DROP CONSTRAINT ck_membership_events_action"
    )
    op.execute(
        "ALTER TABLE membership_events ADD CONSTRAINT ck_membership_events_action "
        f"CHECK ({NEW_ACTION_CHECK})"
    )
    for name in ("job_title", "area"):
        op.execute(f"ALTER TABLE organization_invitations ADD COLUMN {name} TEXT")
        op.execute(
            f"ALTER TABLE organization_invitations ADD CONSTRAINT "
            f"ck_org_invitations_{name}_clean CHECK ({name} IS NULL OR "
            f"({name} = btrim({name}) AND length({name}) BETWEEN 1 AND 120))"
        )
    op.execute(sa.text(NEW_GUARD))
    op.execute(sa.text(NEW_ACCEPT))


def downgrade() -> None:
    bind = op.get_bind()
    if bind.scalar(
        sa.text("SELECT count(*) FROM membership_events WHERE details IS NOT NULL")
    ):
        raise RuntimeError("Downgrade bloqueado: hay cambios de datos en el historial")
    op.execute(sa.text(OLD_ACCEPT))
    op.execute(sa.text(OLD_GUARD))
    for name in ("area", "job_title"):
        op.execute(
            f"ALTER TABLE organization_invitations DROP CONSTRAINT ck_org_invitations_{name}_clean"
        )
        op.execute(f"ALTER TABLE organization_invitations DROP COLUMN {name}")
    op.execute(
        "ALTER TABLE membership_events DROP CONSTRAINT ck_membership_events_action"
    )
    op.execute(
        "ALTER TABLE membership_events ADD CONSTRAINT ck_membership_events_action "
        f"CHECK ({OLD_ACTION_CHECK})"
    )
    op.execute("ALTER TABLE membership_events DROP COLUMN details")
