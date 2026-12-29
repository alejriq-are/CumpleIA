"""Próxima revisión de la base de licitud (F7b)."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_active_subscription, require_permission
from app.db.models import Profile
from app.db.session import get_db
from app.schemas.licitud_reviews import NextReviewIn, NextReviewItemOut, NextReviewOut
from app.services import licitud_reviews as service
from app.services.authorization import Permission

router = APIRouter(
    prefix="/licitud",
    tags=["licitud"],
    dependencies=[Depends(require_active_subscription)],
)

OrgHeader = Annotated[uuid.UUID, Header()]


@router.get("/next-reviews", response_model=list[NextReviewItemOut])
async def listar_proximas_revisiones(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    """Bases de licitud con fecha de próxima revisión (para Novedades y vencimientos)."""
    return await service.list_next_reviews(db, x_organization_id)


@router.get(
    "/treatments/{treatment_id}/assessments/{assessment_id}/next-review",
    response_model=NextReviewOut,
)
async def obtener_proxima_revision(
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    return await service.get_next_review(
        db, x_organization_id, treatment_id, assessment_id
    )


@router.put(
    "/treatments/{treatment_id}/assessments/{assessment_id}/next-review",
    response_model=NextReviewOut,
)
async def fijar_proxima_revision(
    treatment_id: uuid.UUID,
    assessment_id: uuid.UUID,
    payload: NextReviewIn,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
):
    """Fija o borra la fecha de la serie (actividad + finalidad) de esta evaluación."""
    return await service.set_next_review(
        db,
        x_organization_id,
        treatment_id,
        assessment_id,
        profile.id,
        payload.next_review_at,
    )
