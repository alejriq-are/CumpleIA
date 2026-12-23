"""Vínculo de las evaluaciones con las versiones registradas del RAT (R3).

Solo informa: nunca bloquea una evaluación ni cambia su vigencia. Cuando una evaluación toma su
contexto del RAT, se agrega una fila con la versión registrada que coincide exactamente con el
RAT de ese momento, o sin versión si el RAT tenía cambios sin registrar.
"""

import uuid
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import AssessmentRatLink, LegalAssessment, TreatmentVersion
from app.services import rat_versions


async def _latest_version(
    db: AsyncSession, organization_id: uuid.UUID, treatment_id: uuid.UUID
) -> TreatmentVersion | None:
    return await db.scalar(
        select(TreatmentVersion)
        .where(
            TreatmentVersion.organization_id == organization_id,
            TreatmentVersion.treatment_id == treatment_id,
        )
        .order_by(TreatmentVersion.version.desc())
        .limit(1)
    )


async def _current_link(
    db: AsyncSession, organization_id: uuid.UUID, assessment_id: uuid.UUID
) -> AssessmentRatLink | None:
    return await db.scalar(
        select(AssessmentRatLink)
        .where(
            AssessmentRatLink.organization_id == organization_id,
            AssessmentRatLink.assessment_id == assessment_id,
        )
        .order_by(AssessmentRatLink.linked_at.desc(), AssessmentRatLink.id.desc())
        .limit(1)
    )


async def record(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
    actor: uuid.UUID,
) -> AssessmentRatLink:
    """Agrega el vínculo vigente si cambió respecto del último registrado."""
    token = rat_versions.digest(
        await rat_versions.material(db, organization_id, treatment_id)
    )
    latest = await _latest_version(db, organization_id, treatment_id)
    matched = latest if latest is not None and latest.source_hash == token else None
    current = await _current_link(db, organization_id, assessment_id)
    if (
        current is not None
        and current.rat_source_hash == token
        and current.rat_version_number == (matched.version if matched else None)
    ):
        return current
    link = AssessmentRatLink(
        organization_id=organization_id,
        treatment_id=treatment_id,
        assessment_id=assessment_id,
        rat_version_id=matched.id if matched else None,
        rat_version_number=matched.version if matched else None,
        rat_source_hash=token,
        linked_by=actor,
    )
    db.add(link)
    await db.flush()
    return link


async def status(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
) -> dict[str, Any]:
    """Estado informativo del vínculo de la evaluación con el RAT."""
    exists = await db.scalar(
        select(LegalAssessment.id).where(
            LegalAssessment.id == assessment_id,
            LegalAssessment.organization_id == organization_id,
            LegalAssessment.treatment_id == treatment_id,
        )
    )
    if exists is None:
        raise HTTPException(404, detail="Evaluación jurídica no encontrada")
    link = await _current_link(db, organization_id, assessment_id)
    latest = await _latest_version(db, organization_id, treatment_id)
    token = rat_versions.digest(
        await rat_versions.material(db, organization_id, treatment_id)
    )
    linked_number = link.rat_version_number if link else None
    latest_number = latest.version if latest else None
    return dict(
        linked=link is not None,
        linked_version=linked_number,
        linked_at=link.linked_at.isoformat() if link else None,
        latest_version=latest_number,
        has_newer_version=bool(
            latest_number is not None
            and (linked_number is None or latest_number > linked_number)
            and link is not None
        ),
        rat_has_unregistered_changes=latest is None or latest.source_hash != token,
    )
