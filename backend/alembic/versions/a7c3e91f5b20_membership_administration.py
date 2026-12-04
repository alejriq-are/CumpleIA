"""Administracion de miembros (R1): auditoria, proteccion del ultimo propietario y RLS.

- `membership_events`: historial de solo agregado de cambios de rol y bajas.
- `auth_manager_org_ids()`: organizaciones donde la persona autenticada es owner/admin.
- RLS de `memberships`: reemplaza `tenant_isolation_modify` (que dejaba a CUALQUIER miembro
  modificar membresias) por politicas de UPDATE/DELETE solo para owner/admin. La inserción
  inicial del propietario (`memberships_self_bootstrap_insert`) no cambia.
- Disparador `membership_guard`: en la base se imponen las reglas que la API tambien valida:
  una organizacion conserva siempre al menos un propietario, nadie cambia ni quita su propia
  membresia, el rol owner no se asigna por esta via y un admin solo gestiona editor/viewer.
  El superusuario de mantenimiento queda exento (la aplicacion usa `app_user`).
"""

import sqlalchemy as sa

from alembic import op

revision = "a7c3e91f5b20"
down_revision = "f81c5a3d9e47"
branch_labels = None
depends_on = None

GUARD_FUNCTION = """
CREATE FUNCTION public.membership_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    actor_uid uuid;
    actor_profile uuid;
    actor_role user_role;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.organization_id IS DISTINCT FROM OLD.organization_id
           OR NEW.profile_id IS DISTINCT FROM OLD.profile_id THEN
            RAISE EXCEPTION 'membresia_inmutable' USING ERRCODE = 'P0001';
        END IF;
        IF NEW.role IS NOT DISTINCT FROM OLD.role THEN
            RETURN NEW;
        END IF;
    END IF;

    -- Mantenimiento con superusuario (migraciones, soporte): exento.
    IF current_setting('is_superuser') = 'on' THEN
        IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
        RETURN NEW;
    END IF;

    -- Baja en cascada al eliminar la organizacion: no hay nada que proteger.
    IF NOT EXISTS (SELECT 1 FROM organizations WHERE id = OLD.organization_id) THEN
        IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.role = 'owner' THEN
        RAISE EXCEPTION 'propiedad_no_transferible' USING ERRCODE = 'P0001';
    END IF;

    IF OLD.role = 'owner' AND (TG_OP = 'DELETE' OR NEW.role <> 'owner') THEN
        IF NOT EXISTS (
            SELECT 1 FROM memberships
            WHERE organization_id = OLD.organization_id AND role = 'owner' AND id <> OLD.id
        ) THEN
            RAISE EXCEPTION 'ultimo_propietario' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    actor_uid := auth.uid();
    IF actor_uid IS NULL OR is_superadmin() THEN
        IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
        RETURN NEW;
    END IF;

    SELECT m.profile_id, m.role INTO actor_profile, actor_role
    FROM memberships m JOIN profiles p ON p.id = m.profile_id
    WHERE p.auth_user_id = actor_uid AND m.organization_id = OLD.organization_id;

    IF actor_profile IS NULL OR actor_role NOT IN ('owner', 'admin') THEN
        RAISE EXCEPTION 'sin_facultad_miembros' USING ERRCODE = 'P0001';
    END IF;
    IF actor_profile = OLD.profile_id THEN
        RAISE EXCEPTION 'autogestion_no_permitida' USING ERRCODE = 'P0001';
    END IF;
    IF actor_role = 'admin' THEN
        IF OLD.role NOT IN ('editor', 'viewer')
           OR (TG_OP = 'UPDATE' AND NEW.role NOT IN ('editor', 'viewer')) THEN
            RAISE EXCEPTION 'jerarquia_roles' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END
$$
"""


def upgrade():
    op.execute(
        sa.text(
            """
CREATE TABLE membership_events (
    id UUID DEFAULT gen_random_uuid() NOT NULL,
    organization_id UUID NOT NULL,
    actor_profile_id UUID NOT NULL,
    target_profile_id UUID NOT NULL,
    action TEXT NOT NULL,
    role_before user_role NOT NULL,
    role_after user_role,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT pk_membership_events PRIMARY KEY (id),
    CONSTRAINT fk_membership_events_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_membership_events_actor FOREIGN KEY (actor_profile_id) REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_membership_events_target FOREIGN KEY (target_profile_id) REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT ck_membership_events_action CHECK (
        (action = 'role_changed' AND role_after IS NOT NULL AND role_after <> role_before)
        OR (action = 'removed' AND role_after IS NULL)
    )
)
"""
        )
    )
    op.create_index(
        "ix_membership_events_org_created",
        "membership_events",
        ["organization_id", "created_at", "id"],
    )
    op.execute(
        """
        CREATE FUNCTION auth_manager_org_ids()
        RETURNS SETOF uuid
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
            SELECT m.organization_id
            FROM memberships m
            JOIN profiles p ON p.id = m.profile_id
            WHERE p.auth_user_id = auth.uid() AND m.role IN ('owner', 'admin')
        $$
        """
    )
    op.execute("GRANT EXECUTE ON FUNCTION auth_manager_org_ids() TO app_user")

    op.execute("ALTER TABLE membership_events ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON membership_events FROM PUBLIC")
    op.execute("GRANT SELECT, INSERT ON membership_events TO app_user")
    op.execute("REVOKE UPDATE, DELETE, TRUNCATE ON membership_events FROM app_user")
    op.execute(
        "CREATE POLICY manager_read ON membership_events FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_manager_org_ids()))"
    )
    op.execute(
        "CREATE POLICY manager_insert ON membership_events FOR INSERT TO app_user "
        "WITH CHECK (organization_id IN (SELECT auth_manager_org_ids()) "
        "AND actor_profile_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()))"
    )

    op.execute("DROP POLICY tenant_isolation_modify ON memberships")
    op.execute(
        "CREATE POLICY memberships_manager_update ON memberships FOR UPDATE "
        "USING (organization_id IN (SELECT auth_manager_org_ids())) "
        "WITH CHECK (organization_id IN (SELECT auth_manager_org_ids()))"
    )
    op.execute(
        "CREATE POLICY memberships_manager_delete ON memberships FOR DELETE "
        "USING (organization_id IN (SELECT auth_manager_org_ids()))"
    )

    op.execute(sa.text(GUARD_FUNCTION))
    op.execute(
        "CREATE TRIGGER membership_guard BEFORE UPDATE OR DELETE ON memberships "
        "FOR EACH ROW EXECUTE FUNCTION public.membership_guard()"
    )


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT count(*) FROM membership_events")):
        raise RuntimeError("Downgrade bloqueado: historial de membresias no vacio")
    op.execute("DROP TRIGGER membership_guard ON memberships")
    op.execute("DROP FUNCTION public.membership_guard()")
    op.execute("DROP POLICY memberships_manager_delete ON memberships")
    op.execute("DROP POLICY memberships_manager_update ON memberships")
    op.execute(
        "CREATE POLICY tenant_isolation_modify ON memberships "
        "FOR ALL USING (organization_id IN (SELECT auth_org_ids())) "
        "WITH CHECK (organization_id IN (SELECT auth_org_ids()))"
    )
    op.drop_table("membership_events")
    op.execute("DROP FUNCTION auth_manager_org_ids()")
