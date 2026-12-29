"""Bases de licitud (F7b): fecha de próxima revisión por serie (actividad + finalidad).

Agrega a `legal_assessment_series` la fecha de la próxima revisión de la base de licitud y quién y
cuándo la fijó. Vive en la serie y no en las versiones del expediente, para no tocar versiones
confirmadas ni sus huellas. Solo agrega columnas nulas: no modifica filas existentes. Las políticas
RLS y los permisos de la tabla no cambian.
"""

from alembic import op

revision = "a7c3e91d5b60"
down_revision = "c9e3a6f1d482"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """ALTER TABLE legal_assessment_series
        ADD COLUMN next_review_at date,
        ADD COLUMN next_review_set_by uuid REFERENCES profiles(id),
        ADD COLUMN next_review_set_at timestamptz"""
    )


def downgrade() -> None:
    op.execute(
        """ALTER TABLE legal_assessment_series
        DROP COLUMN next_review_set_at,
        DROP COLUMN next_review_set_by,
        DROP COLUMN next_review_at"""
    )
