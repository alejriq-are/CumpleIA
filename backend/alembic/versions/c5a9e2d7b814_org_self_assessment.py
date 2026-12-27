"""Autoevaluación completa (F4a): evaluación por organización.

Cuatro tablas por organización (RLS por `auth_org_ids()`):
- `org_self_assessments`: una evaluación por organización y versión de catálogo (borrador).
- `org_self_assessment_scope`: decisión por supuesto (aplicable / no aplicable / pendiente). «No
  aplicable» exige motivo y respaldo. Sin fila = pendiente.
- `org_self_assessment_answers`: respuesta vigente por pregunta. Las condicionadas solo se
  responden con su supuesto en «aplicable»; cambiar un supuesto no borra respuestas.
- `org_self_assessment_events`: bitácora de solo agregado (supuestos, respuestas, importación).
La aplicación no tiene DELETE en ninguna ni UPDATE en la bitácora. Un disparador exige rol
Propietario, Administrador o Editor, la persona autora y suscripción activa o en gracia. Las
tablas del nivel gratuito (por persona) no se tocan.
"""

from alembic import op

revision = "c5a9e2d7b814"
down_revision = "b4f7c2e9a105"
branch_labels = None
depends_on = None

TABLES = (
    "org_self_assessments",
    "org_self_assessment_scope",
    "org_self_assessment_answers",
    "org_self_assessment_events",
)


def upgrade() -> None:
    op.execute(
        """CREATE TABLE org_self_assessments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        catalog_version_id uuid NOT NULL
            REFERENCES assessment_catalog_versions(id) ON DELETE RESTRICT,
        status text NOT NULL DEFAULT 'borrador' CHECK (status = 'borrador'),
        created_by uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (organization_id, catalog_version_id),
        UNIQUE (id, catalog_version_id),
        UNIQUE (id, organization_id))"""
    )
    op.execute(
        """CREATE TABLE org_self_assessment_scope (
        assessment_id uuid NOT NULL,
        organization_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        flag_code text NOT NULL CHECK (flag_code <> 'all'),
        status text NOT NULL CHECK (status IN ('aplicable','no_aplicable','pendiente')),
        rationale text CHECK (rationale IS NULL OR length(rationale) <= 1000),
        source text CHECK (source IS NULL OR length(source) <= 500),
        decided_by uuid NOT NULL REFERENCES profiles(id),
        decided_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (assessment_id, flag_code),
        CHECK (status <> 'no_aplicable'
               OR (length(btrim(coalesce(rationale, ''))) > 0
                   AND length(btrim(coalesce(source, ''))) > 0)),
        FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE,
        FOREIGN KEY (assessment_id, catalog_version_id)
            REFERENCES org_self_assessments(id, catalog_version_id) ON DELETE CASCADE,
        FOREIGN KEY (catalog_version_id, flag_code)
            REFERENCES assessment_catalog_flags(version_id, code) ON DELETE RESTRICT)"""
    )
    op.execute(
        """CREATE TABLE org_self_assessment_answers (
        assessment_id uuid NOT NULL,
        organization_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        question_id text NOT NULL,
        answer text NOT NULL CHECK (answer IN ('yes','partial','no','na')),
        note text CHECK (note IS NULL OR length(note) <= 1000),
        answered_by uuid NOT NULL REFERENCES profiles(id),
        answered_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (assessment_id, question_id),
        FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE,
        FOREIGN KEY (assessment_id, catalog_version_id)
            REFERENCES org_self_assessments(id, catalog_version_id) ON DELETE CASCADE,
        FOREIGN KEY (catalog_version_id, question_id)
            REFERENCES assessment_catalog_questions(version_id, id) ON DELETE RESTRICT)"""
    )
    op.execute(
        """CREATE TABLE org_self_assessment_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        assessment_id uuid NOT NULL,
        organization_id uuid NOT NULL,
        event_type text NOT NULL CHECK (event_type IN ('supuesto','respuesta','importacion')),
        subject text NOT NULL,
        old_value jsonb,
        new_value jsonb,
        actor_id uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE)"""
    )
    op.execute(
        "CREATE UNIQUE INDEX org_self_assessment_one_import "
        "ON org_self_assessment_events (assessment_id) WHERE event_type = 'importacion'"
    )
    op.execute(
        "CREATE INDEX org_self_assessment_events_by_assessment "
        "ON org_self_assessment_events (assessment_id, created_at)"
    )
    op.execute(
        """CREATE FUNCTION guard_org_self_assessment_write() RETURNS trigger
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
        DECLARE
          actor uuid;
          question_nature text;
          question_flag text;
        BEGIN
          actor := COALESCE(
            to_jsonb(NEW)->>'created_by', to_jsonb(NEW)->>'decided_by',
            to_jsonb(NEW)->>'answered_by', to_jsonb(NEW)->>'actor_id')::uuid;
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
            IF question_nature = 'obligacion_condicionada' AND NOT EXISTS (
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
        privileges = (
            "SELECT, INSERT" if table.endswith("_events") else "SELECT, INSERT, UPDATE"
        )
        op.execute(f"GRANT {privileges} ON {table} TO app_user")
        op.execute(
            f"CREATE POLICY org_read ON {table} FOR SELECT TO app_user "
            "USING (organization_id IN (SELECT auth_org_ids()))"
        )
        op.execute(
            f"CREATE POLICY org_insert ON {table} FOR INSERT TO app_user "
            "WITH CHECK (organization_id IN (SELECT auth_org_ids()))"
        )
        if not table.endswith("_events"):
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
