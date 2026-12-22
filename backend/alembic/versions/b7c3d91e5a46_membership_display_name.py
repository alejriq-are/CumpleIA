"""Nombre para mostrar por organizacion.

- `memberships.display_name`: opcional (NULL), hasta 120 caracteres, sin espacios sobrantes ni
  vacio. Es el nombre con que la organizacion identifica a la persona; si falta se usa el del
  perfil (`profiles.full_name`). Vive en la membresia: no cambia la identidad de la persona ni
  su nombre en otras organizaciones.
- Las politicas RLS y el disparador `membership_guard` no cambian (la actualizacion sigue
  limitada a owner/admin y el disparador deja pasar lo que no toca el rol).
"""

import sqlalchemy as sa

from alembic import op

revision = "b7c3d91e5a46"
down_revision = "e5b8a2d4c917"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("memberships", sa.Column("display_name", sa.Text(), nullable=True))
    op.create_check_constraint(
        "ck_memberships_display_name_clean",
        "memberships",
        "display_name IS NULL OR (display_name = btrim(display_name) "
        "AND length(display_name) BETWEEN 1 AND 120)",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_memberships_display_name_clean", "memberships", type_="check"
    )
    op.drop_column("memberships", "display_name")
