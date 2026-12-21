"""Datos ampliados de la organizacion: ingresos anuales en UF, domicilio, representante y delegado.

- `annual_sales_uf`: ingresos anuales por ventas, servicios y otras actividades del giro (UF).
  De ahi se clasifica el tamano (Ley N.º 20.416) en `size`, que no cambia de nombre ni de valores.
- `address`, `commune`, `region`: domicilio.
- `legal_representative_name/email`: representante legal.
- `dpo_name/email`: delegado de proteccion de datos.

Todas las columnas son opcionales (NULL): las organizaciones existentes no cambian.
Las politicas RLS de `organizations` aplican a la fila completa, sin cambios.
"""

import sqlalchemy as sa

from alembic import op

revision = "d1a4f7c3b825"
down_revision = "b3d5f7a91c46"
branch_labels = None
depends_on = None

TEXT_COLUMNS = (
    "address",
    "commune",
    "region",
    "legal_representative_name",
    "legal_representative_email",
    "dpo_name",
    "dpo_email",
)


def upgrade() -> None:
    op.add_column(
        "organizations", sa.Column("annual_sales_uf", sa.Numeric(14, 2), nullable=True)
    )
    op.create_check_constraint(
        "ck_organizations_annual_sales_uf_non_negative",
        "organizations",
        "annual_sales_uf IS NULL OR annual_sales_uf >= 0",
    )
    for name in TEXT_COLUMNS:
        op.add_column("organizations", sa.Column(name, sa.Text(), nullable=True))


def downgrade() -> None:
    for name in reversed(TEXT_COLUMNS):
        op.drop_column("organizations", name)
    op.drop_constraint(
        "ck_organizations_annual_sales_uf_non_negative", "organizations", type_="check"
    )
    op.drop_column("organizations", "annual_sales_uf")
