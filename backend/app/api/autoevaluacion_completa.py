"""Autoevaluación completa (F4a): evaluación por organización.

Leer exige `view_content` (con suscripción suspendida o cancelada los datos se conservan y se
leen); escribir exige `edit_content` y suscripción activa o en gracia. El Lector solo consulta.
"""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, field_validator, model_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_active_subscription, require_permission
from app.db.models import Profile
from app.db.session import get_db
from app.services import org_self_assessment as svc
from app.services import self_assessment as essential
from app.services.authorization import Permission

router = APIRouter(prefix="/autoevaluacion/completa", tags=["autoevaluacion-completa"])

OrgHeader = Annotated[uuid.UUID, Header()]


class HelpOut(BaseModel):
    meaning: str
    examples: list[str]
    partial: str


class QuestionOut(BaseModel):
    id: str
    article: str
    text: str
    nature: str
    applies_if: str
    evidence: str
    corrective_action: str
    interpretive_note: str
    help: HelpOut | None = None


class SectionOut(BaseModel):
    id: str
    title: str
    articles: str
    questions: list[QuestionOut]


class FlagOut(BaseModel):
    code: str
    label: str


class CatalogOut(BaseModel):
    catalog_version: str
    catalog_status: str
    legal_caveat: str
    help_disclaimer: str | None = None
    flags: list[FlagOut]
    sections: list[SectionOut]


class ScopeOut(BaseModel):
    flag_code: str
    status: str
    rationale: str | None
    source: str | None
    decided_at: datetime | None


class AnswerOut(BaseModel):
    question_id: str
    answer: str
    note: str | None
    answered_at: datetime


class IndexOut(BaseModel):
    total: int
    answered: int
    yes: int
    partial: int
    no: int
    na: int
    value: float | None
    provisional: bool


class ConditionalProgressOut(IndexOut):
    catalog_total: int
    pending_questions: int
    not_applicable_questions: int


class ComplementaryOut(BaseModel):
    total: int
    answered: int


class ProgressOut(BaseModel):
    general: IndexOut
    conditional: ConditionalProgressOut
    complementary: ComplementaryOut
    scope_pending_flags: int
    scope_total_flags: int


class EvaluationOut(BaseModel):
    id: uuid.UUID | None
    catalog_version: str
    scope: list[ScopeOut]
    answers: list[AnswerOut]
    progress: ProgressOut
    free_answers_available: int


class ScopeIn(BaseModel):
    status: Literal["aplicable", "no_aplicable", "pendiente"]
    rationale: str | None = None
    source: str | None = None

    @field_validator("rationale", "source", mode="before")
    @classmethod
    def _clean(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Debe ser texto.")
        return value.strip() or None

    @model_validator(mode="after")
    def _validate(self):
        if self.rationale and len(self.rationale) > 1000:
            raise ValueError("El motivo admite hasta 1000 caracteres.")
        if self.source and len(self.source) > 500:
            raise ValueError("El respaldo admite hasta 500 caracteres.")
        if self.status == "no_aplicable" and not self.rationale:
            raise ValueError("«No aplicable» exige indicar el motivo.")
        return self


class AnswerIn(BaseModel):
    answer: Literal["yes", "partial", "no", "na"]
    note: str | None = None
    change_reason: str | None = None

    @field_validator("change_reason", mode="before")
    @classmethod
    def _clean_reason(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Debe ser texto.")
        value = value.strip()
        if len(value) > 1000:
            raise ValueError("Máximo 1000 caracteres.")
        return value or None

    @field_validator("note", mode="before")
    @classmethod
    def _clean_note(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Debe ser texto.")
        value = value.strip()
        if len(value) > 1000:
            raise ValueError("Máximo 1000 caracteres.")
        return value or None


class ImportOut(BaseModel):
    imported: int
    evaluation: EvaluationOut


async def _version(db: AsyncSession):
    try:
        return await essential.current_catalog_version(db)
    except essential.EssentialUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/catalogo", response_model=CatalogOut)
async def get_catalog(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
) -> CatalogOut:
    """Las 86 preguntas con evidencia esperada y acción correctiva, y los supuestos."""
    version = await _version(db)
    data = await svc.catalog_full(db, version)
    return CatalogOut(
        catalog_version=version.version,
        catalog_status=version.status,
        legal_caveat=version.legal_caveat,
        help_disclaimer=essential.help_disclaimer(version.version),
        **data,
    )


@router.get("", response_model=EvaluationOut)
async def get_evaluation(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
) -> EvaluationOut:
    """La evaluación de la organización; si aún no existe, un estado vacío (no se crea al leer)."""
    version = await _version(db)
    return EvaluationOut(
        **await svc.build_evaluation(db, x_organization_id, version, profile.id)
    )


@router.put(
    "/supuestos/{flag_code}",
    response_model=EvaluationOut,
    dependencies=[Depends(require_active_subscription)],
)
async def put_scope(
    flag_code: str,
    body: ScopeIn,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
) -> EvaluationOut:
    """Decide un supuesto. Cambiarlo nunca borra respuestas ni notas."""
    version = await _version(db)
    assessment = await svc.get_or_create_assessment(
        db, x_organization_id, version.id, profile.id
    )
    try:
        await svc.save_scope(
            db,
            assessment,
            flag_code,
            body.status,
            body.rationale,
            body.source,
            profile.id,
        )
    except svc.UnknownFlag as exc:
        raise HTTPException(status_code=404, detail="Ese supuesto no existe.") from exc
    except svc.ChangeReasonRequired as exc:
        raise HTTPException(
            status_code=422,
            detail="Para cambiar una decisión ya guardada indica el motivo del cambio.",
        ) from exc
    await db.flush()
    return EvaluationOut(
        **await svc.build_evaluation(
            db, x_organization_id, version, profile.id, assessment
        )
    )


@router.put(
    "/respuestas/{question_id}",
    response_model=EvaluationOut,
    dependencies=[Depends(require_active_subscription)],
)
async def put_answer(
    question_id: str,
    body: AnswerIn,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
) -> EvaluationOut:
    """Guarda o corrige una respuesta. Las condicionadas exigen su supuesto en «aplicable»."""
    version = await _version(db)
    assessment = await svc.get_or_create_assessment(
        db, x_organization_id, version.id, profile.id
    )
    try:
        await svc.save_answer(
            db,
            assessment,
            question_id,
            body.answer,
            body.note,
            profile.id,
            body.change_reason,
        )
    except svc.UnknownQuestion as exc:
        raise HTTPException(status_code=404, detail="Esa pregunta no existe.") from exc
    except svc.ChangeReasonRequired as exc:
        raise HTTPException(
            status_code=422,
            detail="Para cambiar una respuesta ya guardada indica el motivo del cambio.",
        ) from exc
    except svc.ScopeNotApplicable as exc:
        raise HTTPException(
            status_code=409,
            detail="Primero define el supuesto de esta pregunta como «Aplicable».",
        ) from exc
    await db.flush()
    return EvaluationOut(
        **await svc.build_evaluation(
            db, x_organization_id, version, profile.id, assessment
        )
    )


@router.post(
    "/importar-esencial",
    response_model=ImportOut,
    dependencies=[Depends(require_active_subscription)],
)
async def import_essential(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
) -> ImportOut:
    """Copia, una sola vez, las respuestas de la prueba gratuita de esta persona."""
    version = await _version(db)
    assessment = await svc.get_or_create_assessment(
        db, x_organization_id, version.id, profile.id
    )
    try:
        count = await svc.import_essential(db, assessment, profile.id)
        await db.flush()
    except (svc.ImportNotAllowed, IntegrityError) as exc:
        raise HTTPException(
            status_code=409,
            detail="No hay respuestas de la prueba gratuita para traer, o ya se trajeron.",
        ) from exc
    return ImportOut(
        imported=count,
        evaluation=EvaluationOut(
            **await svc.build_evaluation(
                db, x_organization_id, version, profile.id, assessment
            )
        ),
    )
