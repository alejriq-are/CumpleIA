"""Panel interno (F2b-2): personas registradas y habilitación para crear organización.

Solo superadmin. La habilitación la otorga una persona del equipo tras validar el pago a mano;
la referencia del pago es obligatoria. La regla de crear organización vive en la base (F2b-1).
"""

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import SuperadminProfile
from app.db.session import get_db
from app.services import organization_grants as svc

router = APIRouter(prefix="/admin", tags=["admin-personas"])


class PersonOut(BaseModel):
    id: uuid.UUID
    full_name: str | None
    email: str
    created_at: datetime
    phone: str | None
    company_name: str | None
    rut: str | None
    industry: str | None
    size: str | None
    commercial_opt_in: bool | None
    notice_accepted_at: datetime | None
    answered: int
    total_questions: int | None
    index_value: float | None
    index_provisional: bool | None
    has_organization: bool
    grant_id: uuid.UUID | None
    grant_status: str | None
    payment_reference: str | None
    granted_at: datetime | None
    organization_id: uuid.UUID | None


class PeopleOut(BaseModel):
    total: int
    items: list[PersonOut]


class OrganizationRow(BaseModel):
    id: uuid.UUID
    name: str
    rut: str | None
    industry: str | None
    size: str | None
    created_at: datetime
    subscription_status: str | None
    commitment_type: str | None
    grace_until: datetime | None
    owner_id: uuid.UUID | None
    owner_name: str | None
    owner_email: str | None
    people_count: int
    payment_reference: str | None


class OrganizationsOut(BaseModel):
    total: int
    items: list[OrganizationRow]


class GrantIn(BaseModel):
    payment_reference: str
    notes: str | None = None

    @field_validator("payment_reference")
    @classmethod
    def _reference(cls, value: str) -> str:
        value = value.strip()
        if not 3 <= len(value) <= 200:
            raise ValueError(
                "La referencia del pago debe tener entre 3 y 200 caracteres."
            )
        return value

    @field_validator("notes")
    @classmethod
    def _notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if len(value) > 1000:
            raise ValueError("Máximo 1000 caracteres.")
        return value or None


class GrantEventOut(BaseModel):
    from_status: str | None
    to_status: str
    created_at: datetime
    actor_profile_id: uuid.UUID | None
    actor_name: str | None
    actor_email: str | None


class GrantHistoryItem(BaseModel):
    id: uuid.UUID
    status: str
    payment_reference: str
    notes: str | None
    granted_at: datetime
    consumed_at: datetime | None
    revoked_at: datetime | None
    organization_id: uuid.UUID | None
    organization_name: str | None
    granted_by_id: uuid.UUID
    granted_by_name: str | None
    granted_by_email: str
    revoked_by_id: uuid.UUID | None
    revoked_by_name: str | None
    revoked_by_email: str | None
    events: list[GrantEventOut]


class GrantHistoryOut(BaseModel):
    items: list[GrantHistoryItem]


class GrantOut(BaseModel):
    id: uuid.UUID
    profile_id: uuid.UUID
    status: str
    payment_reference: str
    notes: str | None
    granted_by: uuid.UUID
    granted_at: datetime
    organization_id: uuid.UUID | None
    consumed_at: datetime | None
    revoked_by: uuid.UUID | None
    revoked_at: datetime | None

    model_config = {"from_attributes": True}


Size = Literal["micro", "pequeña", "mediana", "grande"]


@router.get("/personas", response_model=PeopleOut)
async def list_people(
    superadmin: SuperadminProfile,
    db: Annotated[AsyncSession, Depends(get_db)],
    q: Annotated[str | None, Query(max_length=100)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    habilitacion: (
        Literal["sin_habilitar", "vigente", "consumida", "revocada"] | None
    ) = None,
    organizacion: Literal["con", "sin"] | None = None,
    tamano: Size | None = None,
    rubro: Annotated[str | None, Query(max_length=100)] = None,
    autoevaluacion: Literal["sin_empezar", "en_curso", "completa"] | None = None,
    contacto_comercial: Literal["si", "no"] | None = None,
    desde: date | None = None,
    hasta: date | None = None,
    orden: Literal["recientes", "mayor_indice"] = "recientes",
) -> PeopleOut:
    total, items = await svc.list_people(
        db,
        q.strip() if q else None,
        limit,
        offset,
        grant=habilitacion,
        organization=organizacion,
        size=tamano,
        industry=rubro.strip() if rubro else None,
        progress=autoevaluacion,
        contact=contacto_comercial,
        since=desde,
        until=hasta,
        sort=orden,
    )
    return PeopleOut(total=total, items=[PersonOut(**i) for i in items])


@router.get("/organizaciones", response_model=OrganizationsOut)
async def list_organizations(
    superadmin: SuperadminProfile,
    db: Annotated[AsyncSession, Depends(get_db)],
    q: Annotated[str | None, Query(max_length=100)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    estado: Literal["active", "grace", "suspended", "cancelled"] | None = None,
    compromiso: Literal["monthly", "annual_commitment_monthly_billing"] | None = None,
    tamano: Size | None = None,
    desde: date | None = None,
    hasta: date | None = None,
) -> OrganizationsOut:
    """Solo lectura: todas las organizaciones, incluidas las de prueba y demostración."""
    total, items = await svc.list_organizations(
        db,
        q.strip() if q else None,
        limit,
        offset,
        status=estado,
        commitment=compromiso,
        size=tamano,
        since=desde,
        until=hasta,
    )
    return OrganizationsOut(total=total, items=[OrganizationRow(**i) for i in items])


@router.get("/personas/{profile_id}/habilitaciones", response_model=GrantHistoryOut)
async def grant_history(
    profile_id: uuid.UUID,
    superadmin: SuperadminProfile,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> GrantHistoryOut:
    """Solo lectura: todas las habilitaciones de la persona con quién hizo cada cambio y cuándo."""
    try:
        items = await svc.grant_history(db, profile_id)
    except svc.PersonNotFound:
        raise HTTPException(404, "Persona no encontrada.") from None
    return GrantHistoryOut(items=[GrantHistoryItem(**i) for i in items])


@router.post(
    "/personas/{profile_id}/habilitaciones", status_code=201, response_model=GrantOut
)
async def grant_creation(
    profile_id: uuid.UUID,
    payload: GrantIn,
    superadmin: SuperadminProfile,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> GrantOut:
    try:
        row = await svc.grant(
            db,
            profile_id=profile_id,
            granted_by=superadmin.id,
            payment_reference=payload.payment_reference,
            notes=payload.notes,
        )
    except svc.PersonNotFound:
        raise HTTPException(404, "Persona no encontrada.") from None
    except svc.GrantConflict as exc:
        raise HTTPException(409, str(exc)) from None
    return GrantOut.model_validate(row)


@router.post("/habilitaciones/{grant_id}/revocar", response_model=GrantOut)
async def revoke_grant(
    grant_id: uuid.UUID,
    superadmin: SuperadminProfile,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> GrantOut:
    try:
        row = await svc.revoke(db, grant_id=grant_id, revoked_by=superadmin.id)
    except svc.GrantNotFound:
        raise HTTPException(404, "Habilitación no encontrada.") from None
    except svc.GrantConflict as exc:
        raise HTTPException(409, str(exc)) from None
    return GrantOut.model_validate(row)
