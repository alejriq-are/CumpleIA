"""Autoevaluación (F2): evaluación esencial por persona y datos comerciales.

Tres tablas propias de cada persona (RLS por `profiles.auth_user_id = auth.uid()`):
- `profile_commercial_data`: celular, empresa, RUT, rubro, tamaño, aviso de finalidad y casilla
  comercial. Separada de `profiles` para que ninguna lectura general la incluya.
- `self_assessments`: una evaluación por persona y versión de catálogo.
- `self_assessment_answers`: respuesta vigente por pregunta; solo las preguntas generales
  (`applies_if = 'all'`), garantizado también en la base.
La aplicación no borra: sin permiso DELETE. El superadmin accede en F2b.
"""

from alembic import op

revision = "d4a8f1c6b973"
down_revision = "c7e1a4d9b352"
branch_labels = None
depends_on = None

OWN_PROFILE = "(SELECT id FROM profiles WHERE auth_user_id = auth.uid())"


def upgrade() -> None:
    op.execute(
        """CREATE TABLE profile_commercial_data (
        profile_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
        phone text NOT NULL CHECK (phone ~ '^\\+?[0-9]{8,15}$'),
        company_name text NOT NULL CHECK (length(company_name) BETWEEN 1 AND 200),
        rut text NOT NULL CHECK (rut ~ '^[0-9]{7,8}-[0-9K]$'),
        industry text NOT NULL CHECK (length(industry) BETWEEN 1 AND 120),
        size text NOT NULL CHECK (size IN ('micro','pequeña','mediana','grande')),
        notice_version text NOT NULL,
        notice_accepted_at timestamptz NOT NULL,
        commercial_opt_in boolean NOT NULL DEFAULT false,
        commercial_opt_in_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (commercial_opt_in = (commercial_opt_in_at IS NOT NULL)))"""
    )
    op.execute(
        """CREATE TABLE self_assessments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        catalog_version_id uuid NOT NULL
            REFERENCES assessment_catalog_versions(id) ON DELETE RESTRICT,
        status text NOT NULL DEFAULT 'borrador' CHECK (status = 'borrador'),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (profile_id, catalog_version_id),
        UNIQUE (id, catalog_version_id))"""
    )
    op.execute(
        """CREATE TABLE self_assessment_answers (
        assessment_id uuid NOT NULL,
        catalog_version_id uuid NOT NULL,
        question_id text NOT NULL,
        answer text NOT NULL CHECK (answer IN ('yes','partial','no','na')),
        note text CHECK (note IS NULL OR length(note) <= 1000),
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (assessment_id, question_id),
        FOREIGN KEY (assessment_id, catalog_version_id)
            REFERENCES self_assessments(id, catalog_version_id) ON DELETE CASCADE,
        FOREIGN KEY (catalog_version_id, question_id)
            REFERENCES assessment_catalog_questions(version_id, id) ON DELETE RESTRICT)"""
    )
    op.execute(
        """CREATE FUNCTION self_assessment_only_general() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM assessment_catalog_questions q
            WHERE q.version_id = NEW.catalog_version_id AND q.id = NEW.question_id
              AND q.applies_if = 'all'
          ) THEN
            RAISE EXCEPTION 'La autoevaluacion esencial solo admite preguntas generales';
          END IF;
          RETURN NEW;
        END $$"""
    )
    op.execute(
        "CREATE TRIGGER self_assessment_answers_general BEFORE INSERT OR UPDATE "
        "ON self_assessment_answers FOR EACH ROW "
        "EXECUTE FUNCTION self_assessment_only_general()"
    )
    for table in (
        "profile_commercial_data",
        "self_assessments",
        "self_assessment_answers",
    ):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
        op.execute(f"REVOKE ALL ON {table} FROM app_user")
        op.execute(f"GRANT SELECT, INSERT, UPDATE ON {table} TO app_user")
    op.execute(
        "CREATE POLICY commercial_data_own ON profile_commercial_data "
        f"USING (profile_id IN {OWN_PROFILE}) "
        f"WITH CHECK (profile_id IN {OWN_PROFILE})"
    )
    op.execute(
        "CREATE POLICY self_assessments_own ON self_assessments "
        f"USING (profile_id IN {OWN_PROFILE}) "
        f"WITH CHECK (profile_id IN {OWN_PROFILE})"
    )
    op.execute(
        "CREATE POLICY self_assessment_answers_own ON self_assessment_answers "
        "USING (EXISTS (SELECT 1 FROM self_assessments a WHERE a.id = assessment_id "
        f"AND a.profile_id IN {OWN_PROFILE})) "
        "WITH CHECK (EXISTS (SELECT 1 FROM self_assessments a WHERE a.id = assessment_id "
        f"AND a.profile_id IN {OWN_PROFILE}))"
    )


def downgrade() -> None:
    raise RuntimeError("Datos de personas: no se elimina automaticamente")
