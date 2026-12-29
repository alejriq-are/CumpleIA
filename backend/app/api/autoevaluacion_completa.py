"""Autoevaluación completa (F4a): evaluación por organización.

Leer exige `view_content` (con suscripción suspendida o cancelada los datos se conservan y se
leen); escribir exige `edit_content` y suscripción activa o en gracia. El Lector solo consulta.
"""

import uuid
from datetime import date, datetime
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, field_validator, model_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_active_subscription, require_permission
from app.db.models import Profile
from app.db.session import get_db
from app.schemas.org_self_assessment_circuit import (
    OrgSelfAssessmentDecisionAuthority,
    OrgSelfAssessmentDecisionRegister,
    OrgSelfAssessmentReviewAuthority,
    OrgSelfAssessmentReviewRegister,
)
from app.schemas.org_self_assessment_versions import OrgSelfAssessmentVersionRegister
from app.services import org_self_assessment as svc
from app.services import org_self_assessment_circuit as circuit_svc
from app.services import org_self_assessment_versions as versions_svc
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
    base_risk: str
    criterion: str | None = None
    criterion_name: str | None = None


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


class LastChangeOut(BaseModel):
    at: datetime
    by: str | None
    reason: str


class AnswerOut(BaseModel):
    question_id: str
    answer: str
    note: str | None
    answered_at: datetime
    last_change: LastChangeOut | None = None


class OverrideOut(BaseModel):
    question_id: str
    status: str
    rationale: str | None
    decided_at: datetime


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
    general_not_applicable_questions: int = 0
    scope_pending_flags: int
    scope_total_flags: int


class EvaluationOut(BaseModel):
    id: uuid.UUID | None
    catalog_version: str
    scope: list[ScopeOut]
    answers: list[AnswerOut]
    progress: ProgressOut
    question_overrides: list[OverrideOut] = []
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


class OverrideIn(BaseModel):
    status: Literal["aplicable", "no_aplicable", "automatico"]
    rationale: str | None = None

    @field_validator("rationale", mode="before")
    @classmethod
    def _clean(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Debe ser texto.")
        value = value.strip()
        if len(value) > 1000:
            raise ValueError("El motivo admite hasta 1000 caracteres.")
        return value or None

    @model_validator(mode="after")
    def _validate(self):
        if self.status != "automatico" and not self.rationale:
            raise ValueError("La anulación exige indicar el motivo.")
        return self


def _clean_text(value, limit: int):
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Debe ser texto.")
    value = value.strip()
    if len(value) > limit:
        raise ValueError(f"Máximo {limit} caracteres.")
    return value or None


class PlanIn(BaseModel):
    risk_adjusted: Literal["alto", "medio", "bajo"] | None = None
    risk_reason: str | None = None
    owner: str | None = None
    agreed_due: date | None = None
    agreed_due_reason: str | None = None
    status: Literal["pendiente", "en_curso", "hecha", "descartada"] = "pendiente"
    status_reason: str | None = None
    evidence_ref: str | None = None

    @field_validator("risk_reason", "agreed_due_reason", "status_reason", mode="before")
    @classmethod
    def _clean_reasons(cls, value):
        return _clean_text(value, 1000)

    @field_validator("owner", mode="before")
    @classmethod
    def _clean_owner(cls, value):
        return _clean_text(value, 200)

    @field_validator("evidence_ref", mode="before")
    @classmethod
    def _clean_evidence(cls, value):
        return _clean_text(value, 500)


class PlanOut(BaseModel):
    risk_adjusted: str | None
    risk_reason: str | None
    owner: str | None
    agreed_due: date | None
    agreed_due_reason: str | None
    status: str
    status_reason: str | None
    evidence_ref: str | None


class GapOut(BaseModel):
    question_id: str
    section_id: str
    article: str
    text: str
    nature: str
    answer: str
    note: str | None
    corrective_action: str
    last_change: LastChangeOut | None = None
    base_risk: str
    criterion: str | None = None
    criterion_name: str | None = None
    risk: str
    recommended_due: date
    plan: PlanOut | None


class OpportunityOut(BaseModel):
    question_id: str
    article: str
    text: str
    nature: str
    answer: str
    note: str | None
    corrective_action: str
    last_change: LastChangeOut | None = None


class ResultsSummaryOut(BaseModel):
    gaps_total: int
    gaps_by_risk: dict[str, int]
    opportunities_total: int
    unanswered_applicable_questions: int
    pending_questions: int
    pending_flags: int
    declared_compliant_pending_check: int


class ResultsOut(BaseModel):
    catalog_version: str
    legal_caveat: str
    assessment_date: date
    effective_date: date
    before_effective: bool
    deadline_policy: dict
    summary: ResultsSummaryOut
    gaps: list[GapOut]
    opportunities: list[OpportunityOut]


def _today() -> date:
    return datetime.now(ZoneInfo("America/Santiago")).date()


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
            detail="Esta pregunta no está aplicable: define su supuesto como «Aplicable» "
            "o revisa la anulación de la pregunta.",
        ) from exc
    await db.flush()
    return EvaluationOut(
        **await svc.build_evaluation(
            db, x_organization_id, version, profile.id, assessment
        )
    )


@router.put(
    "/anulaciones/{question_id}",
    response_model=EvaluationOut,
    dependencies=[Depends(require_active_subscription)],
)
async def put_override(
    question_id: str,
    body: OverrideIn,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
) -> EvaluationOut:
    """Anula la aplicabilidad de una pregunta legal (con motivo). «automatico» vuelve a la
    regla normal. Nunca borra respuestas ni notas."""
    version = await _version(db)
    assessment = await svc.get_or_create_assessment(
        db, x_organization_id, version.id, profile.id
    )
    try:
        await svc.save_override(
            db, assessment, question_id, body.status, body.rationale, profile.id
        )
    except svc.UnknownQuestion as exc:
        raise HTTPException(status_code=404, detail="Esa pregunta no existe.") from exc
    except svc.NotLegalQuestion as exc:
        raise HTTPException(
            status_code=422,
            detail="Solo las preguntas legales admiten anular su aplicabilidad.",
        ) from exc
    except svc.ChangeReasonRequired as exc:
        raise HTTPException(
            status_code=422,
            detail="Para volver a la regla normal indica el motivo del cambio.",
        ) from exc
    await db.flush()
    return EvaluationOut(
        **await svc.build_evaluation(
            db, x_organization_id, version, profile.id, assessment
        )
    )


@router.get("/resultados", response_model=ResultsOut)
async def get_results(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
) -> ResultsOut:
    """Brechas legales confirmadas (con riesgo y fecha recomendada), oportunidades de mejora y
    pendientes. No crea nada."""
    version = await _version(db)
    return ResultsOut(
        **await svc.build_results(db, x_organization_id, version, _today())
    )


@router.put(
    "/plan/{question_id}",
    response_model=ResultsOut,
    dependencies=[Depends(require_active_subscription)],
)
async def put_plan(
    question_id: str,
    body: PlanIn,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.edit_content)),
    db: AsyncSession = Depends(get_db),
) -> ResultsOut:
    """Guarda el plan de remediación de una pregunta legal."""
    version = await _version(db)
    assessment = await svc.get_or_create_assessment(
        db, x_organization_id, version.id, profile.id
    )
    today = _today()
    try:
        await svc.save_plan(
            db,
            assessment,
            version,
            question_id,
            body.model_dump(),
            profile.id,
            today,
        )
    except svc.UnknownQuestion as exc:
        raise HTTPException(status_code=404, detail="Esa pregunta no existe.") from exc
    except svc.NotLegalQuestion as exc:
        raise HTTPException(
            status_code=422,
            detail="Solo las preguntas legales tienen plan de remediación.",
        ) from exc
    except svc.PlanInvalid as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    await db.flush()
    return ResultsOut(
        **await svc.build_results(db, x_organization_id, version, today, assessment)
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


# --- F5c: versiones registradas (inmutables) ----------------------------------------------------


@router.get("/versiones")
async def list_versions(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    """Historial de versiones registradas de esta organización (más antigua primero)."""
    version = await _version(db)
    assessment = await svc.find_assessment(db, x_organization_id, version.id)
    items = await versions_svc.history(
        db, x_organization_id, None if assessment is None else assessment.id
    )
    if assessment is None:
        return items
    return await circuit_svc.enrich(db, x_organization_id, assessment.id, items)


@router.get("/versiones/vista-previa")
async def preview_version(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    """Lo que se congelaría hoy, con la huella y el número vigente para registrar. No escribe."""
    version = await _version(db)
    return await versions_svc.preview(
        db, x_organization_id, version, _today(), profile.id
    )


@router.post(
    "/versiones",
    status_code=201,
    dependencies=[Depends(require_active_subscription)],
)
async def register_version(
    body: OrgSelfAssessmentVersionRegister,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.register_document)),
    db: AsyncSession = Depends(get_db),
):
    """Registra una versión inmutable de lo ya guardado. Idempotente por `request_id`."""
    version = await _version(db)
    return await versions_svc.register(
        db, x_organization_id, version, _today(), profile.id, body
    )


@router.get("/versiones/{version_id}")
async def get_version(
    version_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    """Una versión registrada con su contenido; el servidor verifica la huella al leer."""
    return await versions_svc.detail(db, x_organization_id, version_id)


# --- F5d: revisión y decisión sobre una versión registrada ---------------------------------------


async def _assessment_id(db: AsyncSession, org: uuid.UUID) -> uuid.UUID:
    version = await _version(db)
    assessment = await svc.find_assessment(db, org, version.id)
    if assessment is None:
        raise HTTPException(status_code=404, detail="Todavía no hay evaluación")
    return assessment.id


@router.get("/funciones/revision")
async def review_authorities(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.authorities(db, x_organization_id, aid, "review")


@router.post(
    "/funciones/revision",
    status_code=201,
    dependencies=[Depends(require_active_subscription)],
)
async def grant_review_authority(
    body: OrgSelfAssessmentReviewAuthority,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.designate(
        db, x_organization_id, aid, profile.id, "review", body
    )


@router.get("/funciones/decision")
async def decision_authorities(
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.authorities(db, x_organization_id, aid, "decision")


@router.post(
    "/funciones/decision",
    status_code=201,
    dependencies=[Depends(require_active_subscription)],
)
async def grant_decision_authority(
    body: OrgSelfAssessmentDecisionAuthority,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.manage_members)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.designate(
        db, x_organization_id, aid, profile.id, "decision", body
    )


@router.get("/versiones/{version_id}/estado-revision")
async def review_state(
    version_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.review_state(
        db, x_organization_id, aid, version_id, profile.id
    )


@router.post(
    "/versiones/{version_id}/revisiones",
    status_code=201,
    dependencies=[Depends(require_active_subscription)],
)
async def register_review(
    version_id: uuid.UUID,
    body: OrgSelfAssessmentReviewRegister,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.record_review(
        db, x_organization_id, aid, version_id, profile.id, body
    )


@router.get("/versiones/{version_id}/revisiones/{request_id}")
async def lookup_review(
    version_id: uuid.UUID,
    request_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.lookup(
        db, x_organization_id, aid, version_id, profile.id, request_id, "review"
    )


@router.get("/versiones/{version_id}/estado-decision")
async def decision_state(
    version_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.decision_state(
        db, x_organization_id, aid, version_id, profile.id
    )


@router.post(
    "/versiones/{version_id}/decisiones",
    status_code=201,
    dependencies=[Depends(require_active_subscription)],
)
async def register_decision(
    version_id: uuid.UUID,
    body: OrgSelfAssessmentDecisionRegister,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.record_decision(
        db, x_organization_id, aid, version_id, profile.id, body
    )


@router.get("/versiones/{version_id}/decisiones/{request_id}")
async def lookup_decision(
    version_id: uuid.UUID,
    request_id: uuid.UUID,
    x_organization_id: OrgHeader,
    profile: Profile = Depends(require_permission(Permission.view_content)),
    db: AsyncSession = Depends(get_db),
):
    aid = await _assessment_id(db, x_organization_id)
    return await circuit_svc.lookup(
        db, x_organization_id, aid, version_id, profile.id, request_id, "decision"
    )
