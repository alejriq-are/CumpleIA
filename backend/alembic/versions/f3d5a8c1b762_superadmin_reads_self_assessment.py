"""Lectura de superadmin sobre los datos de la autoevaluación esencial (F2b-2).

Revision ID: f3d5a8c1b762
Revises: e9c2b7a4d158
Create Date: 2026-12-26

El Panel interno lista a las personas registradas (datos comerciales y avance de la
autoevaluación) para decidir a quién habilitar. Se agrega solo lectura: la política de cada tabla
ya limita escritura a la dueña, y la aplicación no recibe permisos nuevos.
"""

from alembic import op

revision = "f3d5a8c1b762"
down_revision = "e9c2b7a4d158"
branch_labels = None
depends_on = None

TABLES = {
    "profile_commercial_data": "commercial_data_superadmin_read",
    "self_assessments": "self_assessments_superadmin_read",
    "self_assessment_answers": "self_assessment_answers_superadmin_read",
}


def upgrade() -> None:
    # «¿Esta persona ya pertenece a una organización?» sin abrir la lectura de membresías ajenas:
    # solo responde a superadmin y solo devuelve verdadero/falso.
    op.execute(
        """CREATE FUNCTION profile_has_organization(target uuid) RETURNS boolean
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
          SELECT is_superadmin()
            AND EXISTS (SELECT 1 FROM memberships WHERE profile_id = target)
        $$"""
    )
    op.execute("REVOKE ALL ON FUNCTION profile_has_organization(uuid) FROM PUBLIC")
    op.execute("GRANT EXECUTE ON FUNCTION profile_has_organization(uuid) TO app_user")
    for table, policy in TABLES.items():
        op.execute(
            f"CREATE POLICY {policy} ON {table} FOR SELECT USING (is_superadmin())"
        )


def downgrade() -> None:
    op.execute("DROP FUNCTION IF EXISTS profile_has_organization(uuid)")
    for table, policy in TABLES.items():
        op.execute(f"DROP POLICY IF EXISTS {policy} ON {table}")
