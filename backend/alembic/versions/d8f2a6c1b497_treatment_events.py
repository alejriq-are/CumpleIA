"""RAT (R1): historial automático de cambios de cada actividad de tratamiento.

`treatment_events` es de solo agregado: la aplicación puede leer e insertar, pero no
modificar ni borrar filas. Cada fila describe un cambio (campos, estado o una lista
del RAT) con los valores de antes y después en `details`.
"""

import sqlalchemy as sa

from alembic import op

revision = "d8f2a6c1b497"
down_revision = "c4e9a1b7d052"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        sa.text(
            """
CREATE TABLE treatment_events (
    id UUID DEFAULT gen_random_uuid() NOT NULL,
    organization_id UUID NOT NULL,
    treatment_id UUID NOT NULL,
    actor_profile_id UUID NOT NULL,
    action TEXT NOT NULL,
    details JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT pk_treatment_events PRIMARY KEY (id),
    CONSTRAINT fk_treatment_events_treatment FOREIGN KEY (treatment_id, organization_id)
        REFERENCES treatments (id, organization_id) ON DELETE CASCADE,
    CONSTRAINT fk_treatment_events_actor FOREIGN KEY (actor_profile_id)
        REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT ck_treatment_events_action CHECK (length(btrim(action)) > 0)
)
"""
        )
    )
    op.create_index(
        "ix_treatment_events_treatment_created",
        "treatment_events",
        ["organization_id", "treatment_id", "created_at", "id"],
    )
    op.execute("ALTER TABLE treatment_events ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON treatment_events FROM PUBLIC")
    op.execute("GRANT SELECT, INSERT ON treatment_events TO app_user")
    op.execute("REVOKE UPDATE, DELETE, TRUNCATE ON treatment_events FROM app_user")
    op.execute(
        "CREATE POLICY tenant_read ON treatment_events FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_org_ids()))"
    )
    op.execute(
        "CREATE POLICY tenant_insert ON treatment_events FOR INSERT TO app_user "
        "WITH CHECK (organization_id IN (SELECT auth_org_ids()) "
        "AND actor_profile_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()))"
    )


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS tenant_insert ON treatment_events")
    op.execute("DROP POLICY IF EXISTS tenant_read ON treatment_events")
    op.drop_index(
        "ix_treatment_events_treatment_created", table_name="treatment_events"
    )
    op.execute("DROP TABLE treatment_events")
