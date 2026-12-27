"""Lectura de superadmin sobre suscripciones y membresías (Panel interno 2).

Revision ID: a8e3d6b1c409
Revises: f3d5a8c1b762
Create Date: 2026-12-27

La pestaña «Suscriptoras» lista todas las organizaciones con su suscripción, propietaria y
cantidad de personas. Las organizaciones ya son visibles para superadmin; se agrega solo lectura
sobre `subscriptions` y `memberships`. Las políticas de escritura no cambian y la aplicación no
recibe permisos nuevos.
"""

from alembic import op

revision = "a8e3d6b1c409"
down_revision = "f3d5a8c1b762"
branch_labels = None
depends_on = None

TABLES = {
    "subscriptions": "subscriptions_superadmin_read",
    "memberships": "memberships_superadmin_read",
}


def upgrade() -> None:
    for table, policy in TABLES.items():
        op.execute(
            f"CREATE POLICY {policy} ON {table} FOR SELECT USING (is_superadmin())"
        )


def downgrade() -> None:
    for table, policy in TABLES.items():
        op.execute(f"DROP POLICY IF EXISTS {policy} ON {table}")
