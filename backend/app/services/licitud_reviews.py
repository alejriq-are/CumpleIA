"""Próxima revisión de la base de licitud (F7b).

La fecha vive en la serie lógica (actividad + finalidad) y no en las versiones del expediente: las
versiones confirmadas no se modifican. Solo lectura y fijado de una fecha; no calcula plazos ni
avisa a nadie.
"""

import uuid
from datetime import UTC, date, datetime

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import LegalAssessment, LegalAssessmentSeries, Profile, Treatment


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Evaluación jurídica no encontrada",
    )


async def _series_of(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
    *,
    lock: bool = False,
) -> tuple[LegalAssessmentSeries, uuid.UUID]:
    stmt = (
        select(LegalAssessmentSeries)
        .join(LegalAssessment, LegalAssessment.series_id == LegalAssessmentSeries.id)
        .where(
            LegalAssessment.id == assessment_id,
            LegalAssessment.organization_id == organization_id,
            LegalAssessment.treatment_id == treatment_id,
            LegalAssessmentSeries.organization_id == organization_id,
        )
    )
    if lock:
        stmt = stmt.with_for_update(of=LegalAssessmentSeries).execution_options(
            populate_existing=True
        )
    series = (await db.execute(stmt)).scalar_one_or_none()
    if series is None:
        raise _not_found()
    return series, assessment_id


async def _name_of(db: AsyncSession, profile_id: uuid.UUID | None) -> str | None:
    if profile_id is None:
        return None
    profile = (
        await db.execute(select(Profile).where(Profile.id == profile_id))
    ).scalar_one_or_none()
    if profile is None:
        return None
    return profile.full_name or profile.email


def _out(
    series: LegalAssessmentSeries, assessment_id: uuid.UUID, name: str | None
) -> dict:
    return {
        "assessment_id": assessment_id,
        "series_id": series.id,
        "purpose_text": series.purpose_text,
        "next_review_at": series.next_review_at,
        "set_by_id": series.next_review_set_by,
        "set_by_name": name,
        "set_at": series.next_review_set_at,
    }


async def get_next_review(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
) -> dict:
    series, _ = await _series_of(db, organization_id, treatment_id, assessment_id)
    return _out(series, assessment_id, await _name_of(db, series.next_review_set_by))


async def set_next_review(
    db: AsyncSession,
    organization_id: uuid.UUID,
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
    profile_id: uuid.UUID,
    next_review_at: date | None,
) -> dict:
    series, _ = await _series_of(
        db, organization_id, treatment_id, assessment_id, lock=True
    )
    series.next_review_at = next_review_at
    series.next_review_set_by = profile_id
    series.next_review_set_at = datetime.now(UTC)
    await db.flush()
    out = _out(series, assessment_id, await _name_of(db, profile_id))
    await db.commit()
    return out


async def list_next_reviews(db: AsyncSession, organization_id: uuid.UUID) -> list[dict]:
    """Series con fecha de próxima revisión, de actividades no archivadas."""
    rows = (
        await db.execute(
            select(LegalAssessmentSeries, Treatment)
            .join(
                Treatment,
                (Treatment.id == LegalAssessmentSeries.treatment_id)
                & (Treatment.organization_id == LegalAssessmentSeries.organization_id),
            )
            .where(
                LegalAssessmentSeries.organization_id == organization_id,
                LegalAssessmentSeries.next_review_at.is_not(None),
                Treatment.status != "archivado",
            )
            .order_by(LegalAssessmentSeries.next_review_at, Treatment.name)
        )
    ).all()
    if not rows:
        return []
    latest: dict[uuid.UUID, LegalAssessment] = {}
    versions = (
        await db.execute(
            select(LegalAssessment)
            .where(
                LegalAssessment.organization_id == organization_id,
                LegalAssessment.series_id.in_([series.id for series, _ in rows]),
            )
            .order_by(LegalAssessment.series_id, LegalAssessment.version.desc())
        )
    ).scalars()
    for assessment in versions:
        latest.setdefault(assessment.series_id, assessment)
    items = []
    for series, treatment in rows:
        assessment = latest.get(series.id)
        if assessment is None:
            continue
        items.append(
            {
                "series_id": series.id,
                "treatment_id": treatment.id,
                "treatment_name": treatment.name,
                "treatment_status": treatment.status,
                "purpose_text": series.purpose_text,
                "next_review_at": series.next_review_at,
                "assessment_id": assessment.id,
                "assessment_version": assessment.version,
                "assessment_status": assessment.status,
            }
        )
    return items
