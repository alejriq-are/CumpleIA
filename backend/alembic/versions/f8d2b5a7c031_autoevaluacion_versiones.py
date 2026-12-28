"""Autoevaluación completa (F5c): versiones registradas inmutables.

`org_self_assessment_versions` guarda una fotografía de solo agregado de la evaluación de una
organización: supuestos, respuestas, anulaciones, plan, resultados y las reglas con que se
calcularon los plazos (fecha de vigencia, fecha de la evaluación, tamaño de la empresa y política
de plazos). El servidor asigna el número y la huella; la persona que registra queda identificada.
Sin UPDATE ni DELETE para la aplicación (disparador `protect_general_eipd_version`).
Seguridad por organización: RLS por `auth_org_ids()`; registrar exige Propietario, Administrador o
Editor y suscripción activa o en gracia.
"""

from alembic import op

revision = "f8d2b5a7c031"
down_revision = "e7c4a9d2b160"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """CREATE TABLE org_self_assessment_versions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        assessment_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        version integer NOT NULL,
        created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        request_id uuid NOT NULL,
        data_kind text NOT NULL,
        note text,
        source_hash text NOT NULL,
        input_hash text NOT NULL,
        bundle_hash text NOT NULL,
        bundle jsonb NOT NULL,
        CONSTRAINT fk_org_self_assessment_version_parent
            FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE,
        CONSTRAINT fk_org_self_assessment_version_catalog
            FOREIGN KEY (assessment_id, catalog_version_id)
            REFERENCES org_self_assessments(id, catalog_version_id) ON DELETE CASCADE,
        CONSTRAINT uq_org_self_assessment_version_number UNIQUE (assessment_id, version),
        CONSTRAINT uq_org_self_assessment_version_request
            UNIQUE (organization_id, created_by, request_id),
        CONSTRAINT org_self_assessment_version_fictitious
            CHECK (version > 0 AND data_kind = 'ficticios'),
        CONSTRAINT org_self_assessment_version_note
            CHECK (note IS NULL OR (length(btrim(note)) > 0 AND length(note) <= 4000)),
        CONSTRAINT org_self_assessment_version_hashes
            CHECK (source_hash ~ '^[0-9a-f]{64}$' AND input_hash ~ '^[0-9a-f]{64}$'
                   AND bundle_hash ~ '^[0-9a-f]{64}$')
    )"""
    )
    op.execute(
        "CREATE INDEX ix_org_self_assessment_version_tenant "
        "ON org_self_assessment_versions (organization_id, assessment_id)"
    )
    op.execute("ALTER TABLE org_self_assessment_versions ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON org_self_assessment_versions FROM PUBLIC")
    op.execute("REVOKE ALL ON org_self_assessment_versions FROM app_user")
    op.execute("GRANT SELECT, INSERT ON org_self_assessment_versions TO app_user")
    op.execute(
        "CREATE POLICY tenant_read ON org_self_assessment_versions FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_org_ids()))"
    )
    op.execute(
        """CREATE POLICY tenant_register ON org_self_assessment_versions
        FOR INSERT TO app_user WITH CHECK (
          organization_id IN (SELECT auth_org_ids())
          AND created_by IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid())
          AND EXISTS (
            SELECT 1 FROM memberships m
            WHERE m.organization_id = org_self_assessment_versions.organization_id
              AND m.profile_id = org_self_assessment_versions.created_by
              AND m.role IN ('owner','admin','editor'))
          AND EXISTS (
            SELECT 1 FROM subscriptions s
            WHERE s.organization_id = org_self_assessment_versions.organization_id
              AND s.status IN ('active','grace'))
        )"""
    )
    op.execute(
        "CREATE TRIGGER immutable_org_self_assessment_version "
        "BEFORE UPDATE OR DELETE ON org_self_assessment_versions "
        "FOR EACH ROW EXECUTE FUNCTION protect_general_eipd_version()"
    )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automaticamente")
