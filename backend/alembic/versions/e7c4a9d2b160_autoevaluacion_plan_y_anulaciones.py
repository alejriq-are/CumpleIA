"""Autoevaluación completa (F5a): plan de remediación y anulación de aplicabilidad por pregunta.

- `org_self_assessment_question_overrides`: anulación explícita de la aplicabilidad de una
  pregunta legal (aplicable / no aplicable / automático) con motivo. Sin DELETE: volver a
  «automático» es una fila más.
- `org_self_assessment_remediation`: plan por pregunta (riesgo ajustado y motivo, responsable,
  fecha acordada y motivo, estado y referencia de respaldo en texto libre).
- La bitácora acepta los eventos `anulacion` y `plan`.
- El disparador de escritura considera la anulación al decidir si una pregunta se puede responder.
Misma seguridad por organización que F4a (RLS por `auth_org_ids()`, Propietario/Administrador/
Editor, suscripción activa o en gracia).
"""

from alembic import op

revision = "e7c4a9d2b160"
down_revision = "d6b3f8a1c902"
branch_labels = None
depends_on = None

TABLES = (
    "org_self_assessment_question_overrides",
    "org_self_assessment_remediation",
)

_FKS = """FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE,
        FOREIGN KEY (assessment_id, catalog_version_id)
            REFERENCES org_self_assessments(id, catalog_version_id) ON DELETE CASCADE,
        FOREIGN KEY (catalog_version_id, question_id)
            REFERENCES assessment_catalog_questions(version_id, id) ON DELETE RESTRICT"""


def upgrade() -> None:
    op.execute(
        "ALTER TABLE org_self_assessment_events "
        "DROP CONSTRAINT org_self_assessment_events_event_type_check"
    )
    op.execute(
        "ALTER TABLE org_self_assessment_events "
        "ADD CONSTRAINT org_self_assessment_events_event_type_check "
        "CHECK (event_type IN ('supuesto','respuesta','importacion','anulacion','plan'))"
    )
    op.execute(
        f"""CREATE TABLE org_self_assessment_question_overrides (
        assessment_id uuid NOT NULL,
        organization_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        question_id text NOT NULL,
        status text NOT NULL CHECK (status IN ('aplicable','no_aplicable','automatico')),
        rationale text CHECK (rationale IS NULL OR length(rationale) <= 1000),
        decided_by uuid NOT NULL REFERENCES profiles(id),
        decided_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (assessment_id, question_id),
        CHECK (status = 'automatico' OR length(btrim(coalesce(rationale, ''))) > 0),
        {_FKS})"""
    )
    op.execute(
        f"""CREATE TABLE org_self_assessment_remediation (
        assessment_id uuid NOT NULL,
        organization_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        question_id text NOT NULL,
        risk_adjusted text CHECK (risk_adjusted IS NULL OR risk_adjusted IN ('alto','medio','bajo')),
        risk_reason text CHECK (risk_reason IS NULL OR length(risk_reason) <= 1000),
        owner text CHECK (owner IS NULL OR length(owner) <= 200),
        agreed_due date,
        agreed_due_reason text CHECK (agreed_due_reason IS NULL OR length(agreed_due_reason) <= 1000),
        status text NOT NULL DEFAULT 'pendiente'
            CHECK (status IN ('pendiente','en_curso','hecha','descartada')),
        status_reason text CHECK (status_reason IS NULL OR length(status_reason) <= 1000),
        evidence_ref text CHECK (evidence_ref IS NULL OR length(evidence_ref) <= 500),
        updated_by uuid NOT NULL REFERENCES profiles(id),
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (assessment_id, question_id),
        CHECK (risk_adjusted IS NULL OR length(btrim(coalesce(risk_reason, ''))) > 0),
        CHECK (status <> 'descartada' OR length(btrim(coalesce(status_reason, ''))) > 0),
        {_FKS})"""
    )
    op.execute(
        """CREATE OR REPLACE FUNCTION guard_org_self_assessment_write() RETURNS trigger
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
        DECLARE
          actor uuid;
          question_nature text;
          question_flag text;
          override_status text;
        BEGIN
          actor := COALESCE(
            to_jsonb(NEW)->>'created_by', to_jsonb(NEW)->>'decided_by',
            to_jsonb(NEW)->>'answered_by', to_jsonb(NEW)->>'updated_by',
            to_jsonb(NEW)->>'actor_id')::uuid;
          IF TG_TABLE_NAME = 'org_self_assessments' AND TG_OP = 'UPDATE' THEN
            -- Otra persona del equipo actualiza la fecha de una evaluación creada por alguien
            -- más: basta con que quien escribe sea Propietario, Administrador o Editor.
            actor := (
              SELECT p.id FROM profiles p JOIN memberships m ON m.profile_id = p.id
              WHERE p.auth_user_id = auth.uid() AND m.organization_id = NEW.organization_id
                AND m.role IN ('owner','admin','editor') LIMIT 1);
          END IF;
          IF actor IS NULL OR NOT EXISTS (
            SELECT 1 FROM profiles p JOIN memberships m ON m.profile_id = p.id
            WHERE p.id = actor AND p.auth_user_id = auth.uid()
              AND m.organization_id = NEW.organization_id
              AND m.role IN ('owner','admin','editor')
          ) THEN
            RAISE EXCEPTION 'Sin permiso de edicion de la autoevaluacion en la organizacion';
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM subscriptions s
            WHERE s.organization_id = NEW.organization_id AND s.status IN ('active','grace')
          ) THEN
            RAISE EXCEPTION 'La organizacion requiere una suscripcion activa';
          END IF;
          IF TG_TABLE_NAME = 'org_self_assessment_answers' THEN
            SELECT q.nature, q.applies_if INTO question_nature, question_flag
            FROM assessment_catalog_questions q
            WHERE q.version_id = NEW.catalog_version_id AND q.id = NEW.question_id;
            SELECT o.status INTO override_status
            FROM org_self_assessment_question_overrides o
            WHERE o.assessment_id = NEW.assessment_id AND o.question_id = NEW.question_id;
            IF override_status = 'no_aplicable' THEN
              RAISE EXCEPTION 'La pregunta fue marcada como no aplicable';
            ELSIF override_status = 'aplicable' THEN
              NULL;
            ELSIF question_nature = 'obligacion_condicionada' AND NOT EXISTS (
              SELECT 1 FROM org_self_assessment_scope sc
              WHERE sc.assessment_id = NEW.assessment_id
                AND sc.flag_code = question_flag AND sc.status = 'aplicable'
            ) THEN
              RAISE EXCEPTION 'La pregunta condicionada requiere su supuesto en aplicable';
            END IF;
          END IF;
          RETURN NEW;
        END $$"""
    )
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
        op.execute(f"REVOKE ALL ON {table} FROM app_user")
        op.execute(f"GRANT SELECT, INSERT, UPDATE ON {table} TO app_user")
        op.execute(
            f"CREATE POLICY org_read ON {table} FOR SELECT TO app_user "
            "USING (organization_id IN (SELECT auth_org_ids()))"
        )
        op.execute(
            f"CREATE POLICY org_insert ON {table} FOR INSERT TO app_user "
            "WITH CHECK (organization_id IN (SELECT auth_org_ids()))"
        )
        op.execute(
            f"CREATE POLICY org_update ON {table} FOR UPDATE TO app_user "
            "USING (organization_id IN (SELECT auth_org_ids())) "
            "WITH CHECK (organization_id IN (SELECT auth_org_ids()))"
        )
        op.execute(
            f"CREATE TRIGGER guard_write BEFORE INSERT OR UPDATE ON {table} "
            "FOR EACH ROW EXECUTE FUNCTION guard_org_self_assessment_write()"
        )


def downgrade() -> None:
    raise RuntimeError("Datos de organizaciones: no se elimina automaticamente")
