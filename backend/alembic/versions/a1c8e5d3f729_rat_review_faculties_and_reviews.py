"""RAT (R4-1): funciones de revisión y revisiones de las versiones registradas del RAT.

Mismo modelo que Base y fundamento, pero la función se otorga por actividad de tratamiento
(no por evaluación). Las tablas son de solo agregado; las reglas de separación (nadie se otorga
la función a sí mismo, no se revisa una versión registrada por uno mismo, función vigente) se
imponen también con un disparador en la base.
"""

from alembic import op

revision = "a1c8e5d3f729"
down_revision = "f7b4d2a9c615"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """ALTER TABLE treatment_versions
        ADD CONSTRAINT uq_treatment_versions_scope UNIQUE (id, treatment_id, organization_id)"""
    )
    op.execute(
        """CREATE TABLE treatment_review_authorities (
        id uuid PRIMARY KEY,
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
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
        UNIQUE (treatment_id, subject_id, sequence),
        UNIQUE (id, treatment_id, subject_id, organization_id),
        FOREIGN KEY (treatment_id, organization_id) REFERENCES treatments(id, organization_id)
    )"""
    )
    op.execute(
        """CREATE TABLE treatment_reviews (
        id uuid PRIMARY KEY,
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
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
        UNIQUE (organization_id, created_by, request_id),
        CHECK ((sequence = 1) = (previous_id IS NULL)),
        FOREIGN KEY (authority_id, treatment_id, created_by, organization_id)
            REFERENCES treatment_review_authorities(id, treatment_id, subject_id, organization_id),
        FOREIGN KEY (previous_id, version_id, previous_sequence)
            REFERENCES treatment_reviews(id, version_id, sequence),
        FOREIGN KEY (version_id, treatment_id, organization_id)
            REFERENCES treatment_versions(id, treatment_id, organization_id)
    )"""
    )
    op.execute(
        """CREATE FUNCTION validate_treatment_review() RETURNS trigger
        LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
        DECLARE latest_faculty treatment_review_authorities%ROWTYPE;
                document treatment_versions%ROWTYPE;
                previous_review treatment_reviews%ROWTYPE;
                last_sequence integer;
        BEGIN
          PERFORM pg_advisory_xact_lock(hashtextextended(
            'cumpleia.rat.review.v1:' || NEW.organization_id || ':' || NEW.treatment_id, 0));
          IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
              AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin','editor')) THEN
            RAISE EXCEPTION 'Membresia habilitada requerida';
          END IF;
          IF TG_TABLE_NAME='treatment_review_authorities' THEN
            IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin')) OR
               NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.subject_id AND m.role IN ('owner','admin','editor')) THEN
              RAISE EXCEPTION 'Administracion y destinatario habilitados requeridos';
            END IF;
            SELECT coalesce(max(sequence),0) INTO last_sequence FROM treatment_review_authorities
              WHERE organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id
                AND subject_id=NEW.subject_id;
            IF NEW.sequence<>last_sequence+1 THEN RAISE EXCEPTION 'Secuencia de facultad obsoleta'; END IF;
          ELSE
            SELECT * INTO document FROM treatment_versions WHERE id=NEW.version_id
              AND organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id;
            IF NOT FOUND OR document.created_by=NEW.created_by THEN
              RAISE EXCEPTION 'Version no disponible o autorrevision';
            END IF;
            SELECT * INTO latest_faculty FROM treatment_review_authorities
              WHERE organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id
                AND subject_id=NEW.created_by ORDER BY sequence DESC LIMIT 1;
            IF latest_faculty.id IS NULL OR latest_faculty.id<>NEW.authority_id OR
               latest_faculty.action<>'grant' OR
               (latest_faculty.expires_at IS NOT NULL AND latest_faculty.expires_at<=clock_timestamp()) THEN
              RAISE EXCEPTION 'Facultad expresa vigente requerida';
            END IF;
            SELECT * INTO previous_review FROM treatment_reviews
              WHERE version_id=NEW.version_id ORDER BY sequence DESC LIMIT 1;
            IF NEW.sequence<>coalesce(previous_review.sequence,0)+1 OR
               NEW.previous_id IS DISTINCT FROM previous_review.id THEN
              RAISE EXCEPTION 'Revision previa obsoleta';
            END IF;
          END IF;
          NEW.created_at := clock_timestamp();
          RETURN NEW;
        END $$"""
    )
    for table in ("treatment_review_authorities", "treatment_reviews"):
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
            f"""CREATE TRIGGER validate_treatment_review BEFORE INSERT ON {table}
            FOR EACH ROW EXECUTE FUNCTION validate_treatment_review()"""
        )
        op.execute(
            f"""CREATE TRIGGER immutable_treatment_review BEFORE UPDATE OR DELETE ON {table}
            FOR EACH ROW EXECUTE FUNCTION protect_general_eipd_version()"""
        )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automáticamente")
