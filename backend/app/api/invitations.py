"""Invitaciones a la organización por enlace de un solo uso (R2).

Quien administra crea una invitación para un correo y un rol; el código se devuelve UNA vez
(en la base solo queda su huella sha256) y vence a los 7 días. La persona invitada abre el
enlace, ingresa con ese mismo correo y la acepta. La aplicación no envía correos.

El Propietario invita como Administrador, Editor o Lector; el Administrador, solo como Editor
o Lector. Nunca se invita como Propietario. La aceptación corre en la base (función
SECURITY DEFINER) porque quien acepta todavía no es miembro y RLS no le deja ver la invitación.
"""

import hashlib
import re
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, insert, select, text, update
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentProfile, _bearer, require_permission
from app.core.security import extract_auth_identity
from app.db.models import Membership, OrganizationInvitation, Profile, UserRole
from app.db.session import get_db
from app.services.authorization import Permission

router = APIRouter(tags=["invitaciones"])

INVITATION_DAYS = 7
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_CODE = re.compile(r"^[A-Za-z0-9_-]{20,100}$")
_INVITABLE = {UserRole.admin, UserRole.editor, UserRole.viewer}

_ERRORS: dict[str, tuple[int, str]] = {
    "invitacion_no_valida": (
        404,
        "La invitación no es válida, ya fue usada, fue cancelada o caducó. "
        "Pide una nueva a quien administra la organización.",
    ),
    "correo_no_coincide": (
        403,
        "Esta invitación es para otro correo. Inicia sesión con la cuenta a la que fue enviada.",
    ),
    "ya_es_miembro": (409, "Esa cuenta ya pertenece a la organización."),
    "rol_no_invitable": (
        422,
        "Solo se puede invitar como Administrador, Editor o Lector.",
    ),
    "jerarquia_roles": (403, "Un Administrador solo invita Editores y Lectores."),
    "invitacion_en_curso": (
        409,
        "Ya hay una invitación pendiente para ese correo que se está procesando. "
        "Actualiza la lista e inténtalo de nuevo.",
    ),
    "correo_invalido": (422, "Escribe un correo electrónico válido."),
    "invitacion_no_encontrada": (404, "No se encontró esa invitación pendiente."),
    "sin_sesion": (401, "Vuelve a iniciar sesión."),
}

_INSUFFICIENT_PRIVILEGE = "42501"
_UNIQUE_VIOLATION = "23505"


def _error(code: str) -> HTTPException:
    status_code, message = _ERRORS[code]
    return HTTPException(
        status_code=status_code, detail={"code": code, "message": message}
    )


def _db_code(exc: DBAPIError) -> str | None:
    text_ = str(exc.orig)
    return next((c for c in _ERRORS if c in text_), None)


def _hash(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


def _clean_code(code: str) -> str:
    code = code.strip()
    if not _CODE.match(code):
        raise _error("invitacion_no_valida")
    return code


def _mask(email: str) -> str:
    local, _, domain = email.partition("@")
    return f"{local[:1]}***@{domain}"


class InvitationCreate(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    role: UserRole
    # Opcionales: se aplican a la persona al aceptar la invitación.
    job_title: str | None = None
    area: str | None = None

    @field_validator("job_title", "area", mode="before")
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


class InvitationOut(BaseModel):
    id: uuid.UUID
    email: str
    role: UserRole
    state: str  # pending | expired | accepted | cancelled
    created_by_email: str
    created_at: datetime
    expires_at: datetime
    resolved_at: datetime | None
    job_title: str | None = None
    area: str | None = None


class InvitationCreated(InvitationOut):
    code: str  # se muestra una sola vez; en la base solo queda su huella


class CodeIn(BaseModel):
    code: str = Field(min_length=1, max_length=200)


class InvitationPreview(BaseModel):
    organization_name: str
    role: UserRole
    invited_email_hint: str
    email_matches: bool


class InvitationAccepted(BaseModel):
    organization_id: uuid.UUID
    role: UserRole


def _state(status_: str, expires_at: datetime) -> str:
    if status_ == "pending" and expires_at <= datetime.now(UTC):
        return "expired"
    return status_


@router.post(
    "/organizations/invitations",
    response_model=InvitationCreated,
    status_code=status.HTTP_201_CREATED,
)
async def create_invitation(
    body: InvitationCreate,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> InvitationCreated:
    email = body.email.strip().lower()
    if not _EMAIL.match(email):
        raise _error("correo_invalido")
    if body.role not in _INVITABLE:
        raise _error("rol_no_invitable")
    actor_role = (
        await db.execute(
            select(Membership.role).where(
                Membership.organization_id == x_organization_id,
                Membership.profile_id == current_profile.id,
            )
        )
    ).scalar_one_or_none()
    if actor_role == UserRole.admin and body.role == UserRole.admin:
        raise _error("jerarquia_roles")
    # Un Administrador no puede reemplazar la invitación pendiente de otro Administrador.
    pending_role = (
        await db.execute(
            select(OrganizationInvitation.role).where(
                OrganizationInvitation.organization_id == x_organization_id,
                OrganizationInvitation.email == email,
                OrganizationInvitation.status == "pending",
            )
        )
    ).scalar_one_or_none()
    if actor_role == UserRole.admin and pending_role == UserRole.admin:
        raise _error("jerarquia_roles")
    already = (
        await db.execute(
            select(Membership.id)
            .join(Profile, Profile.id == Membership.profile_id)
            .where(
                Membership.organization_id == x_organization_id,
                func.lower(Profile.email) == email,
            )
        )
    ).first()
    if already is not None:
        raise _error("ya_es_miembro")

    code = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    actor_id, actor_email = current_profile.id, current_profile.email
    try:
        # Una invitación pendiente anterior al mismo correo queda reemplazada.
        await db.execute(
            update(OrganizationInvitation)
            .where(
                OrganizationInvitation.organization_id == x_organization_id,
                OrganizationInvitation.email == email,
                OrganizationInvitation.status == "pending",
            )
            .values(
                status="cancelled", resolved_at=now, resolved_by_profile_id=actor_id
            )
        )
        row = (
            await db.execute(
                insert(OrganizationInvitation)
                .values(
                    organization_id=x_organization_id,
                    email=email,
                    role=body.role,
                    job_title=body.job_title,
                    area=body.area,
                    token_hash=_hash(code),
                    created_by_profile_id=actor_id,
                    expires_at=now + timedelta(days=INVITATION_DAYS),
                )
                .returning(
                    OrganizationInvitation.id,
                    OrganizationInvitation.created_at,
                    OrganizationInvitation.expires_at,
                )
            )
        ).one()
        await db.commit()
    except (IntegrityError, DBAPIError) as exc:
        await db.rollback()
        sqlstate = getattr(exc.orig, "sqlstate", None) or getattr(
            exc.orig, "pgcode", None
        )
        if sqlstate == _INSUFFICIENT_PRIVILEGE:
            raise _error("jerarquia_roles") from exc
        if sqlstate != _UNIQUE_VIOLATION:
            # Fallo técnico (conexión, timeout, otra restricción): no se disfraza de regla de roles.
            raise
        # Dos invitaciones al mismo correo creadas a la vez: la otra ganó la carrera.
        raise _error("invitacion_en_curso") from exc
    return InvitationCreated(
        id=row.id,
        email=email,
        role=body.role,
        state="pending",
        created_by_email=actor_email,
        created_at=row.created_at,
        expires_at=row.expires_at,
        resolved_at=None,
        job_title=body.job_title,
        area=body.area,
        code=code,
    )


@router.get("/organizations/invitations", response_model=list[InvitationOut])
async def list_invitations(
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> list[InvitationOut]:
    """Invitaciones de la organización (más recientes primero, máximo 100)."""
    creator = Profile.__table__.alias("creator")
    rows = await db.execute(
        select(OrganizationInvitation, creator.c.email.label("creator_email"))
        .join(creator, creator.c.id == OrganizationInvitation.created_by_profile_id)
        .where(OrganizationInvitation.organization_id == x_organization_id)
        .order_by(
            OrganizationInvitation.created_at.desc(), OrganizationInvitation.id.desc()
        )
        .limit(100)
    )
    return [
        InvitationOut(
            id=i.id,
            email=i.email,
            role=i.role,
            state=_state(i.status, i.expires_at),
            created_by_email=creator_email,
            created_at=i.created_at,
            expires_at=i.expires_at,
            resolved_at=i.resolved_at,
            job_title=i.job_title,
            area=i.area,
        )
        for i, creator_email in rows.all()
    ]


@router.delete(
    "/organizations/invitations/{invitation_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def cancel_invitation(
    invitation_id: uuid.UUID,
    x_organization_id: Annotated[uuid.UUID, Header()],
    current_profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
) -> None:
    actor_id = current_profile.id
    result = await db.execute(
        update(OrganizationInvitation)
        .where(
            OrganizationInvitation.id == invitation_id,
            OrganizationInvitation.organization_id == x_organization_id,
            OrganizationInvitation.status == "pending",
        )
        .values(
            status="cancelled",
            resolved_at=datetime.now(UTC),
            resolved_by_profile_id=actor_id,
        )
    )
    if result.rowcount == 0:
        await db.rollback()
        raise _error("invitacion_no_encontrada")
    await db.commit()


@router.post("/invitations/preview", response_model=InvitationPreview)
async def preview_invitation(
    body: CodeIn,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> InvitationPreview:
    """Qué invitación es y si corresponde a la cuenta con sesión (sin revelar el correo)."""
    code = _clean_code(body.code)
    row = (
        await db.execute(
            text("SELECT * FROM invitation_preview(:h)"),
            {"h": _hash(code)},
        )
    ).first()
    if row is None:
        raise _error("invitacion_no_valida")
    identity = extract_auth_identity(credentials.credentials)  # type: ignore[union-attr]
    mine = (identity.email or "").strip().lower()
    return InvitationPreview(
        organization_name=row.organization_name,
        role=row.role,
        invited_email_hint=_mask(row.invited_email),
        email_matches=mine == row.invited_email,
    )


@router.post("/invitations/accept", response_model=InvitationAccepted)
async def accept_invitation(
    body: CodeIn,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> InvitationAccepted:
    """Acepta la invitación con la cuenta que tiene sesión (correo del token ya validado)."""
    code = _clean_code(body.code)
    identity = extract_auth_identity(credentials.credentials)  # type: ignore[union-attr]
    try:
        row = (
            await db.execute(
                text("SELECT * FROM accept_organization_invitation(:h, :e)"),
                {"h": _hash(code), "e": identity.email or ""},
            )
        ).one()
        organization_id, role = row.organization_id, UserRole(row.role)
        await db.commit()
    except DBAPIError as exc:
        await db.rollback()
        known = _db_code(exc)
        if known is None:
            raise
        raise _error(known) from exc
    return InvitationAccepted(organization_id=organization_id, role=role)
