"""Facultad de revision y revision favorable de infancia (politica V2); solo pruebas ficticias.

Tablas nuevas de solo agregado: la politica V1 y su historial (`eipd_child_reviews`) no se tocan.
"""

import sqlalchemy as sa

from alembic import op

revision = "f81c5a3d9e47"
down_revision = "e7638d2c904a"
branch_labels = None
depends_on = None

DDL = (
    """
CREATE TABLE eipd_child_review_authorities (
    revision INTEGER NOT NULL,
    action TEXT NOT NULL,
    faculty_reference TEXT NOT NULL,
    evidence_reference TEXT NOT NULL,
    id UUID DEFAULT gen_random_uuid() NOT NULL,
    organization_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    assessment_id UUID NOT NULL,
    actor_id UUID NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT clock_timestamp() NOT NULL,
    data_kind TEXT NOT NULL,
    CONSTRAINT pk_eipd_child_review_authorities PRIMARY KEY (id),
    CONSTRAINT fk_eipd_child_review_authorities_assessment FOREIGN KEY(assessment_id, treatment_id, organization_id) REFERENCES legal_assessments (id, treatment_id, organization_id) ON DELETE RESTRICT,
    CONSTRAINT uq_child_review_authority_revision UNIQUE (assessment_id, actor_id, revision),
    CONSTRAINT uq_child_review_authority_identity UNIQUE (id, assessment_id, treatment_id, organization_id, actor_id),
    CONSTRAINT ck_child_review_authorities_data_kind CHECK (data_kind='ficticios'),
    CONSTRAINT ck_child_review_authorities_revision CHECK (revision>0),
    CONSTRAINT ck_child_review_authorities_action CHECK (action IN ('otorgar','revocar')),
    CONSTRAINT ck_child_review_authorities_evidence CHECK (btrim(faculty_reference)<>'' AND btrim(evidence_reference)<>''),
    CONSTRAINT ck_child_review_authorities_no_self_grant CHECK (action='revocar' OR actor_id<>created_by),
    CONSTRAINT fk_child_review_authorities_actor_profiles FOREIGN KEY(actor_id) REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_child_review_authorities_created_by_profiles FOREIGN KEY(created_by) REFERENCES profiles (id) ON DELETE RESTRICT
)
""",
    """
CREATE TABLE eipd_child_reviews_v2 (
    authority_id UUID NOT NULL,
    resolution_id UUID NOT NULL,
    request_id UUID NOT NULL,
    input_hash TEXT NOT NULL,
    outcome TEXT NOT NULL,
    rationale TEXT NOT NULL,
    review_reference TEXT NOT NULL,
    policy_reference TEXT NOT NULL,
    document_hash TEXT NOT NULL,
    context_hash TEXT NOT NULL,
    child_material_hash TEXT NOT NULL,
    id UUID DEFAULT gen_random_uuid() NOT NULL,
    organization_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    assessment_id UUID NOT NULL,
    actor_id UUID NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT clock_timestamp() NOT NULL,
    data_kind TEXT NOT NULL,
    CONSTRAINT pk_eipd_child_reviews_v2 PRIMARY KEY (id),
    CONSTRAINT uq_child_review_v2_request UNIQUE (organization_id, actor_id, request_id),
    CONSTRAINT fk_child_reviews_v2_authority FOREIGN KEY(authority_id, assessment_id, treatment_id, organization_id, actor_id) REFERENCES eipd_child_review_authorities (id, assessment_id, treatment_id, organization_id, actor_id) ON DELETE RESTRICT,
    CONSTRAINT fk_child_reviews_v2_resolution FOREIGN KEY(resolution_id, assessment_id, treatment_id, organization_id, document_hash, context_hash, child_material_hash) REFERENCES eipd_child_resolutions (id, assessment_id, treatment_id, organization_id, document_hash, context_hash, child_material_hash) ON DELETE RESTRICT,
    CONSTRAINT ck_child_reviews_v2_data_kind CHECK (data_kind='ficticios'),
    CONSTRAINT ck_child_reviews_v2_outcome CHECK (outcome IN ('favorable','requiere_cambios','no_continuar')),
    CONSTRAINT ck_child_reviews_v2_actor_identity CHECK (created_by=actor_id),
    CONSTRAINT ck_child_reviews_v2_policy CHECK (policy_reference='m3-t1-infancia-revision-v2'),
    CONSTRAINT ck_child_reviews_v2_hashes CHECK (document_hash ~ '^[0-9a-f]{64}$' AND context_hash ~ '^[0-9a-f]{64}$' AND child_material_hash ~ '^[0-9a-f]{64}$' AND input_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT ck_child_reviews_v2_human CHECK (btrim(rationale)<>'' AND btrim(review_reference)<>''),
    CONSTRAINT fk_child_reviews_v2_actor_profiles FOREIGN KEY(actor_id) REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_child_reviews_v2_created_by_profiles FOREIGN KEY(created_by) REFERENCES profiles (id) ON DELETE RESTRICT
)
""",
)
TABLES = ("eipd_child_review_authorities", "eipd_child_reviews_v2")


def upgrade():
    for sql in DDL:
        op.execute(sa.text(sql))
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
        op.execute(f"GRANT SELECT,INSERT ON {table} TO app_user")
        op.execute(f"REVOKE UPDATE,DELETE,TRUNCATE ON {table} FROM app_user")
        op.execute(
            f"CREATE POLICY tenant_read ON {table} FOR SELECT TO app_user USING (organization_id IN (SELECT auth_org_ids()))"
        )
        common = f"""organization_id IN (SELECT auth_org_ids())
  AND created_by IN (SELECT id FROM profiles WHERE auth_user_id=auth.uid())
  AND EXISTS (SELECT 1 FROM subscriptions s WHERE s.organization_id={table}.organization_id AND s.status IN ('active','grace'))"""
        if table == TABLES[0]:
            check = f"""{common}
   AND EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id={table}.organization_id AND m.profile_id={table}.created_by AND m.role IN ('owner','admin'))
   AND (action='revocar' OR EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id={table}.organization_id AND m.profile_id={table}.actor_id AND m.role IN ('owner','admin','editor')))"""
        else:
            check = f"""{common} AND actor_id=created_by
   AND EXISTS (SELECT 1 FROM memberships m WHERE m.organization_id={table}.organization_id AND m.profile_id={table}.actor_id AND m.role IN ('owner','admin','editor'))
   AND EXISTS (SELECT 1 FROM eipd_child_review_authorities g WHERE g.id={table}.authority_id AND g.organization_id={table}.organization_id AND g.actor_id={table}.actor_id AND g.assessment_id={table}.assessment_id AND g.action='otorgar'
   AND NOT EXISTS (SELECT 1 FROM eipd_child_review_authorities newer WHERE newer.organization_id=g.organization_id AND newer.assessment_id=g.assessment_id AND newer.actor_id=g.actor_id AND newer.revision>g.revision))
   AND EXISTS (SELECT 1 FROM eipd_child_resolutions r WHERE r.id={table}.resolution_id AND r.organization_id={table}.organization_id AND r.created_by<>{table}.created_by)
   AND EXISTS (SELECT 1 FROM legal_assessments a WHERE a.id={table}.assessment_id AND a.organization_id={table}.organization_id AND a.status='borrador')"""
        op.execute(
            f"CREATE POLICY tenant_insert ON {table} FOR INSERT TO app_user WITH CHECK ({check})"
        )
        op.execute(
            f"CREATE TRIGGER immutable_child_review_v2_history BEFORE UPDATE OR DELETE ON {table} FOR EACH ROW EXECUTE FUNCTION public.protect_eipd_child_history()"
        )
        op.create_index(
            f"ix_{table}_history",
            table,
            ["organization_id", "assessment_id", "created_at", "id"],
        )


def downgrade():
    if any(
        op.get_bind().scalar(sa.text("SELECT count(*) FROM " + table))
        for table in TABLES
    ):
        raise RuntimeError(
            "Downgrade bloqueado: historial de revision infancia no vacio"
        )
    for table in reversed(TABLES):
        op.drop_table(table)
