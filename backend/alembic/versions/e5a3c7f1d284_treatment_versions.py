"""RAT (R2): versiones registradas e inmutables de cada actividad de tratamiento.

`treatment_versions` guarda una foto completa de la actividad (campos, listas, sistemas y
proveedores) con número por actividad, motivo obligatorio y hash de integridad. La aplicación
puede leer e insertar, pero no modificar ni borrar; un disparador lo impone también en la base.
La FK a la actividad es RESTRICT: una actividad con versiones registradas no se elimina.
"""

from alembic import op

revision = "e5a3c7f1d284"
down_revision = "d8f2a6c1b497"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """CREATE TABLE treatment_versions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
        created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        request_id uuid NOT NULL,
        version integer NOT NULL,
        reason text NOT NULL,
        source_hash text NOT NULL,
        input_hash text NOT NULL,
        bundle_hash text NOT NULL,
        bundle jsonb NOT NULL,
        CONSTRAINT fk_treatment_versions_parent FOREIGN KEY (treatment_id, organization_id)
          REFERENCES treatments(id, organization_id) ON DELETE RESTRICT,
        CONSTRAINT uq_treatment_versions_number UNIQUE (treatment_id, version),
        CONSTRAINT uq_treatment_versions_request UNIQUE (organization_id, created_by, request_id),
        CONSTRAINT ck_treatment_versions_version CHECK (version > 0),
        CONSTRAINT ck_treatment_versions_reason CHECK (length(btrim(reason)) > 0),
        CONSTRAINT ck_treatment_versions_hashes CHECK (
          source_hash ~ '^[0-9a-f]{64}$' AND input_hash ~ '^[0-9a-f]{64}$'
          AND bundle_hash ~ '^[0-9a-f]{64}$')
    )"""
    )
    op.execute(
        "CREATE INDEX ix_treatment_versions_tenant "
        "ON treatment_versions (organization_id, treatment_id, version)"
    )
    op.execute("ALTER TABLE treatment_versions ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON treatment_versions FROM PUBLIC")
    op.execute("GRANT SELECT, INSERT ON treatment_versions TO app_user")
    op.execute("REVOKE UPDATE, DELETE, TRUNCATE ON treatment_versions FROM app_user")
    op.execute(
        "CREATE POLICY tenant_read ON treatment_versions FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_org_ids()))"
    )
    op.execute(
        """CREATE POLICY tenant_register ON treatment_versions FOR INSERT TO app_user WITH CHECK (
        organization_id IN (SELECT auth_org_ids())
        AND created_by IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid())
        AND EXISTS (SELECT 1 FROM memberships m
            WHERE m.organization_id = treatment_versions.organization_id
              AND m.profile_id = treatment_versions.created_by
              AND m.role IN ('owner','admin','editor'))
        AND EXISTS (SELECT 1 FROM subscriptions s
            WHERE s.organization_id = treatment_versions.organization_id
              AND s.status IN ('active','grace')))"""
    )
    op.execute(
        "CREATE TRIGGER immutable_treatment_versions BEFORE UPDATE OR DELETE "
        "ON treatment_versions FOR EACH ROW EXECUTE FUNCTION protect_general_eipd_version()"
    )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automáticamente")
