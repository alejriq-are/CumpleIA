"""Autoevaluación completa (F5d): revisión y decisión sobre versiones registradas.

Mismo modelo que el RAT (R4), con la función otorgada por evaluación de la organización. Las cuatro
tablas son de solo agregado (sin UPDATE ni DELETE para la aplicación) y las reglas se repiten en la
base con disparadores: nadie se otorga la función a sí mismo, quien registró la versión no la revisa
ni decide sobre ella, la función debe estar vigente, la revisión favorable y la aceptación exigen una
versión completa (sin supuestos ni preguntas aplicables pendientes) y aceptar exige que la última
revisión de esa versión sea favorable. Si quien decide también revisó, su función debe documentar la
compatibilidad.
"""

from alembic import op

revision = "c9e3a6f1d482"
down_revision = "f8d2b5a7c031"
branch_labels = None
depends_on = None

AUTH_COLUMNS = """
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        assessment_id uuid NOT NULL,
        subject_id uuid NOT NULL REFERENCES profiles(id),
        created_by uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        sequence integer NOT NULL CHECK (sequence > 0),
        action text NOT NULL CHECK (action IN ('grant', 'revoke')),
        expires_at timestamptz,
        reason text NOT NULL CHECK (length(btrim(reason)) > 0),
        reference text NOT NULL CHECK (length(btrim(reference)) > 0),
        CHECK (action <> 'grant' OR subject_id <> created_by),
        CHECK (expires_at IS NULL OR (action = 'grant' AND expires_at > created_at)),
        UNIQUE (assessment_id, subject_id, sequence),
        UNIQUE (id, assessment_id, subject_id, organization_id),
        FOREIGN KEY (assessment_id, organization_id)
            REFERENCES org_self_assessments(id, organization_id) ON DELETE CASCADE"""


def upgrade() -> None:
    op.execute(
        """ALTER TABLE org_self_assessment_versions
        ADD CONSTRAINT uq_org_self_assessment_versions_scope
        UNIQUE (id, assessment_id, organization_id)"""
    )
    op.execute(
        f"""CREATE TABLE org_self_assessment_review_authorities ({AUTH_COLUMNS}
    )"""
    )
    op.execute(
        f"""CREATE TABLE org_self_assessment_decision_authorities ({AUTH_COLUMNS},
        compatibility_reason text,
        CHECK (compatibility_reason IS NULL
          OR (action = 'grant' AND length(btrim(compatibility_reason)) > 0))
    )"""
    )
    op.execute(
        """CREATE TABLE org_self_assessment_reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        assessment_id uuid NOT NULL,
        version_id uuid NOT NULL,
        created_by uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        sequence integer NOT NULL CHECK (sequence > 0),
        previous_id uuid,
        previous_sequence integer GENERATED ALWAYS AS (sequence - 1) STORED,
        request_id uuid NOT NULL,
        authority_id uuid NOT NULL,
        input_hash text NOT NULL CHECK (input_hash ~ '^[0-9a-f]{64}$'),
        outcome text NOT NULL CHECK (outcome IN ('favorable', 'requiere_cambios', 'desfavorable')),
        reason text NOT NULL CHECK (length(btrim(reason)) > 0),
        reference text NOT NULL CHECK (length(btrim(reference)) > 0),
        observations jsonb NOT NULL CHECK (jsonb_typeof(observations) = 'array'),
        UNIQUE (version_id, sequence),
        UNIQUE (id, version_id, sequence),
        UNIQUE (id, version_id),
        UNIQUE (organization_id, created_by, request_id),
        CHECK ((sequence = 1) = (previous_id IS NULL)),
        FOREIGN KEY (authority_id, assessment_id, created_by, organization_id)
            REFERENCES org_self_assessment_review_authorities(
                id, assessment_id, subject_id, organization_id),
        FOREIGN KEY (previous_id, version_id, previous_sequence)
            REFERENCES org_self_assessment_reviews(id, version_id, sequence),
        FOREIGN KEY (version_id, assessment_id, organization_id)
            REFERENCES org_self_assessment_versions(id, assessment_id, organization_id)
            ON DELETE CASCADE
    )"""
    )
    op.execute(
        """CREATE TABLE org_self_assessment_decisions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL,
        assessment_id uuid NOT NULL,
        version_id uuid NOT NULL,
        created_by uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        sequence integer NOT NULL CHECK (sequence > 0),
        previous_id uuid,
        review_id uuid,
        previous_sequence integer GENERATED ALWAYS AS (sequence - 1) STORED,
        request_id uuid NOT NULL,
        authority_id uuid NOT NULL,
        input_hash text NOT NULL CHECK (input_hash ~ '^[0-9a-f]{64}$'),
        outcome text NOT NULL CHECK (outcome IN ('acepta', 'requiere_cambios', 'rechaza')),
        reason text NOT NULL CHECK (length(btrim(reason)) > 0),
        reference text NOT NULL CHECK (length(btrim(reference)) > 0),
        UNIQUE (version_id, sequence),
        UNIQUE (id, version_id, sequence),
        UNIQUE (organization_id, created_by, request_id),
        CHECK ((sequence = 1) = (previous_id IS NULL)),
        FOREIGN KEY (authority_id, assessment_id, created_by, organization_id)
            REFERENCES org_self_assessment_decision_authorities(
                id, assessment_id, subject_id, organization_id),
        FOREIGN KEY (review_id, version_id)
            REFERENCES org_self_assessment_reviews(id, version_id),
        FOREIGN KEY (previous_id, version_id, previous_sequence)
            REFERENCES org_self_assessment_decisions(id, version_id, sequence),
        FOREIGN KEY (version_id, assessment_id, organization_id)
            REFERENCES org_self_assessment_versions(id, assessment_id, organization_id)
            ON DELETE CASCADE
    )"""
    )
    op.execute(
        """CREATE FUNCTION validate_org_self_assessment_review() RETURNS trigger
        LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
        DECLARE latest_faculty org_self_assessment_review_authorities%ROWTYPE;
                document org_self_assessment_versions%ROWTYPE;
                previous_review org_self_assessment_reviews%ROWTYPE;
                last_sequence integer;
        BEGIN
          PERFORM pg_advisory_xact_lock(hashtextextended(
            'cumpleia.org_self_assessment.review.v1:' || NEW.organization_id || ':' || NEW.assessment_id, 0));
          IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
              AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin','editor')) THEN
            RAISE EXCEPTION 'Membresia habilitada requerida';
          END IF;
          IF TG_TABLE_NAME='org_self_assessment_review_authorities' THEN
            IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin')) OR
               NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.subject_id AND m.role IN ('owner','admin','editor')) THEN
              RAISE EXCEPTION 'Administracion y destinatario habilitados requeridos';
            END IF;
            SELECT coalesce(max(sequence),0) INTO last_sequence
              FROM org_self_assessment_review_authorities
              WHERE organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id
                AND subject_id=NEW.subject_id;
            IF NEW.sequence<>last_sequence+1 THEN RAISE EXCEPTION 'Secuencia de facultad obsoleta'; END IF;
          ELSE
            SELECT * INTO document FROM org_self_assessment_versions WHERE id=NEW.version_id
              AND organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id;
            IF NOT FOUND OR document.created_by=NEW.created_by THEN
              RAISE EXCEPTION 'Version no disponible o autorrevision';
            END IF;
            SELECT * INTO latest_faculty FROM org_self_assessment_review_authorities
              WHERE organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id
                AND subject_id=NEW.created_by ORDER BY sequence DESC LIMIT 1;
            IF latest_faculty.id IS NULL OR latest_faculty.id<>NEW.authority_id OR
               latest_faculty.action<>'grant' OR
               (latest_faculty.expires_at IS NOT NULL AND latest_faculty.expires_at<=clock_timestamp()) THEN
              RAISE EXCEPTION 'Facultad expresa vigente requerida';
            END IF;
            SELECT * INTO previous_review FROM org_self_assessment_reviews
              WHERE version_id=NEW.version_id ORDER BY sequence DESC LIMIT 1;
            IF NEW.sequence<>coalesce(previous_review.sequence,0)+1 OR
               NEW.previous_id IS DISTINCT FROM previous_review.id THEN
              RAISE EXCEPTION 'Revision previa obsoleta';
            END IF;
            IF NEW.outcome='favorable' AND (
              coalesce((document.bundle->'results'->'summary'->>'pending_flags')::int, 1) > 0
              OR coalesce((document.bundle->'results'->'summary'->>'pending_questions')::int, 1) > 0
              OR coalesce((document.bundle->'results'->'summary'->>'unanswered_applicable_questions')::int, 1) > 0
            ) THEN RAISE EXCEPTION 'Version completa requerida'; END IF;
          END IF;
          NEW.created_at := clock_timestamp();
          RETURN NEW;
        END $$"""
    )
    op.execute(
        """CREATE FUNCTION validate_org_self_assessment_decision() RETURNS trigger
        LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
        DECLARE latest_faculty org_self_assessment_decision_authorities%ROWTYPE;
                document org_self_assessment_versions%ROWTYPE;
                previous_decision org_self_assessment_decisions%ROWTYPE;
                latest_review org_self_assessment_reviews%ROWTYPE;
                last_sequence integer;
        BEGIN
          PERFORM pg_advisory_xact_lock(hashtextextended(
            'cumpleia.org_self_assessment.review.v1:' || NEW.organization_id || ':' || NEW.assessment_id, 0));
          IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
              AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin','editor')) THEN
            RAISE EXCEPTION 'Membresia habilitada requerida';
          END IF;
          IF TG_TABLE_NAME='org_self_assessment_decision_authorities' THEN
            IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin')) OR
               NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.subject_id AND m.role IN ('owner','admin','editor')) THEN
              RAISE EXCEPTION 'Administracion y destinatario habilitados requeridos';
            END IF;
            SELECT coalesce(max(sequence),0) INTO last_sequence
              FROM org_self_assessment_decision_authorities
              WHERE organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id
                AND subject_id=NEW.subject_id;
            IF NEW.sequence<>last_sequence+1 THEN RAISE EXCEPTION 'Secuencia de facultad obsoleta'; END IF;
          ELSE
            SELECT * INTO document FROM org_self_assessment_versions WHERE id=NEW.version_id
              AND organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id;
            IF NOT FOUND OR document.created_by=NEW.created_by THEN
              RAISE EXCEPTION 'Version no disponible o decision del autor';
            END IF;
            SELECT * INTO latest_faculty FROM org_self_assessment_decision_authorities
              WHERE organization_id=NEW.organization_id AND assessment_id=NEW.assessment_id
                AND subject_id=NEW.created_by ORDER BY sequence DESC LIMIT 1;
            IF latest_faculty.id IS NULL OR latest_faculty.id<>NEW.authority_id OR
               latest_faculty.action<>'grant' OR
               (latest_faculty.expires_at IS NOT NULL AND latest_faculty.expires_at<=clock_timestamp()) THEN
              RAISE EXCEPTION 'Facultad expresa vigente requerida';
            END IF;
            SELECT * INTO previous_decision FROM org_self_assessment_decisions
              WHERE version_id=NEW.version_id ORDER BY sequence DESC LIMIT 1;
            IF NEW.sequence<>coalesce(previous_decision.sequence,0)+1 OR
               NEW.previous_id IS DISTINCT FROM previous_decision.id THEN
              RAISE EXCEPTION 'Decision previa obsoleta';
            END IF;
            IF latest_faculty.compatibility_reason IS NULL AND EXISTS (
              SELECT 1 FROM org_self_assessment_reviews WHERE version_id=NEW.version_id
                AND organization_id=NEW.organization_id AND created_by=NEW.created_by
            ) THEN RAISE EXCEPTION 'Compatibilidad expresa requerida'; END IF;
            SELECT * INTO latest_review FROM org_self_assessment_reviews
              WHERE version_id=NEW.version_id AND organization_id=NEW.organization_id
              ORDER BY sequence DESC LIMIT 1;
            IF NEW.review_id IS DISTINCT FROM latest_review.id THEN
              RAISE EXCEPTION 'Revision previa obsoleta';
            END IF;
            IF NEW.outcome='acepta' AND (
              latest_review.outcome IS DISTINCT FROM 'favorable'
            ) THEN RAISE EXCEPTION 'Revision favorable requerida'; END IF;
            IF NEW.outcome='acepta' AND (
              coalesce((document.bundle->'results'->'summary'->>'pending_flags')::int, 1) > 0
              OR coalesce((document.bundle->'results'->'summary'->>'pending_questions')::int, 1) > 0
              OR coalesce((document.bundle->'results'->'summary'->>'unanswered_applicable_questions')::int, 1) > 0
            ) THEN RAISE EXCEPTION 'Version completa requerida'; END IF;
          END IF;
          NEW.created_at := clock_timestamp();
          RETURN NEW;
        END $$"""
    )
    for table, kind in (
        ("org_self_assessment_review_authorities", "review"),
        ("org_self_assessment_reviews", "review"),
        ("org_self_assessment_decision_authorities", "decision"),
        ("org_self_assessment_decisions", "decision"),
    ):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC, app_user")
        op.execute(f"GRANT SELECT, INSERT ON {table} TO app_user")
        op.execute(
            f"""CREATE POLICY tenant_write ON {table} FOR INSERT TO app_user
            WITH CHECK (
              organization_id IN (SELECT auth_org_ids())
              AND created_by IN (SELECT id FROM profiles WHERE auth_user_id=auth.uid())
              AND EXISTS (SELECT 1 FROM subscriptions s
                WHERE s.organization_id={table}.organization_id AND s.status IN ('active','grace'))
            )"""
        )
        op.execute(
            f"""CREATE POLICY tenant_read ON {table} FOR SELECT TO app_user
            USING (organization_id IN (SELECT auth_org_ids()))"""
        )
        op.execute(
            f"""CREATE TRIGGER validate_{table} BEFORE INSERT ON {table}
            FOR EACH ROW EXECUTE FUNCTION validate_org_self_assessment_{kind}()"""
        )
        op.execute(
            f"""CREATE TRIGGER immutable_{table} BEFORE UPDATE OR DELETE ON {table}
            FOR EACH ROW EXECUTE FUNCTION protect_general_eipd_version()"""
        )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automaticamente")
