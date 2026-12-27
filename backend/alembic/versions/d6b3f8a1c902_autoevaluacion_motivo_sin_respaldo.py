"""Autoevaluación completa: «No aplicable» exige solo motivo (se elimina el respaldo obligatorio).

La columna `source` se conserva (nula en lo nuevo, con su valor en lo ya guardado). El cambio
de decisiones y de respuestas ya guardadas exige motivo en el servicio y queda en la bitácora.
"""

from alembic import op

revision = "d6b3f8a1c902"
down_revision = "c5a9e2d7b814"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE org_self_assessment_scope DROP CONSTRAINT org_self_assessment_scope_check"
    )
    op.execute(
        """ALTER TABLE org_self_assessment_scope
        ADD CONSTRAINT org_self_assessment_scope_check
        CHECK (status <> 'no_aplicable' OR length(btrim(coalesce(rationale, ''))) > 0)"""
    )


def downgrade() -> None:
    raise RuntimeError("Se relaja una restricción: no se revierte automaticamente")
