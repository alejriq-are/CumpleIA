"""Resumen de funciones (revisar/decidir) por persona en toda la organización (U2).

Solo lectura. Reúne el último evento de cada función por persona y evaluación en las
seis tablas donde se registran:

- EIPD: `eipd_review_authority_events`, `eipd_decision_authority_events`;
- Base y fundamento: `base_fundamento_review_authorities`,
  `base_fundamento_decision_authorities`;
- Infancia y adolescencia: `eipd_child_review_authorities` (revisión) y
  `organization_acceptance_authorities` (decisión, con la calidad Responsable/Encargado).

No escribe ni acredita cumplimiento: devuelve el estado registrado de cada función
(«vigente», «vencida» o «revocada»). Que una función vigente esté además «inactiva» (la
persona hoy es Lector) lo decide quien consume el dato con el rol actual de la persona.
"""

import uuid

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

_SQL = text(
    """
WITH events AS (
  SELECT 'eipd' AS document, 'revision' AS function, treatment_id, assessment_id,
         subject_id AS profile_id, sequence AS seq, action = 'grant' AS granted,
         expires_at, NULL::text AS quality, created_at
    FROM eipd_review_authority_events WHERE organization_id = :org
  UNION ALL
  SELECT 'eipd', 'decision', treatment_id, assessment_id, subject_id, sequence,
         action = 'grant', expires_at, NULL::text, created_at
    FROM eipd_decision_authority_events WHERE organization_id = :org
  UNION ALL
  SELECT 'base', 'revision', treatment_id, assessment_id, subject_id, sequence,
         action = 'grant', expires_at, NULL::text, created_at
    FROM base_fundamento_review_authorities WHERE organization_id = :org
  UNION ALL
  SELECT 'base', 'decision', treatment_id, assessment_id, subject_id, sequence,
         action = 'grant', expires_at, NULL::text, created_at
    FROM base_fundamento_decision_authorities WHERE organization_id = :org
  UNION ALL
  SELECT 'infancia', 'revision', treatment_id, assessment_id, actor_id, revision,
         action = 'otorgar', NULL::timestamptz, NULL::text, created_at
    FROM eipd_child_review_authorities WHERE organization_id = :org
  UNION ALL
  SELECT 'infancia', 'decision', treatment_id, assessment_id, actor_id, revision,
         action = 'otorgar', NULL::timestamptz, organization_role, created_at
    FROM organization_acceptance_authorities WHERE organization_id = :org
), latest AS (
  SELECT DISTINCT ON (document, function, assessment_id, profile_id) *
    FROM events
   ORDER BY document, function, assessment_id, profile_id, seq DESC
)
SELECT l.profile_id, l.treatment_id, t.name AS treatment_name, l.assessment_id,
       a.version AS assessment_version, l.document, l.function,
       CASE WHEN NOT l.granted THEN 'revocada'
            WHEN l.expires_at IS NOT NULL AND l.expires_at <= clock_timestamp()
              THEN 'vencida'
            ELSE 'vigente' END AS state,
       l.expires_at, l.quality, l.created_at AS registered_at
  FROM latest l
  JOIN treatments t ON t.id = l.treatment_id AND t.organization_id = :org
  JOIN legal_assessments a ON a.id = l.assessment_id AND a.organization_id = :org
 ORDER BY t.name, a.version, l.document, l.function, l.profile_id
"""
)


async def member_functions(db: AsyncSession, organization_id: uuid.UUID) -> list[dict]:
    result = await db.execute(_SQL, {"org": organization_id})
    return [dict(row) for row in result.mappings().all()]
