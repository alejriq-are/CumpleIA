"""Cargo y area de cada persona en la organizacion.

- `memberships.job_title` y `memberships.area`: opcionales (NULL), hasta 120 caracteres, sin
  espacios sobrantes ni vacios. Viven en la membresia y no en el perfil: una misma persona puede
  pertenecer a varias organizaciones con cargos distintos.
- Las politicas RLS y el disparador `membership_guard` no cambian: este ultimo ya deja pasar
  los cambios que no tocan el rol, y la actualizacion sigue limitada a owner/admin.
"""

import sqlalchemy as sa

from alembic import op

revision = "e5b8a2d4c917"
down_revision = "d1a4f7c3b825"
branch_labels = None
depends_on = None

COLUMNS = ("job_title", "area")


def upgrade() -> None:
    for name in COLUMNS:
        op.add_column("memberships", sa.Column(name, sa.Text(), nullable=True))
        op.create_check_constraint(
            f"ck_memberships_{name}_clean",
            "memberships",
            f"{name} IS NULL OR ({name} = btrim({name}) AND length({name}) BETWEEN 1 AND 120)",
        )


def downgrade() -> None:
    for name in reversed(COLUMNS):
        op.drop_constraint(f"ck_memberships_{name}_clean", "memberships", type_="check")
        op.drop_column("memberships", name)
