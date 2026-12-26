"""Habilitación para crear organización (F2b-1).

Crear una organización deja de ser autoservicio: la persona necesita una habilitación vigente que
otorga un superadmin tras validar el pago (mecanismo manual inicial; la pasarela se conecta luego).
La regla se aplica en la base de datos (política de INSERT de `organizations`) y en la API.

- `organization_creation_grants`: una fila por habilitación (vigente / consumida / revocada); a lo
  sumo una vigente por persona; solo superadmin inserta y revoca; no se borra desde la aplicación.
- `organization_creation_grant_events`: registro de solo agregado de cada cambio de estado.
- `has_organization_creation_grant()` y `consume_organization_creation_grant()` (SECURITY DEFINER).
Las invitaciones y las organizaciones ya creadas no cambian.
"""

from alembic import op

revision = "e9c2b7a4d158"
down_revision = "d4a8f1c6b973"
branch_labels = None
depends_on = None

OWN_PROFILE = "(SELECT id FROM profiles WHERE auth_user_id = auth.uid())"


def upgrade() -> None:
    op.execute(
        """CREATE TABLE organization_creation_grants (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        status text NOT NULL DEFAULT 'vigente'
            CHECK (status IN ('vigente','consumida','revocada')),
        payment_reference text NOT NULL
            CHECK (length(btrim(payment_reference)) BETWEEN 3 AND 200),
        notes text CHECK (notes IS NULL OR length(notes) <= 1000),
        granted_by uuid NOT NULL REFERENCES profiles(id),
        granted_at timestamptz NOT NULL DEFAULT now(),
        organization_id uuid REFERENCES organizations(id) ON DELETE SET NULL,
        consumed_at timestamptz,
        revoked_by uuid REFERENCES profiles(id),
        revoked_at timestamptz,
        CHECK (status <> 'consumida' OR consumed_at IS NOT NULL),
        CHECK (status <> 'revocada' OR revoked_at IS NOT NULL))"""
    )
    op.execute(
        "CREATE UNIQUE INDEX organization_creation_grants_one_active "
        "ON organization_creation_grants (profile_id) WHERE status = 'vigente'"
    )
    op.execute(
        """CREATE TABLE organization_creation_grant_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        grant_id uuid NOT NULL
            REFERENCES organization_creation_grants(id) ON DELETE CASCADE,
        from_status text,
        to_status text NOT NULL,
        actor_profile_id uuid,
        created_at timestamptz NOT NULL DEFAULT clock_timestamp())"""
    )
    op.execute(
        """CREATE FUNCTION guard_organization_creation_grant() RETURNS trigger
        LANGUAGE plpgsql AS $$
        BEGIN
          IF TG_OP = 'DELETE' THEN
            IF current_user = 'app_user' THEN
              RAISE EXCEPTION 'Las habilitaciones no se borran';
            END IF;
            RETURN OLD;
          END IF;
          -- Borrar una organizacion deja la habilitacion como historial sin organizacion.
          IF OLD.organization_id IS NOT NULL AND NEW.organization_id IS NULL
             AND (to_jsonb(NEW) - 'organization_id') = (to_jsonb(OLD) - 'organization_id') THEN
            RETURN NEW;
          END IF;
          IF OLD.status <> 'vigente' OR NEW.status NOT IN ('consumida','revocada') THEN
            RAISE EXCEPTION 'Transicion de habilitacion no permitida: % -> %',
              OLD.status, NEW.status;
          END IF;
          IF NEW.profile_id <> OLD.profile_id
             OR NEW.payment_reference <> OLD.payment_reference
             OR NEW.granted_by <> OLD.granted_by
             OR NEW.granted_at <> OLD.granted_at THEN
            RAISE EXCEPTION 'Los datos de la habilitacion no se modifican';
          END IF;
          RETURN NEW;
        END $$"""
    )
    op.execute(
        "CREATE TRIGGER organization_creation_grants_guard BEFORE UPDATE OR DELETE "
        "ON organization_creation_grants FOR EACH ROW "
        "EXECUTE FUNCTION guard_organization_creation_grant()"
    )
    op.execute(
        """CREATE FUNCTION log_organization_creation_grant_event() RETURNS trigger
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
        BEGIN
          IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN
            RETURN NEW;
          END IF;
          INSERT INTO organization_creation_grant_events
            (grant_id, from_status, to_status, actor_profile_id)
          VALUES (NEW.id,
                  CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END,
                  NEW.status,
                  (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));
          RETURN NEW;
        END $$"""
    )
    op.execute(
        "CREATE TRIGGER organization_creation_grants_log AFTER INSERT OR UPDATE "
        "ON organization_creation_grants FOR EACH ROW "
        "EXECUTE FUNCTION log_organization_creation_grant_event()"
    )
    op.execute(
        """CREATE FUNCTION protect_organization_creation_grant_event() RETURNS trigger
        LANGUAGE plpgsql AS $$
        BEGIN
          IF TG_OP = 'UPDATE' OR current_user = 'app_user' THEN
            RAISE EXCEPTION 'El registro de habilitaciones es de solo agregado';
          END IF;
          RETURN OLD;
        END $$"""
    )
    op.execute(
        "CREATE TRIGGER organization_creation_grant_events_protect BEFORE UPDATE OR DELETE "
        "ON organization_creation_grant_events FOR EACH ROW "
        "EXECUTE FUNCTION protect_organization_creation_grant_event()"
    )
    op.execute(
        """CREATE FUNCTION has_organization_creation_grant() RETURNS boolean
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
          SELECT EXISTS (
            SELECT 1 FROM organization_creation_grants g
            JOIN profiles p ON p.id = g.profile_id
            WHERE p.auth_user_id = auth.uid() AND g.status = 'vigente')
        $$"""
    )
    op.execute(
        """CREATE FUNCTION consume_organization_creation_grant(target_org uuid) RETURNS void
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
        DECLARE me uuid;
        BEGIN
          SELECT id INTO me FROM profiles WHERE auth_user_id = auth.uid();
          IF me IS NULL OR NOT EXISTS (
            SELECT 1 FROM memberships m
            WHERE m.organization_id = target_org AND m.profile_id = me AND m.role = 'owner'
          ) THEN
            RAISE EXCEPTION 'Solo el propietario de la organizacion nueva consume la habilitacion';
          END IF;
          UPDATE organization_creation_grants
             SET status = 'consumida', organization_id = target_org, consumed_at = now()
           WHERE profile_id = me AND status = 'vigente';
          IF NOT FOUND THEN
            RAISE EXCEPTION 'No hay habilitacion vigente para crear una organizacion';
          END IF;
        END $$"""
    )
    for table in ("organization_creation_grants", "organization_creation_grant_events"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
        op.execute(f"REVOKE ALL ON {table} FROM app_user")
    op.execute(
        "GRANT SELECT, INSERT, UPDATE ON organization_creation_grants TO app_user"
    )
    op.execute("GRANT SELECT ON organization_creation_grant_events TO app_user")
    op.execute(
        "CREATE POLICY grants_select ON organization_creation_grants FOR SELECT "
        f"USING (is_superadmin() OR profile_id IN {OWN_PROFILE})"
    )
    op.execute(
        "CREATE POLICY grants_insert ON organization_creation_grants FOR INSERT "
        "WITH CHECK (is_superadmin())"
    )
    op.execute(
        "CREATE POLICY grants_update ON organization_creation_grants FOR UPDATE "
        "USING (is_superadmin()) WITH CHECK (is_superadmin())"
    )
    op.execute(
        "CREATE POLICY grant_events_select ON organization_creation_grant_events "
        "FOR SELECT USING (is_superadmin())"
    )
    # La regla: crear una organización exige ser superadmin o tener una habilitación vigente.
    op.execute("DROP POLICY org_self_service_insert ON organizations")
    op.execute(
        "CREATE POLICY org_self_service_insert ON organizations FOR INSERT "
        "WITH CHECK (auth.uid() IS NOT NULL "
        "AND (is_superadmin() OR has_organization_creation_grant()))"
    )


def downgrade() -> None:
    raise RuntimeError("Habilitaciones: no se elimina automaticamente")
