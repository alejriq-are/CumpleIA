"""Panel interno: catálogo de la autoevaluación con riesgo base y fundamento. Solo superadmin,
solo lectura."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import SuperadminProfile
from app.db.session import get_db
from app.services import risk_basis as svc
from app.services.self_assessment import EssentialUnavailable

router = APIRouter(prefix="/admin/autoevaluacion", tags=["admin-autoevaluacion"])


class CriterionOut(BaseModel):
    code: str
    level: Literal["alto", "medio", "bajo"]
    name: str
    when: str


class RiskQuestionOut(BaseModel):
    id: str
    article: str
    text: str
    nature: str
    nature_label: str
    applies_if: str
    applies_label: str
    base_risk: Literal["alto", "medio", "bajo"]
    criterion: str | None
    criterion_name: str | None
    rationale: str | None
    needs_validation: bool | None


class RiskSectionOut(BaseModel):
    id: str
    title: str
    articles: str
    questions: list[RiskQuestionOut]


class TotalsOut(BaseModel):
    questions: int
    alto: int
    medio: int
    bajo: int
    to_validate: int


class RiskCatalogOut(BaseModel):
    catalog_version: str
    catalog_status: str
    basis_status: str | None
    basis_disclaimer: str | None
    criteria: list[CriterionOut]
    totals: TotalsOut
    sections: list[RiskSectionOut]


@router.get("/catalogo-riesgo", response_model=RiskCatalogOut)
async def get_risk_catalog(
    admin: SuperadminProfile, db: AsyncSession = Depends(get_db)
) -> dict:
    """Preguntas del catálogo vigente con su riesgo base y el fundamento propuesto."""
    try:
        return await svc.risk_catalog(db)
    except EssentialUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
