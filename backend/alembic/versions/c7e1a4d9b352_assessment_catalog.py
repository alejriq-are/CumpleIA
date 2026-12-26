"""Autoevaluación (F1a): catálogo versionado, global e inmutable.

Cuatro tablas globales (sin datos por organización, sin RLS): versión del catálogo con su hash de
integridad y el catálogo completo en JSON, secciones, supuestos de aplicabilidad y preguntas.
La aplicación solo puede leer; el importador (rol de administración) inserta. Un disparador impide
modificar cualquier fila y borrar con el rol de la aplicación. No toca el cuestionario anterior.
"""

from alembic import op

revision = "c7e1a4d9b352"
down_revision = "b2d9f4a6c831"
branch_labels = None
depends_on = None

TABLES = (
    "assessment_catalog_versions",
    "assessment_catalog_sections",
    "assessment_catalog_flags",
    "assessment_catalog_questions",
)


def upgrade() -> None:
    op.execute(
        """CREATE TABLE assessment_catalog_versions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        version text NOT NULL UNIQUE,
        status text NOT NULL,
        instrument text NOT NULL,
        normative_version text NOT NULL,
        legal_effective_date date NOT NULL,
        transitory_small_business_end_exclusive date NOT NULL,
        legal_caveat text NOT NULL,
        question_count integer NOT NULL CHECK (question_count > 0),
        section_count integer NOT NULL CHECK (section_count > 0),
        source_hash text NOT NULL CHECK (source_hash ~ '^[0-9a-f]{64}$'),
        catalog_json jsonb NOT NULL,
        imported_at timestamptz NOT NULL DEFAULT clock_timestamp())"""
    )
    op.execute(
        """CREATE TABLE assessment_catalog_sections (
        version_id uuid NOT NULL REFERENCES assessment_catalog_versions(id) ON DELETE RESTRICT,
        id text NOT NULL,
        position integer NOT NULL CHECK (position > 0),
        title text NOT NULL,
        articles text NOT NULL,
        PRIMARY KEY (version_id, id),
        UNIQUE (version_id, position))"""
    )
    op.execute(
        """CREATE TABLE assessment_catalog_flags (
        version_id uuid NOT NULL REFERENCES assessment_catalog_versions(id) ON DELETE RESTRICT,
        code text NOT NULL,
        position integer NOT NULL CHECK (position > 0),
        label text NOT NULL,
        PRIMARY KEY (version_id, code),
        UNIQUE (version_id, position))"""
    )
    op.execute(
        """CREATE TABLE assessment_catalog_questions (
        version_id uuid NOT NULL,
        id text NOT NULL,
        section_id text NOT NULL,
        position integer NOT NULL CHECK (position > 0),
        article text NOT NULL,
        base_risk text NOT NULL CHECK (base_risk IN ('alto','medio','bajo')),
        applies_if text NOT NULL,
        text text NOT NULL,
        evidence text NOT NULL,
        corrective_action text NOT NULL,
        obligation_type text NOT NULL,
        interpretive_note text NOT NULL DEFAULT '',
        default_answer text NOT NULL CHECK (default_answer = 'unanswered'),
        nature text NOT NULL CHECK (nature IN
            ('obligacion_legal','obligacion_condicionada','buena_practica','compromiso_voluntario')),
        applicability_rule jsonb NOT NULL,
        default_applicability text NOT NULL,
        PRIMARY KEY (version_id, id),
        UNIQUE (version_id, position),
        FOREIGN KEY (version_id, section_id)
            REFERENCES assessment_catalog_sections(version_id, id) ON DELETE RESTRICT,
        FOREIGN KEY (version_id, applies_if)
            REFERENCES assessment_catalog_flags(version_id, code) ON DELETE RESTRICT)"""
    )
    op.execute(
        """CREATE FUNCTION protect_assessment_catalog() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          IF TG_OP = 'UPDATE' OR current_user = 'app_user' THEN
            RAISE EXCEPTION 'El catalogo de autoevaluacion es inmutable';
          END IF;
          RETURN OLD;
        END $$"""
    )
    for table in TABLES:
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
        op.execute(f"REVOKE ALL ON {table} FROM app_user")
        op.execute(f"GRANT SELECT ON {table} TO app_user")
        op.execute(
            f"CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table} "
            "FOR EACH ROW EXECUTE FUNCTION protect_assessment_catalog()"
        )


def downgrade() -> None:
    raise RuntimeError("Catalogo versionado: no se elimina automaticamente")
