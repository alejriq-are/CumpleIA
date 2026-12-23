"""RAT (R4-2): funciones de decisión y decisiones de la organización sobre versiones del RAT.

Mismo modelo que Base y fundamento, con la función otorgada por actividad de tratamiento.
Solo se agregan registros. Aceptar exige que la última revisión de la versión sea favorable;
si quien decide también revisó esa versión, su función debe documentar la compatibilidad.
"""

from alembic import op

revision = "b2d9f4a6c831"
down_revision = "a1c8e5d3f729"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """ALTER TABLE treatment_reviews
        ADD CONSTRAINT uq_treatment_reviews_version UNIQUE (id, version_id)"""
    )
    op.execute(
        """CREATE TABLE treatment_decision_authorities (
        id uuid PRIMARY KEY,
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
        subject_id uuid NOT NULL REFERENCES profiles(id),
        created_by uuid NOT NULL REFERENCES profiles(id),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        sequence integer NOT NULL CHECK (sequence > 0),
        action text NOT NULL CHECK (action IN ('grant', 'revoke')),
        expires_at timestamptz,
        compatibility_reason text,
        reason text NOT NULL CHECK (length(btrim(reason)) > 0),
        reference text NOT NULL CHECK (length(btrim(reference)) > 0),
        CHECK (compatibility_reason IS NULL
          OR (action = 'grant' AND length(btrim(compatibility_reason)) > 0)),
        CHECK (action <> 'grant' OR subject_id <> created_by),
        CHECK (expires_at IS NULL OR (action = 'grant' AND expires_at > created_at)),
        UNIQUE (treatment_id, subject_id, sequence),
        UNIQUE (id, treatment_id, subject_id, organization_id),
        FOREIGN KEY (treatment_id, organization_id) REFERENCES treatments(id, organization_id)
    )"""
    )
    op.execute(
        """CREATE TABLE treatment_decisions (
        id uuid PRIMARY KEY,
        organization_id uuid NOT NULL,
        treatment_id uuid NOT NULL,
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
        FOREIGN KEY (authority_id, treatment_id, created_by, organization_id)
            REFERENCES treatment_decision_authorities(id, treatment_id, subject_id, organization_id),
        FOREIGN KEY (review_id, version_id) REFERENCES treatment_reviews(id, version_id),
        FOREIGN KEY (previous_id, version_id, previous_sequence)
            REFERENCES treatment_decisions(id, version_id, sequence),
        FOREIGN KEY (version_id, treatment_id, organization_id)
            REFERENCES treatment_versions(id, treatment_id, organization_id)
    )"""
    )
    op.execute(
        """CREATE FUNCTION validate_treatment_decision() RETURNS trigger
        LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
        DECLARE latest_faculty treatment_decision_authorities%ROWTYPE;
                document treatment_versions%ROWTYPE;
                previous_decision treatment_decisions%ROWTYPE;
                latest_review treatment_reviews%ROWTYPE;
                last_sequence integer;
        BEGIN
          PERFORM pg_advisory_xact_lock(hashtextextended(
            'cumpleia.rat.review.v1:' || NEW.organization_id || ':' || NEW.treatment_id, 0));
          IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
              AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin','editor')) THEN
            RAISE EXCEPTION 'Membresia habilitada requerida';
          END IF;
          IF TG_TABLE_NAME='treatment_decision_authorities' THEN
            IF NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.created_by AND m.role IN ('owner','admin')) OR
               NOT EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id=NEW.organization_id
                AND m.profile_id=NEW.subject_id AND m.role IN ('owner','admin','editor')) THEN
              RAISE EXCEPTION 'Administracion y destinatario habilitados requeridos';
            END IF;
            SELECT coalesce(max(sequence),0) INTO last_sequence FROM treatment_decision_authorities
              WHERE organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id
                AND subject_id=NEW.subject_id;
            IF NEW.sequence<>last_sequence+1 THEN RAISE EXCEPTION 'Secuencia de facultad obsoleta'; END IF;
          ELSE
            SELECT * INTO document FROM treatment_versions WHERE id=NEW.version_id
              AND organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id;
            IF NOT FOUND OR document.created_by=NEW.created_by THEN
              RAISE EXCEPTION 'Version no disponible o decision del autor';
            END IF;
            SELECT * INTO latest_faculty FROM treatment_decision_authorities
              WHERE organization_id=NEW.organization_id AND treatment_id=NEW.treatment_id
                AND subject_id=NEW.created_by ORDER BY sequence DESC LIMIT 1;
            IF latest_faculty.id IS NULL OR latest_faculty.id<>NEW.authority_id OR
               latest_faculty.action<>'grant' OR
               (latest_faculty.expires_at IS NOT NULL AND latest_faculty.expires_at<=clock_timestamp()) THEN
              RAISE EXCEPTION 'Facultad expresa vigente requerida';
            END IF;
            SELECT * INTO previous_decision FROM treatment_decisions
              WHERE version_id=NEW.version_id ORDER BY sequence DESC LIMIT 1;
            IF NEW.sequence<>coalesce(previous_decision.sequence,0)+1 OR
               NEW.previous_id IS DISTINCT FROM previous_decision.id THEN
              RAISE EXCEPTION 'Decision previa obsoleta';
            END IF;
            IF latest_faculty.compatibility_reason IS NULL AND EXISTS (
              SELECT 1 FROM treatment_reviews WHERE version_id=NEW.version_id
                AND organization_id=NEW.organization_id AND created_by=NEW.created_by
            ) THEN RAISE EXCEPTION 'Compatibilidad expresa requerida'; END IF;
            SELECT * INTO latest_review FROM treatment_reviews
              WHERE version_id=NEW.version_id AND organization_id=NEW.organization_id
              ORDER BY sequence DESC LIMIT 1;
            IF NEW.review_id IS DISTINCT FROM latest_review.id THEN
              RAISE EXCEPTION 'Revision previa obsoleta';
            END IF;
            IF NEW.outcome='acepta' AND latest_review.outcome IS DISTINCT FROM 'favorable' THEN
              RAISE EXCEPTION 'Revision favorable requerida';
            END IF;
          END IF;
          NEW.created_at := clock_timestamp();
          RETURN NEW;
        END $$"""
    )
    for table in ("treatment_decision_authorities", "treatment_decisions"):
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
            f"""CREATE TRIGGER validate_treatment_decision BEFORE INSERT ON {table}
            FOR EACH ROW EXECUTE FUNCTION validate_treatment_decision()"""
        )
        op.execute(
            f"""CREATE TRIGGER immutable_treatment_decision BEFORE UPDATE OR DELETE ON {table}
            FOR EACH ROW EXECUTE FUNCTION protect_general_eipd_version()"""
        )


def downgrade() -> None:
    raise RuntimeError("Historial protegido: no se elimina automáticamente")
