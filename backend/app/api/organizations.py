"""Onboarding de tenant: creación de una organización por autoservicio.

En Fase 0 el aprovisionamiento del perfil es automático (JIT en cada request),
pero la organización se crea de forma EXPLÍCITA: un usuario recién registrado
llama a `POST /organizations` y queda como `owner`. Así no se generan
organizaciones basura y el aislamiento multi-tenant se puede probar de punta a
punta (perfil → organización → membresía → acceso).

Fuera de alcance de Fase 0: el flujo de invitación (que un segundo usuario se
una a una organización existente). El modelo de datos ya lo soporta sin cambios
destructivos —`memberships` admite N perfiles por organización con distintos
roles (`owner`/`admin`/`editor`/`viewer`)—, de modo que añadir invitaciones más
adelante será solo lógica nueva, no una migración que rompa datos.
"""

import re
import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import delete, func, insert, select, text, update
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentProfile, require_permission
from app.db.models import (
    Membership,
    MembershipEvent,
    Organization,
    Profile,
    Subscription,
    SubscriptionCommitmentType,
    SubscriptionStatus,
    UserRole,
)
from app.db.session import get_db
from app.services import member_functions as member_functions_service
from app.services.authorization import Permission
from app.services.organization_size import classify_size

router = APIRouter(prefix="/organizations", tags=["organizaciones"])


_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_TEXT_FIELDS = (
    "rut",
    "industry",
    "address",
    "commune",
    "region",
    "legal_representative_name",
    "legal_representative_email",
    "dpo_name",
    "dpo_email",
)


class OrganizationExtendedData(BaseModel):
    """Datos opcionales de la organización. Vacío o solo espacios = sin dato."""

    rut: str | None = Field(default=None, max_length=200)
    industry: str | None = Field(default=None, max_length=200)
    # Ingresos anuales en UF; de ahí se clasifica `size` (Ley N.º 20.416).
    annual_sales_uf: Decimal | None = Field(default=None, ge=0, lt=Decimal("1e12"))
    address: str | None = Field(default=None, max_length=300)
    commune: str | None = Field(default=None, max_length=200)
    region: str | None = Field(default=None, max_length=200)
    legal_representative_name: str | None = Field(default=None, max_length=200)
    legal_representative_email: str | None = Field(default=None, max_length=200)
    dpo_name: str | None = Field(default=None, max_length=200)
    dpo_email: str | None = Field(default=None, max_length=200)

    @field_validator(*_TEXT_FIELDS, mode="before")
    @classmethod
    def _blank_is_none(cls, value):
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value

    @field_validator("legal_representative_email", "dpo_email")
    @classmethod
    def _valid_email(cls, value: str | None) -> str | None:
        if value is not None and not _EMAIL.match(value):
            raise ValueError("Correo no válido.")
        return value


class OrganizationCreate(OrganizationExtendedData):
    name: str = Field(min_length=1, max_length=200)
    size: str | None = None


class OrganizationUpdate(OrganizationExtendedData):
    name: str = Field(min_length=1, max_length=200)
    # Heredado: si no se informan ingresos, `size` se puede fijar a mano (organizaciones
    # anteriores a la clasificación por UF). Con ingresos, `size` siempre se calcula.
    size: str | None = None


class OrganizationOut(BaseModel):
    id: uuid.UUID
    name: str
    role: UserRole  # rol del usuario actual en la organización recién creada


class OrganizationDetailOut(BaseModel):
    id: uuid.UUID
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


def _detail(organization: Organization) -> OrganizationDetailOut:
    return OrganizationDetailOut(
        id=organization.id,
        name=organization.name,
        rut=organization.rut,
        industry=organization.industry,
        size=organization.size,
        annual_sales_uf=organization.annual_sales_uf,
        address=organization.address,
        commune=organization.commune,
        region=organization.region,
        legal_representative_name=organization.legal_representative_name,
        legal_representative_email=organization.legal_representative_email,
        dpo_name=organization.dpo_name,
        dpo_email=organization.dpo_email,
    )


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
async def create_organization(
    payload: OrganizationCreate,
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> OrganizationOut:
    """Crea la organización, la membresía `owner` y su suscripción en una sola
    transacción.

    Los tres INSERT viven en la misma sesión y se confirman juntos al cerrar
    la request (`get_db` hace commit al final). Si cualquiera falla, el
    manejador de `get_db` hace rollback y no queda nada a medias: nunca una
    organización sin dueño, sin suscripción, ni una membresía huérfana. La
    suscripción nace `active`/`monthly` (ver
    docs/adr/0001-modelo-organizaciones-roles-suscripcion.md y
    app/services/subscriptions.py): toda organización debe tener exactamente
    una fila en `subscriptions` desde que existe.

    IDs generados en Python (no vía DEFAULT de Postgres) e INSERTs sin
    RETURNING a propósito: con RETURNING, Postgres reevalúa la política de
    SELECT (`org_visibility`/visibilidad de memberships) sobre la fila recién
    insertada, y en ese instante la membership `owner` todavía no existe
    (huevo y gallina) → RLS la rechaza aunque el INSERT en sí sea legítimo.
    Insertando sin RETURNING evitamos esa reevaluación; el SELECT de vuelta se
    hace después, cuando la membership ya existe dentro de la misma
    transacción y la política de visibilidad la deja pasar.
    """
    # Desde F2b-1 crear una organización exige una habilitación vigente (otorgada por un
    # superadmin tras validar el pago) o ser superadmin. La base de datos aplica la misma regla
    # en la política de INSERT de `organizations`; este chequeo da un mensaje claro antes de
    # intentar nada. Las invitaciones no pasan por aquí.
    can_create = current_profile.is_superadmin or bool(
        await db.scalar(text("SELECT has_organization_creation_grant()"))
    )
    if not can_create:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu cuenta aún no está habilitada para crear una organización.",
        )

    org_id = uuid.uuid4()
    membership_id = uuid.uuid4()
    subscription_id = uuid.uuid4()

    await db.execute(
        insert(Organization).values(
            id=org_id,
            name=payload.name,
            rut=payload.rut,
            industry=payload.industry,
            size=(
                classify_size(payload.annual_sales_uf)
                if payload.annual_sales_uf is not None
                else payload.size
            ),
            annual_sales_uf=payload.annual_sales_uf,
            address=payload.address,
            commune=payload.commune,
            region=payload.region,
            legal_representative_name=payload.legal_representative_name,
            legal_representative_email=payload.legal_representative_email,
            dpo_name=payload.dpo_name,
            dpo_email=payload.dpo_email,
        )
    )
    await db.execute(
        insert(Membership).values(
            id=membership_id,
            organization_id=org_id,
            profile_id=current_profile.id,
            role=UserRole.owner,
        )
    )
    await db.execute(
        insert(Subscription).values(
            id=subscription_id,
            organization_id=org_id,
            commitment_type=SubscriptionCommitmentType.monthly,
            status=SubscriptionStatus.active,
            created_by=current_profile.id,
            updated_by=current_profile.id,
        )
    )

    if not current_profile.is_superadmin:
        # Consume la habilitación en la misma transacción: si algo falla, no se consume.
        await db.execute(
            text("SELECT consume_organization_creation_grant(:org)"), {"org": org_id}
        )

    org = (
        await db.execute(select(Organization).where(Organization.id == org_id))
    ).scalar_one()
    membership = (
        await db.execute(select(Membership).where(Membership.id == membership_id))
    ).scalar_one()

    return OrganizationOut(id=org.id, name=org.name, role=membership.role)


@router.patch("", response_model=OrganizationDetailOut)
async def update_organization(
    payload: OrganizationUpdate,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(
        require_permission(Permission.manage_organization)
    ),
    db: AsyncSession = Depends(get_db),
) -> OrganizationDetailOut:
    """Edita los datos de la organización (nombre, RUT, rubro, ingresos anuales en UF
    —de donde se clasifica el tamaño—, domicilio, representante legal y delegado) — no existía ningún flujo de edición hasta esta tarea, los
    datos solo se podían fijar al crear la organización (`POST /organizations`)
    o vía el seed de desarrollo. `Permission.manage_organization` (no
    `edit_content`, que es para contenido de negocio como el Autodiagnóstico)
    porque esto es configuración de la organización misma.
    """
    organization = await db.get(Organization, x_organization_id)
    if organization is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organización no encontrada.",
        )

    organization.name = payload.name
    organization.rut = payload.rut
    organization.industry = payload.industry
    organization.annual_sales_uf = payload.annual_sales_uf
    organization.address = payload.address
    organization.commune = payload.commune
    organization.region = payload.region
    organization.legal_representative_name = payload.legal_representative_name
    organization.legal_representative_email = payload.legal_representative_email
    organization.dpo_name = payload.dpo_name
    organization.dpo_email = payload.dpo_email
    if payload.annual_sales_uf is not None:
        organization.size = classify_size(payload.annual_sales_uf)
    elif "size" in payload.model_fields_set:
        organization.size = payload.size
    # Sin ingresos ni `size` explícito, el tamaño ya registrado no se toca.

    return _detail(organization)


class OrganizationMemberOut(BaseModel):
    profile_id: uuid.UUID  # es el `subject_id` con el que se otorgan las facultades
    email: str
    full_name: str | None
    role: UserRole
    created_at: datetime
    job_title: str | None = None
    area: str | None = None
    # Nombre que la organización dio a la persona (si lo hay). `full_name` ya es el efectivo:
    # este nombre o, si falta, el del perfil.
    display_name: str | None = None


class MemberDirectoryOut(BaseModel):
    """Lo que ve cualquier rol de las demás personas: sin correo."""

    profile_id: uuid.UUID
    full_name: str | None
    role: UserRole
    job_title: str | None
    area: str | None


def _member_out(r) -> OrganizationMemberOut:
    return OrganizationMemberOut(
        profile_id=r.profile_id,
        email=r.email,
        full_name=r.display_name or r.full_name,
        role=r.role,
        created_at=r.created_at,
        job_title=r.job_title,
        area=r.area,
        display_name=r.display_name,
    )


@router.get("/members/directory", response_model=list[MemberDirectoryOut])
async def members_directory(
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
) -> list[MemberDirectoryOut]:
    """Nombre, rol, cargo y área de las personas de la organización, para cualquier rol.

    No incluye el correo: ese dato lo ve solo quien administra personas (`GET /members`).
    """
    rows = await db.execute(
        select(
            Membership.profile_id,
            Profile.full_name,
            Membership.display_name,
            Membership.role,
            Membership.job_title,
            Membership.area,
        )
        .join(Profile, Profile.id == Membership.profile_id)
        .where(Membership.organization_id == x_organization_id)
        .order_by(Membership.created_at, Profile.email)
    )
    return [
        MemberDirectoryOut(
            profile_id=r.profile_id,
            full_name=r.display_name or r.full_name,
            role=r.role,
            job_title=r.job_title,
            area=r.area,
        )
        for r in rows.all()
    ]


@router.get("/members", response_model=list[OrganizationMemberOut])
async def list_members(
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> list[OrganizationMemberOut]:
    """Personas con membresía en la organización (solo lectura).

    Expone nombre y correo de otras personas, por eso exige
    `Permission.manage_members` (admin u owner). Solo lista membresías de la
    organización del header: RLS (`tenant_isolation_select`) y el filtro
    explícito por `organization_id` impiden ver personas de otras
    organizaciones. No invita, no cambia roles ni otorga facultades.
    """
    rows = await db.execute(
        select(
            Membership.profile_id,
            Profile.email,
            Profile.full_name,
            Membership.role,
            Membership.created_at,
            Membership.job_title,
            Membership.area,
            Membership.display_name,
        )
        .join(Profile, Profile.id == Membership.profile_id)
        .where(Membership.organization_id == x_organization_id)
        .order_by(Membership.created_at, Profile.email)
    )
    return [_member_out(r) for r in rows.all()]


# --- Administración de miembros (R1) -------------------------------------
# Reglas: el Propietario gestiona a todos salvo a sí mismo; el Administrador solo
# gestiona Editor y Lector; nadie cambia ni quita su propia membresía; la
# organización conserva siempre un Propietario. La base repite estas reglas
# (disparador `membership_guard`) como segunda barrera.

_MEMBER_ERRORS: dict[str, tuple[int, str]] = {
    "autogestion_no_permitida": (403, "No puedes cambiar ni quitar tu propio rol."),
    "jerarquia_roles": (
        403,
        "Un Administrador solo gestiona Editores y Lectores.",
    ),
    "ultimo_propietario": (
        409,
        "La organización debe conservar al menos un Propietario.",
    ),
    "propiedad_no_transferible": (
        409,
        "El rol de Propietario no se asigna desde aquí.",
    ),
    "sin_facultad_miembros": (403, "Permiso insuficiente en esta organización"),
    "miembro_no_encontrado": (404, "La persona no pertenece a esta organización."),
}


def _member_error(code: str) -> HTTPException:
    status_code, message = _MEMBER_ERRORS[code]
    return HTTPException(
        status_code=status_code, detail={"code": code, "message": message}
    )


def _guard_code(exc: DBAPIError) -> str | None:
    text = str(exc.orig)
    return next((code for code in _MEMBER_ERRORS if code in text), None)


class MemberRoleUpdate(BaseModel):
    role: UserRole


class MembershipEventOut(BaseModel):
    id: uuid.UUID
    action: str
    actor_profile_id: uuid.UUID
    actor_email: str
    # Nombre con que se muestra en la organización (nombre de la organización o, si no hay,
    # el de la cuenta). Nulo si la persona no tiene nombre registrado.
    actor_name: str | None = None
    target_profile_id: uuid.UUID
    target_email: str
    target_name: str | None = None
    role_before: UserRole
    role_after: UserRole | None
    # Solo en `details_changed`: {campo: {"before": ..., "after": ...}} para
    # display_name, job_title y area.
    details: dict[str, dict[str, str | None]] | None = None
    created_at: datetime


async def _manageable_target(
    db: AsyncSession,
    organization_id: uuid.UUID,
    actor: Profile,
    target_profile_id: uuid.UUID,
) -> tuple[Membership, UserRole]:
    """Valida jerarquía y devuelve (membresía objetivo, rol del actor)."""
    actor_row = (
        await db.execute(
            select(Membership).where(
                Membership.organization_id == organization_id,
                Membership.profile_id == actor.id,
            )
        )
    ).scalar_one_or_none()
    target = (
        await db.execute(
            select(Membership)
            .where(
                Membership.organization_id == organization_id,
                Membership.profile_id == target_profile_id,
            )
            .with_for_update()
        )
    ).scalar_one_or_none()
    if actor_row is None:
        raise _member_error("sin_facultad_miembros")
    if target is None:
        raise _member_error("miembro_no_encontrado")
    if target.profile_id == actor.id:
        raise _member_error("autogestion_no_permitida")
    if actor_row.role == UserRole.admin and target.role not in (
        UserRole.editor,
        UserRole.viewer,
    ):
        raise _member_error("jerarquia_roles")
    return target, actor_row.role


@router.patch("/members/{profile_id}", response_model=OrganizationMemberOut)
async def change_member_role(
    profile_id: uuid.UUID,
    body: MemberRoleUpdate,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> OrganizationMemberOut:
    """Cambia el rol de otra persona. No transfiere ni asigna `owner` (R1)."""
    target, actor_role = await _manageable_target(
        db, x_organization_id, current_profile, profile_id
    )
    if body.role == UserRole.owner:
        raise _member_error("propiedad_no_transferible")
    if actor_role == UserRole.admin and body.role not in (
        UserRole.editor,
        UserRole.viewer,
    ):
        raise _member_error("jerarquia_roles")
    before = target.role
    member_created_at = target.created_at
    profile = await db.get(Profile, profile_id)
    email, full_name = profile.email, profile.full_name
    if body.role != before:
        if before == UserRole.owner:
            owners = (
                await db.execute(
                    select(Membership.id).where(
                        Membership.organization_id == x_organization_id,
                        Membership.role == UserRole.owner,
                        Membership.id != target.id,
                    )
                )
            ).first()
            if owners is None:
                raise _member_error("ultimo_propietario")
        try:
            await db.execute(
                update(Membership)
                .where(Membership.id == target.id)
                .values(role=body.role)
            )
            await db.execute(
                insert(MembershipEvent).values(
                    organization_id=x_organization_id,
                    actor_profile_id=current_profile.id,
                    target_profile_id=profile_id,
                    action="role_changed",
                    role_before=before,
                    role_after=body.role,
                )
            )
            await db.commit()
        except DBAPIError as exc:
            await db.rollback()
            code = _guard_code(exc)
            if code is None:
                raise
            raise _member_error(code) from exc
    return OrganizationMemberOut(
        profile_id=profile_id,
        email=email,
        full_name=target.display_name or full_name,
        role=body.role,
        created_at=member_created_at,
        job_title=target.job_title,
        area=target.area,
        display_name=target.display_name,
    )


class MemberDetailsUpdate(BaseModel):
    """Cargo, área y nombre para mostrar. Un campo omitido no se toca; `null` o vacío lo borra."""

    job_title: str | None = None
    area: str | None = None
    display_name: str | None = None

    @field_validator("job_title", "area", "display_name", mode="before")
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


@router.patch("/members/{profile_id}/details", response_model=OrganizationMemberOut)
async def change_member_details(
    profile_id: uuid.UUID,
    body: MemberDetailsUpdate,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> OrganizationMemberOut:
    """Edita cargo, área y nombre para mostrar de una persona. Solo quien administra personas.

    El Propietario edita a cualquiera, incluido él mismo. El Administrador edita sus propios
    datos y los de Editores y Lectores, nunca los de otro Administrador ni del Propietario.
    No cambia el rol. Cada cambio efectivo queda en el historial (`details_changed`) con
    quién lo hizo y el valor anterior y el nuevo de cada campo.
    """
    actor = (
        await db.execute(
            select(Membership).where(
                Membership.organization_id == x_organization_id,
                Membership.profile_id == current_profile.id,
            )
        )
    ).scalar_one_or_none()
    target = (
        await db.execute(
            select(Membership)
            .where(
                Membership.organization_id == x_organization_id,
                Membership.profile_id == profile_id,
            )
            .with_for_update()
        )
    ).scalar_one_or_none()
    if actor is None:
        raise _member_error("sin_facultad_miembros")
    if target is None:
        raise _member_error("miembro_no_encontrado")
    if (
        actor.role == UserRole.admin
        and target.profile_id != actor.profile_id
        and target.role not in (UserRole.editor, UserRole.viewer)
    ):
        raise _member_error("jerarquia_roles")
    # Se leen los datos antes de confirmar: tras el commit la sesión pierde el contexto de RLS.
    profile = await db.get(Profile, profile_id)
    email, full_name = profile.email, profile.full_name
    role, member_created_at = target.role, target.created_at
    job_title, area, display_name = target.job_title, target.area, target.display_name
    values = {k: getattr(body, k) for k in body.model_fields_set}
    current = {
        "job_title": job_title,
        "area": area,
        "display_name": display_name,
    }
    changes = {
        k: {"before": current[k], "after": v}
        for k, v in values.items()
        if v != current[k]
    }
    actor_profile_id = current_profile.id
    if changes:
        await db.execute(
            update(Membership)
            .where(Membership.id == target.id)
            .values(**{k: values[k] for k in changes})
        )
        await db.execute(
            insert(MembershipEvent).values(
                organization_id=x_organization_id,
                actor_profile_id=actor_profile_id,
                target_profile_id=profile_id,
                action="details_changed",
                role_before=role,
                role_after=role,
                details=changes,
            )
        )
        await db.commit()
        job_title = values.get("job_title", job_title)
        area = values.get("area", area)
        display_name = values.get("display_name", display_name)
    return OrganizationMemberOut(
        profile_id=profile_id,
        email=email,
        full_name=display_name or full_name,
        role=role,
        created_at=member_created_at,
        job_title=job_title,
        area=area,
        display_name=display_name,
    )


@router.delete("/members/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    profile_id: uuid.UUID,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Quita a otra persona de la organización (no borra su cuenta ni sus aportes)."""
    target, _ = await _manageable_target(
        db, x_organization_id, current_profile, profile_id
    )
    if target.role == UserRole.owner:
        others = (
            await db.execute(
                select(Membership.id).where(
                    Membership.organization_id == x_organization_id,
                    Membership.role == UserRole.owner,
                    Membership.id != target.id,
                )
            )
        ).first()
        if others is None:
            raise _member_error("ultimo_propietario")
    try:
        await db.execute(
            insert(MembershipEvent).values(
                organization_id=x_organization_id,
                actor_profile_id=current_profile.id,
                target_profile_id=profile_id,
                action="removed",
                role_before=target.role,
                role_after=None,
            )
        )
        await db.execute(delete(Membership).where(Membership.id == target.id))
        await db.commit()
    except DBAPIError as exc:
        await db.rollback()
        code = _guard_code(exc)
        if code is None:
            raise
        raise _member_error(code) from exc


class MemberFunctionOut(BaseModel):
    """Estado de una función (revisar o decidir) de una persona en una evaluación."""

    profile_id: uuid.UUID
    treatment_id: uuid.UUID
    treatment_name: str
    assessment_id: uuid.UUID
    assessment_version: int
    document: Literal["eipd", "base", "infancia"]
    function: Literal["revision", "decision"]
    state: Literal["vigente", "vencida", "revocada"]
    expires_at: datetime | None = None
    quality: Literal["responsable", "encargado"] | None = None
    # Fecha y hora del último registro de esta función (otorgada o revocada).
    registered_at: datetime


@router.get("/members/functions", response_model=list[MemberFunctionOut])
async def list_member_functions(
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> list[MemberFunctionOut]:
    """Funciones de revisión y decisión de cada persona en toda la organización (U2).

    Solo lectura y solo para quien administra personas. Devuelve el último estado
    registrado de cada función; no la revoca ni la otorga, y no acredita cumplimiento.
    """
    rows = await member_functions_service.member_functions(db, x_organization_id)
    return [MemberFunctionOut(**row) for row in rows]


@router.get("/members/events", response_model=list[MembershipEventOut])
async def list_member_events(
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> list[MembershipEventOut]:
    """Historial de cambios de rol, bajas y datos de personas (más reciente primero, máx. 100)."""
    actor = Profile.__table__.alias("actor")
    target = Profile.__table__.alias("target")
    actor_m = Membership.__table__.alias("actor_m")
    target_m = Membership.__table__.alias("target_m")
    rows = await db.execute(
        select(
            MembershipEvent,
            actor.c.email.label("actor_email"),
            func.coalesce(actor_m.c.display_name, actor.c.full_name).label(
                "actor_name"
            ),
            target.c.email.label("target_email"),
            func.coalesce(target_m.c.display_name, target.c.full_name).label(
                "target_name"
            ),
        )
        .join(actor, actor.c.id == MembershipEvent.actor_profile_id)
        .join(target, target.c.id == MembershipEvent.target_profile_id)
        .outerjoin(
            actor_m,
            (actor_m.c.organization_id == MembershipEvent.organization_id)
            & (actor_m.c.profile_id == MembershipEvent.actor_profile_id),
        )
        .outerjoin(
            target_m,
            (target_m.c.organization_id == MembershipEvent.organization_id)
            & (target_m.c.profile_id == MembershipEvent.target_profile_id),
        )
        .where(MembershipEvent.organization_id == x_organization_id)
        .order_by(MembershipEvent.created_at.desc(), MembershipEvent.id.desc())
        .limit(100)
    )
    return [
        MembershipEventOut(
            id=e.id,
            action=e.action,
            actor_profile_id=e.actor_profile_id,
            actor_email=actor_email,
            actor_name=actor_name,
            target_profile_id=e.target_profile_id,
            target_email=target_email,
            target_name=target_name,
            role_before=e.role_before,
            role_after=e.role_after,
            details=e.details,
            created_at=e.created_at,
        )
        for e, actor_email, actor_name, target_email, target_name in rows.all()
    ]
