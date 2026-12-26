"""Datos comerciales de la persona (F2): los edita solo su dueña; no exigen organización."""

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import func

from app.core.deps import CurrentProfile
from app.db.self_assessment import ProfileCommercialData
from app.db.session import get_db
from app.services.rut import normalize_rut

router = APIRouter(prefix="/me/datos-comerciales", tags=["usuario"])

# Versión del texto del aviso de finalidad que muestra la pantalla. El texto lo redacta y valida
# la persona responsable del contenido jurídico; al cambiarlo se sube esta versión.
NOTICE_VERSION = "2026-12-borrador-1"


class CommercialDataIn(BaseModel):
    phone: str
    company_name: str
    rut: str
    industry: str
    size: Literal["micro", "pequeña", "mediana", "grande"]
    accepts_notice: bool
    commercial_opt_in: bool = False

    @field_validator("phone")
    @classmethod
    def _phone(cls, value: str) -> str:
        cleaned = "".join(ch for ch in value if ch not in " -()")
        digits = cleaned[1:] if cleaned.startswith("+") else cleaned
        if not digits.isdigit() or not 8 <= len(digits) <= 15:
            raise ValueError("Celular no válido: entre 8 y 15 dígitos, con + opcional.")
        return cleaned

    @field_validator("company_name", "industry")
    @classmethod
    def _text(cls, value: str, info) -> str:
        value = " ".join(value.split())
        limit = 200 if info.field_name == "company_name" else 120
        if not value or len(value) > limit:
            raise ValueError(f"Obligatorio, máximo {limit} caracteres.")
        return value

    @field_validator("rut")
    @classmethod
    def _rut(cls, value: str) -> str:
        normalized = normalize_rut(value)
        if normalized is None:
            raise ValueError("RUT no válido (revisa el dígito verificador).")
        return normalized

    @field_validator("accepts_notice")
    @classmethod
    def _notice(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError(
                "Debes aceptar el aviso de finalidad para guardar tus datos."
            )
        return value


class CommercialDataOut(BaseModel):
    phone: str
    company_name: str
    rut: str
    industry: str
    size: str
    notice_version: str
    notice_accepted_at: datetime
    commercial_opt_in: bool
    commercial_opt_in_at: datetime | None

    model_config = {"from_attributes": True}


class CommercialDataResponse(BaseModel):
    data: CommercialDataOut | None
    current_notice_version: str


@router.get("", response_model=CommercialDataResponse)
async def get_commercial_data(
    current_profile: CurrentProfile, db: AsyncSession = Depends(get_db)
) -> CommercialDataResponse:
    row = await db.scalar(
        select(ProfileCommercialData).where(
            ProfileCommercialData.profile_id == current_profile.id
        )
    )
    return CommercialDataResponse(
        data=CommercialDataOut.model_validate(row) if row else None,
        current_notice_version=NOTICE_VERSION,
    )


@router.put("", response_model=CommercialDataResponse)
async def put_commercial_data(
    body: CommercialDataIn,
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> CommercialDataResponse:
    """Crea o actualiza mis datos. La fecha del aviso y de la casilla comercial se conservan
    mientras no cambien (versión del aviso, valor de la casilla)."""
    existing = await db.scalar(
        select(ProfileCommercialData).where(
            ProfileCommercialData.profile_id == current_profile.id
        )
    )
    now = func.now()
    notice_at = (
        existing.notice_accepted_at
        if existing and existing.notice_version == NOTICE_VERSION
        else now
    )
    if body.commercial_opt_in:
        opt_in_at = (
            existing.commercial_opt_in_at
            if existing and existing.commercial_opt_in
            else now
        )
    else:
        opt_in_at = None
    values = {
        "phone": body.phone,
        "company_name": body.company_name,
        "rut": body.rut,
        "industry": body.industry,
        "size": body.size,
        "notice_version": NOTICE_VERSION,
        "notice_accepted_at": notice_at,
        "commercial_opt_in": body.commercial_opt_in,
        "commercial_opt_in_at": opt_in_at,
    }
    stmt = pg_insert(ProfileCommercialData).values(
        profile_id=current_profile.id, **values
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["profile_id"], set_={**values, "updated_at": now}
        )
    )
    row = await db.scalar(
        select(ProfileCommercialData)
        .where(ProfileCommercialData.profile_id == current_profile.id)
        .execution_options(populate_existing=True)
    )
    return CommercialDataResponse(
        data=CommercialDataOut.model_validate(row),
        current_notice_version=NOTICE_VERSION,
    )
