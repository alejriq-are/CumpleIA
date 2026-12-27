"""Retiro definitivo de los datos del Autodiagnóstico CCS (F1b, PR 2).

Revision ID: b4f7c2e9a105
Revises: a8e3d6b1c409
Create Date: 2026-12-27

IRREVERSIBLE. El CCS no autorizó el uso de su cuestionario; el código ya fue retirado (PR 1).
Esta migración elimina:
- las tablas del cuestionario y del diagnóstico: `diagnostic_answers`, `findings`, `diagnostics`,
  `config_pregunta_riesgo`, `config_seccion_pesos`, `config_versiones`, `preguntas`, `secciones`,
  `obligaciones` (incluidos los diagnósticos ficticios y sus políticas RLS),
- los tipos `risk_level` y `finding_status`,
- las columnas `finding_id` y `diagnostic_id` de `reference_documents` (la tabla se conserva),
- los fragmentos de la guía CCS en `knowledge_chunks` (`source = 'guia_ccs'`).
"""

from alembic import op

revision = "b4f7c2e9a105"
down_revision = "a8e3d6b1c409"
branch_labels = None
depends_on = None

TABLES_IN_ORDER = [
    "diagnostic_answers",
    "findings",
    "diagnostics",
    "config_pregunta_riesgo",
    "config_seccion_pesos",
    "config_versiones",
    "preguntas",
    "secciones",
    "obligaciones",
]


def upgrade() -> None:
    op.execute("ALTER TABLE reference_documents DROP COLUMN IF EXISTS finding_id")
    op.execute("ALTER TABLE reference_documents DROP COLUMN IF EXISTS diagnostic_id")
    for table in TABLES_IN_ORDER:
        op.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
    op.execute("DROP TYPE IF EXISTS risk_level")
    op.execute("DROP TYPE IF EXISTS finding_status")
    op.execute("DELETE FROM knowledge_chunks WHERE source = 'guia_ccs'")


def downgrade() -> None:
    raise NotImplementedError(
        "Migración irreversible: los datos del Autodiagnóstico CCS fueron eliminados."
    )
