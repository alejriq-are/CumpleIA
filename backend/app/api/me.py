import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, field_validator
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentProfile, OrgMembership
from app.db.models import Membership, Organization, Profile, UserRole
from app.db.session import get_db

router = APIRouter(prefix="/me", tags=["usuario"])


class ProfileOut(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str | None
    is_superadmin: bool  # bandera global de plataforma, no de organización

    model_config = {"from_attributes": True}


class MembershipOut(BaseModel):
    organization_id: uuid.UUID
    role: UserRole

    model_config = {"from_attributes": True}


class OrganizationMembershipOut(BaseModel):
    id: uuid.UUID  # id de la organización
    name: str
    rut: str | None
    industry: str | None
    size: str | None
    annual_sales_uf: Decimal | None
    address: str | None
    commune: str | None
    region: str | None
    legal_representative_name: str | None
    legal_representative_email: str | None
    dpo_name: str | None
    dpo_email: str | None
    role: UserRole  # rol del usuario autenticado en esa organización


@router.get("", response_model=ProfileOut)
async def get_me(current_profile: CurrentProfile) -> Profile:
    return current_profile


class ProfileUpdate(BaseModel):
    """Nombre propio. Vacío o `null` lo borra; máximo 120 caracteres."""

    full_name: str | None = None

    @field_validator("full_name", mode="before")
    @classmethod
    def _clean(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Debe ser texto.")
        value = " ".join(value.split())
        if len(value) > 120:
            raise ValueError("Máximo 120 caracteres.")
        return value or None


@router.patch("", response_model=ProfileOut)
async def update_me(
    body: ProfileUpdate,
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> ProfileOut:
    """Cada persona actualiza su propio nombre (el correo y la autoridad no se tocan)."""
    # Se leen antes de confirmar: tras el commit la sesión pierde el contexto de RLS.
    out = ProfileOut(
        id=current_profile.id,
        email=current_profile.email,
        full_name=body.full_name,
        is_superadmin=current_profile.is_superadmin,
    )
    await db.execute(
        update(Profile)
        .where(Profile.id == current_profile.id)
        .values(full_name=body.full_name)
    )
    await db.commit()
    return out


@router.get("/organizations", response_model=list[OrganizationMembershipOut])
async def get_my_organizations(
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> list[OrganizationMembershipOut]:
    """Organizaciones a las que pertenece el usuario, con su rol en cada una.

    No requiere la cabecera X-Organization-Id: es la vía para que el frontend
    descubra a qué organizaciones tiene acceso (p. ej. al completar el
    onboarding). Devuelve `[]` con 200 si aún no pertenece a ninguna.

    Solo se listan organizaciones con membresía del usuario: el JOIN por
    `profile_id` garantiza que nunca se filtren organizaciones ajenas.
    """
    result = await db.execute(
        select(
            Organization.id,
            Organization.name,
            Organization.rut,
            Organization.industry,
            Organization.size,
            Organization.annual_sales_uf,
            Organization.address,
            Organization.commune,
            Organization.region,
            Organization.legal_representative_name,
            Organization.legal_representative_email,
            Organization.dpo_name,
            Organization.dpo_email,
            Membership.role,
        )
        .join(Membership, Membership.organization_id == Organization.id)
        .where(Membership.profile_id == current_profile.id)
        .order_by(Organization.name)
    )
    return [
        OrganizationMembershipOut(
            id=row.id,
            name=row.name,
            rut=row.rut,
            industry=row.industry,
            size=row.size,
            annual_sales_uf=row.annual_sales_uf,
            address=row.address,
            commune=row.commune,
            region=row.region,
            legal_representative_name=row.legal_representative_name,
            legal_representative_email=row.legal_representative_email,
            dpo_name=row.dpo_name,
            dpo_email=row.dpo_email,
            role=row.role,
        )
        for row in result.all()
    ]


@router.get("/membership", response_model=MembershipOut)
async def get_my_membership(membership: OrgMembership) -> Membership:
    return membership
