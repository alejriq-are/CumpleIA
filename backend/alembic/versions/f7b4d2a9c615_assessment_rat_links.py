"""RAT (R3): vínculo de cada evaluación con la versión registrada del RAT en que se basa.

`assessment_rat_links` es de solo agregado: cada vez que una evaluación toma su contexto del RAT
(al crearla o guardarla), se agrega una fila con la versión registrada del RAT que coincide
exactamente con ese contexto, o sin versión si el RAT tenía cambios sin registrar. La fila más
reciente de la evaluación es el vínculo vigente; las anteriores quedan como historia.
"""

from alembic import op

revision = "f7b4d2a9c615"
down_revision = "e5a3c7f1d284"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """CREATE TABLE assessment_rat_links (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
        assessment_id uuid NOT NULL,
        rat_version_id uuid REFERENCES treatment_versions(id) ON DELETE SET NULL,
        rat_version_number integer,
        rat_source_hash text NOT NULL,
        linked_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
        linked_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        CONSTRAINT fk_assessment_rat_links_assessment FOREIGN KEY (assessment_id)
          REFERENCES legal_assessments(id) ON DELETE CASCADE,
        CONSTRAINT ck_assessment_rat_links_number CHECK (
          rat_version_id IS NULL OR rat_version_number IS NOT NULL),
        CONSTRAINT ck_assessment_rat_links_hash CHECK (rat_source_hash ~ '^[0-9a-f]{64}$')
    )"""
    )
    op.execute(
        "CREATE INDEX ix_assessment_rat_links_assessment "
        "ON assessment_rat_links (organization_id, assessment_id, linked_at, id)"
    )
    op.execute("ALTER TABLE assessment_rat_links ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON assessment_rat_links FROM PUBLIC")
    op.execute("GRANT SELECT, INSERT ON assessment_rat_links TO app_user")
    op.execute("REVOKE UPDATE, DELETE, TRUNCATE ON assessment_rat_links FROM app_user")
    op.execute(
        "CREATE POLICY tenant_read ON assessment_rat_links FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_org_ids()))"
    )
    op.execute(
        "CREATE POLICY tenant_insert ON assessment_rat_links FOR INSERT TO app_user "
        "WITH CHECK (organization_id IN (SELECT auth_org_ids()) "
        "AND linked_by IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()))"
    )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automáticamente")
