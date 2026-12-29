"""Autoevaluación completa (F4a): supuestos, respuestas y avance por organización.

Reglas del catálogo `workflow`: las generales siempre aplican; las condicionadas solo con su
supuesto en «aplicable» (sin decisión = pendiente, que no se cuenta como cumplida); las
complementarias se muestran siempre y no puntúan brechas. Cambiar un supuesto nunca borra
respuestas ni notas. Este nivel no calcula riesgo, plazos ni plan (F5).
"""

import uuid
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import func

from app.db.assessment_catalog import (
    AssessmentCatalogFlag,
    AssessmentCatalogQuestion,
    AssessmentCatalogSection,
    AssessmentCatalogVersion,
)
from app.db.models import Profile
from app.db.org_self_assessment import (
    OrgSelfAssessment,
    OrgSelfAssessmentAnswer,
    OrgSelfAssessmentEvent,
    OrgSelfAssessmentQuestionOverride,
    OrgSelfAssessmentRemediation,
    OrgSelfAssessmentScope,
)
from app.db.self_assessment import SelfAssessment, SelfAssessmentAnswer
from app.services import self_assessment as essential
from app.services.risk_basis import risk_basis

GENERAL = "obligacion_legal"
CONDITIONAL = "obligacion_condicionada"
EXTRA = ("buena_practica", "compromiso_voluntario")
SCOPE_STATUSES = ("aplicable", "no_aplicable", "pendiente")
LEGAL = (GENERAL, CONDITIONAL)
RISKS = ("alto", "medio", "bajo")
PLAN_STATUSES = ("pendiente", "en_curso", "hecha", "descartada")


class UnknownFlag(LookupError):
    """El supuesto no existe en esta versión del catálogo."""


class UnknownQuestion(LookupError):
    """La pregunta no existe en esta versión del catálogo."""


class ScopeNotApplicable(RuntimeError):
    """La pregunta condicionada no se responde mientras su supuesto no esté «aplicable»."""


class ChangeReasonRequired(ValueError):
    """Cambiar una decisión ya tomada exige explicar el motivo."""


class NotLegalQuestion(ValueError):
    """Solo las preguntas legales (generales y condicionadas) tienen anulación y plan."""


class PlanInvalid(ValueError):
    """El plan de remediación no cumple las reglas (motivos, riesgo o estado)."""


class ImportNotAllowed(RuntimeError):
    """La importación de la prueba gratuita ya se hizo o la evaluación ya tiene respuestas."""


async def catalog_full(db: AsyncSession, version: AssessmentCatalogVersion) -> dict:
    """Catálogo completo para el nivel pagado: incluye evidencia esperada y acción correctiva."""
    flags = (
        await db.execute(
            select(AssessmentCatalogFlag.code, AssessmentCatalogFlag.label)
            .where(
                AssessmentCatalogFlag.version_id == version.id,
                AssessmentCatalogFlag.code != essential.GENERAL_FLAG,
            )
            .order_by(AssessmentCatalogFlag.position)
        )
    ).all()
    rows = (
        await db.execute(
            select(
                AssessmentCatalogSection.id,
                AssessmentCatalogSection.title,
                AssessmentCatalogSection.articles,
                AssessmentCatalogQuestion,
            )
            .join(
                AssessmentCatalogQuestion,
                (
                    AssessmentCatalogQuestion.version_id
                    == AssessmentCatalogSection.version_id
                )
                & (AssessmentCatalogQuestion.section_id == AssessmentCatalogSection.id),
            )
            .where(AssessmentCatalogSection.version_id == version.id)
            .order_by(
                AssessmentCatalogSection.position, AssessmentCatalogQuestion.position
            )
        )
    ).all()
    helps = essential.question_help(version.version)
    basis = risk_basis(version.version)
    sections: dict[str, dict] = {}
    for s_id, s_title, s_articles, q in rows:
        entry = basis["questions"].get(q.id) if basis else None
        section = sections.setdefault(
            s_id,
            {"id": s_id, "title": s_title, "articles": s_articles, "questions": []},
        )
        section["questions"].append(
            {
                "id": q.id,
                "article": q.article,
                "text": q.text,
                "nature": q.nature,
                "applies_if": q.applies_if,
                "evidence": q.evidence,
                "corrective_action": q.corrective_action,
                "interpretive_note": q.interpretive_note,
                "help": helps.get(q.id),
                "base_risk": q.base_risk,
                "criterion": entry["criterion"] if entry else None,
                "criterion_name": (
                    basis["criteria"][entry["criterion"]]["name"] if entry else None
                ),
            }
        )
    return {
        "flags": [{"code": code, "label": label} for code, label in flags],
        "sections": list(sections.values()),
    }


async def find_assessment(
    db: AsyncSession, organization_id: uuid.UUID, version_id: uuid.UUID
) -> OrgSelfAssessment | None:
    return await db.scalar(
        select(OrgSelfAssessment).where(
            OrgSelfAssessment.organization_id == organization_id,
            OrgSelfAssessment.catalog_version_id == version_id,
        )
    )


async def get_or_create_assessment(
    db: AsyncSession,
    organization_id: uuid.UUID,
    version_id: uuid.UUID,
    profile_id: uuid.UUID,
) -> OrgSelfAssessment:
    """Idempotente y seguro ante concurrencia (INSERT … ON CONFLICT DO NOTHING y SELECT)."""
    await db.execute(
        pg_insert(OrgSelfAssessment)
        .values(
            organization_id=organization_id,
            catalog_version_id=version_id,
            created_by=profile_id,
        )
        .on_conflict_do_nothing(
            index_elements=["organization_id", "catalog_version_id"]
        )
    )
    return await find_assessment(db, organization_id, version_id)


async def _add_event(
    db: AsyncSession,
    assessment: OrgSelfAssessment,
    event_type: str,
    subject: str,
    old: dict | None,
    new: dict | None,
    actor_id: uuid.UUID,
) -> None:
    db.add(
        OrgSelfAssessmentEvent(
            assessment_id=assessment.id,
            organization_id=assessment.organization_id,
            event_type=event_type,
            subject=subject,
            old_value=old,
            new_value=new,
            actor_id=actor_id,
        )
    )


def _scope_json(row: OrgSelfAssessmentScope | None) -> dict | None:
    if row is None:
        return None
    return {"status": row.status, "rationale": row.rationale, "source": row.source}


async def save_scope(
    db: AsyncSession,
    assessment: OrgSelfAssessment,
    flag_code: str,
    status: str,
    rationale: str | None,
    source: str | None,
    profile_id: uuid.UUID,
) -> None:
    exists = await db.scalar(
        select(AssessmentCatalogFlag.code).where(
            AssessmentCatalogFlag.version_id == assessment.catalog_version_id,
            AssessmentCatalogFlag.code == flag_code,
            AssessmentCatalogFlag.code != essential.GENERAL_FLAG,
        )
    )
    if exists is None:
        raise UnknownFlag(flag_code)
    current = await db.scalar(
        select(OrgSelfAssessmentScope).where(
            OrgSelfAssessmentScope.assessment_id == assessment.id,
            OrgSelfAssessmentScope.flag_code == flag_code,
        )
    )
    new = {"status": status, "rationale": rationale, "source": source}
    if current is not None and _scope_json(current) == new:
        return
    if (
        current is not None
        and current.status != "pendiente"
        and current.status != status
        and not rationale
    ):
        raise ChangeReasonRequired(flag_code)
    stmt = pg_insert(OrgSelfAssessmentScope).values(
        assessment_id=assessment.id,
        organization_id=assessment.organization_id,
        catalog_version_id=assessment.catalog_version_id,
        flag_code=flag_code,
        status=status,
        rationale=rationale,
        source=source,
        decided_by=profile_id,
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["assessment_id", "flag_code"],
            set_={
                "status": stmt.excluded.status,
                "rationale": stmt.excluded.rationale,
                "source": stmt.excluded.source,
                "decided_by": stmt.excluded.decided_by,
                "decided_at": func.now(),
            },
        )
    )
    await _add_event(
        db, assessment, "supuesto", flag_code, _scope_json(current), new, profile_id
    )
    assessment.updated_at = func.now()


async def save_answer(
    db: AsyncSession,
    assessment: OrgSelfAssessment,
    question_id: str,
    answer: str,
    note: str | None,
    profile_id: uuid.UUID,
    change_reason: str | None = None,
) -> None:
    question = await db.scalar(
        select(AssessmentCatalogQuestion).where(
            AssessmentCatalogQuestion.version_id == assessment.catalog_version_id,
            AssessmentCatalogQuestion.id == question_id,
        )
    )
    if question is None:
        raise UnknownQuestion(question_id)
    override = await db.scalar(
        select(OrgSelfAssessmentQuestionOverride.status).where(
            OrgSelfAssessmentQuestionOverride.assessment_id == assessment.id,
            OrgSelfAssessmentQuestionOverride.question_id == question_id,
        )
    )
    if override == "no_aplicable":
        raise ScopeNotApplicable(question_id)
    if question.nature == CONDITIONAL and override != "aplicable":
        status = await db.scalar(
            select(OrgSelfAssessmentScope.status).where(
                OrgSelfAssessmentScope.assessment_id == assessment.id,
                OrgSelfAssessmentScope.flag_code == question.applies_if,
            )
        )
        if status != "aplicable":
            raise ScopeNotApplicable(question.applies_if)
    current = await db.scalar(
        select(OrgSelfAssessmentAnswer).where(
            OrgSelfAssessmentAnswer.assessment_id == assessment.id,
            OrgSelfAssessmentAnswer.question_id == question_id,
        )
    )
    if current is not None and current.answer == answer and current.note == note:
        return
    changes_answer = current is not None and current.answer != answer
    if changes_answer and not change_reason:
        raise ChangeReasonRequired(question_id)
    stmt = pg_insert(OrgSelfAssessmentAnswer).values(
        assessment_id=assessment.id,
        organization_id=assessment.organization_id,
        catalog_version_id=assessment.catalog_version_id,
        question_id=question_id,
        answer=answer,
        note=note,
        answered_by=profile_id,
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["assessment_id", "question_id"],
            set_={
                "answer": stmt.excluded.answer,
                "note": stmt.excluded.note,
                "answered_by": stmt.excluded.answered_by,
                "answered_at": func.now(),
            },
        )
    )
    await _add_event(
        db,
        assessment,
        "respuesta",
        question_id,
        None if current is None else {"answer": current.answer, "note": current.note},
        {"answer": answer, "note": note}
        | ({"change_reason": change_reason} if changes_answer else {}),
        profile_id,
    )
    assessment.updated_at = func.now()


async def free_answers_available(
    db: AsyncSession,
    assessment: OrgSelfAssessment | None,
    version_id: uuid.UUID,
    profile_id: uuid.UUID,
) -> int:
    """Respuestas de la prueba gratuita de esta persona que aún pueden traerse (0 si no aplica)."""
    if assessment is not None:
        has_answers = await db.scalar(
            select(func.count()).where(
                OrgSelfAssessmentAnswer.assessment_id == assessment.id
            )
        )
        imported = await db.scalar(
            select(func.count()).where(
                OrgSelfAssessmentEvent.assessment_id == assessment.id,
                OrgSelfAssessmentEvent.event_type == "importacion",
            )
        )
        if has_answers or imported:
            return 0
    return (
        await db.scalar(
            select(func.count())
            .select_from(SelfAssessmentAnswer)
            .join(
                SelfAssessment, SelfAssessment.id == SelfAssessmentAnswer.assessment_id
            )
            .where(
                SelfAssessment.profile_id == profile_id,
                SelfAssessment.catalog_version_id == version_id,
            )
        )
        or 0
    )


async def import_essential(
    db: AsyncSession, assessment: OrgSelfAssessment, profile_id: uuid.UUID
) -> int:
    """Copia, una sola vez, las respuestas de la prueba gratuita de esta persona.

    No mueve nada: la prueba gratuita queda como estaba.
    """
    if (
        await free_answers_available(
            db, assessment, assessment.catalog_version_id, profile_id
        )
        == 0
    ):
        raise ImportNotAllowed()
    rows = (
        await db.execute(
            select(
                SelfAssessmentAnswer.question_id,
                SelfAssessmentAnswer.answer,
                SelfAssessmentAnswer.note,
            )
            .join(
                SelfAssessment, SelfAssessment.id == SelfAssessmentAnswer.assessment_id
            )
            .where(
                SelfAssessment.profile_id == profile_id,
                SelfAssessment.catalog_version_id == assessment.catalog_version_id,
            )
        )
    ).all()
    await db.execute(
        pg_insert(OrgSelfAssessmentAnswer)
        .values(
            [
                {
                    "assessment_id": assessment.id,
                    "organization_id": assessment.organization_id,
                    "catalog_version_id": assessment.catalog_version_id,
                    "question_id": question_id,
                    "answer": answer,
                    "note": note,
                    "answered_by": profile_id,
                }
                for question_id, answer, note in rows
            ]
        )
        .on_conflict_do_nothing(index_elements=["assessment_id", "question_id"])
    )
    await _add_event(
        db,
        assessment,
        "importacion",
        "esencial",
        None,
        {"count": len(rows)},
        profile_id,
    )
    assessment.updated_at = func.now()
    return len(rows)


async def last_changes(db: AsyncSession, assessment_id: uuid.UUID) -> dict[str, dict]:
    """Último cambio de respuesta con motivo, por pregunta (solo lectura, desde la auditoría).

    Devuelve {question_id: {at, by, reason}}; `by` es el nombre (o el correo) de quien lo hizo.
    """
    events = (
        await db.scalars(
            select(OrgSelfAssessmentEvent)
            .where(
                OrgSelfAssessmentEvent.assessment_id == assessment_id,
                OrgSelfAssessmentEvent.event_type == "respuesta",
                OrgSelfAssessmentEvent.new_value["change_reason"].astext.is_not(None),
            )
            .order_by(OrgSelfAssessmentEvent.created_at.desc())
        )
    ).all()
    latest: dict[str, OrgSelfAssessmentEvent] = {}
    for ev in events:
        latest.setdefault(ev.subject, ev)
    ids = {ev.actor_id for ev in latest.values()}
    names: dict[uuid.UUID, str] = {}
    if ids:
        rows = await db.execute(
            select(Profile.id, Profile.full_name, Profile.email).where(
                Profile.id.in_(ids)
            )
        )
        names = {r.id: ((r.full_name or "").strip() or r.email) for r in rows}
    return {
        q: {
            "at": ev.created_at,
            "by": names.get(ev.actor_id),
            "reason": ev.new_value["change_reason"],
        }
        for q, ev in latest.items()
    }


async def build_evaluation(
    db: AsyncSession,
    organization_id: uuid.UUID,
    version: AssessmentCatalogVersion,
    profile_id: uuid.UUID,
    assessment: OrgSelfAssessment | None = None,
) -> dict:
    """Estado de la evaluación: supuestos, respuestas y avance. No crea nada."""
    if assessment is None:
        assessment = await find_assessment(db, organization_id, version.id)
    questions = (
        await db.execute(
            select(
                AssessmentCatalogQuestion.id,
                AssessmentCatalogQuestion.nature,
                AssessmentCatalogQuestion.applies_if,
            ).where(AssessmentCatalogQuestion.version_id == version.id)
        )
    ).all()
    flags = (
        await db.scalars(
            select(AssessmentCatalogFlag.code)
            .where(
                AssessmentCatalogFlag.version_id == version.id,
                AssessmentCatalogFlag.code != essential.GENERAL_FLAG,
            )
            .order_by(AssessmentCatalogFlag.position)
        )
    ).all()
    answers: list[OrgSelfAssessmentAnswer] = []
    scopes: dict[str, OrgSelfAssessmentScope] = {}
    overrides: dict[str, OrgSelfAssessmentQuestionOverride] = {}
    changes: dict[str, dict] = {}
    if assessment is not None:
        overrides = await _overrides(db, assessment.id)
        changes = await last_changes(db, assessment.id)
        answers = list(
            (
                await db.scalars(
                    select(OrgSelfAssessmentAnswer)
                    .where(OrgSelfAssessmentAnswer.assessment_id == assessment.id)
                    .order_by(OrgSelfAssessmentAnswer.question_id)
                )
            ).all()
        )
        scopes = {
            s.flag_code: s
            for s in (
                await db.scalars(
                    select(OrgSelfAssessmentScope).where(
                        OrgSelfAssessmentScope.assessment_id == assessment.id
                    )
                )
            ).all()
        }
    status_of = {
        flag: (scopes[flag].status if flag in scopes else "pendiente") for flag in flags
    }
    answer_of = {a.question_id: a.answer for a in answers}
    extra_ids = [q.id for q in questions if q.nature in EXTRA]
    effective = {
        q.id: effective_status(q.nature, q.applies_if, status_of, overrides, q.id)
        for q in questions
        if q.nature in LEGAL
    }
    general_all = [q for q in questions if q.nature == GENERAL]
    general_ids = [q.id for q in general_all if effective[q.id] == "aplicable"]
    conditional = [q for q in questions if q.nature == CONDITIONAL]
    applicable = [q for q in conditional if effective[q.id] == "aplicable"]
    general_idx = essential.compute_index(
        [answer_of[i] for i in general_ids if i in answer_of], len(general_ids)
    )
    cond_idx = essential.compute_index(
        [answer_of[q.id] for q in applicable if q.id in answer_of], len(applicable)
    )
    extra_answers = [answer_of[i] for i in extra_ids if i in answer_of]
    return {
        "id": None if assessment is None else assessment.id,
        "catalog_version": version.version,
        "scope": [
            {
                "flag_code": flag,
                "status": status_of[flag],
                "rationale": scopes[flag].rationale if flag in scopes else None,
                "source": scopes[flag].source if flag in scopes else None,
                "decided_at": scopes[flag].decided_at if flag in scopes else None,
            }
            for flag in flags
        ],
        "answers": [
            {
                "question_id": a.question_id,
                "answer": a.answer,
                "note": a.note,
                "answered_at": a.answered_at,
                "last_change": changes.get(a.question_id),
            }
            for a in answers
        ],
        "progress": {
            "general": general_idx.__dict__,
            "conditional": {
                **cond_idx.__dict__,
                "catalog_total": len(conditional),
                "pending_questions": sum(
                    1 for q in conditional if effective[q.id] == "pendiente"
                ),
                "not_applicable_questions": sum(
                    1 for q in conditional if effective[q.id] == "no_aplicable"
                ),
            },
            "general_not_applicable_questions": sum(
                1 for q in general_all if effective[q.id] == "no_aplicable"
            ),
            "complementary": {
                "total": len(extra_ids),
                "answered": len(extra_answers),
            },
            "scope_pending_flags": sum(
                1 for flag in flags if status_of[flag] == "pendiente"
            ),
            "scope_total_flags": len(flags),
        },
        "question_overrides": [
            {
                "question_id": o.question_id,
                "status": o.status,
                "rationale": o.rationale,
                "decided_at": o.decided_at,
            }
            for o in sorted(overrides.values(), key=lambda row: row.question_id)
        ],
        "free_answers_available": await free_answers_available(
            db, assessment, version.id, profile_id
        ),
    }


# --- Aplicabilidad efectiva, anulación por pregunta y plan (F5a) -----------------------------


async def _overrides(
    db: AsyncSession, assessment_id: uuid.UUID
) -> dict[str, OrgSelfAssessmentQuestionOverride]:
    rows = await db.scalars(
        select(OrgSelfAssessmentQuestionOverride).where(
            OrgSelfAssessmentQuestionOverride.assessment_id == assessment_id
        )
    )
    return {row.question_id: row for row in rows.all()}


def effective_status(
    nature: str,
    applies_if: str,
    status_of: dict[str, str],
    overrides: dict[str, OrgSelfAssessmentQuestionOverride],
    question_id: str | None = None,
) -> str:
    """Aplicabilidad de una pregunta legal: la anulación explícita si existe; si no, las
    generales aplican y las condicionadas siguen a su supuesto (sin decisión = pendiente).
    """
    if question_id is not None:
        override = overrides.get(question_id)
        if override is not None and override.status != "automatico":
            return override.status
    if nature == GENERAL:
        return "aplicable"
    return status_of.get(applies_if, "pendiente")


async def save_override(
    db: AsyncSession,
    assessment: OrgSelfAssessment,
    question_id: str,
    status: str,
    rationale: str | None,
    profile_id: uuid.UUID,
) -> None:
    question = await db.scalar(
        select(AssessmentCatalogQuestion).where(
            AssessmentCatalogQuestion.version_id == assessment.catalog_version_id,
            AssessmentCatalogQuestion.id == question_id,
        )
    )
    if question is None:
        raise UnknownQuestion(question_id)
    if question.nature not in LEGAL:
        raise NotLegalQuestion(question_id)
    current = await db.scalar(
        select(OrgSelfAssessmentQuestionOverride).where(
            OrgSelfAssessmentQuestionOverride.assessment_id == assessment.id,
            OrgSelfAssessmentQuestionOverride.question_id == question_id,
        )
    )
    if current is None and status == "automatico":
        return
    if (
        current is not None
        and current.status == status
        and (current.rationale or None) == (rationale or None)
    ):
        return
    if status == "automatico" and not rationale:
        raise ChangeReasonRequired(question_id)
    new = {"status": status, "rationale": rationale}
    stmt = pg_insert(OrgSelfAssessmentQuestionOverride).values(
        assessment_id=assessment.id,
        organization_id=assessment.organization_id,
        catalog_version_id=assessment.catalog_version_id,
        question_id=question_id,
        status=status,
        rationale=rationale,
        decided_by=profile_id,
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["assessment_id", "question_id"],
            set_={
                "status": stmt.excluded.status,
                "rationale": stmt.excluded.rationale,
                "decided_by": stmt.excluded.decided_by,
                "decided_at": func.now(),
            },
        )
    )
    await _add_event(
        db,
        assessment,
        "anulacion",
        question_id,
        (
            None
            if current is None
            else {"status": current.status, "rationale": current.rationale}
        ),
        new,
        profile_id,
    )
    assessment.updated_at = func.now()


def recommended_due(
    risk: str, assessment_date: date, effective_date: date, policy: dict
) -> date:
    """Fecha recomendada según la política del catálogo (`default_schedule`, días corridos)."""
    if assessment_date < effective_date:
        rule = policy["before_effective"][risk]
        return effective_date + timedelta(days=rule["offset_days"])
    return assessment_date + timedelta(days=policy["after_effective"][risk])


def _plan_json(row: OrgSelfAssessmentRemediation | None) -> dict | None:
    if row is None:
        return None
    return {
        "risk_adjusted": row.risk_adjusted,
        "risk_reason": row.risk_reason,
        "owner": row.owner,
        "agreed_due": None if row.agreed_due is None else row.agreed_due.isoformat(),
        "agreed_due_reason": row.agreed_due_reason,
        "status": row.status,
        "status_reason": row.status_reason,
        "evidence_ref": row.evidence_ref,
    }


async def save_plan(
    db: AsyncSession,
    assessment: OrgSelfAssessment,
    version: AssessmentCatalogVersion,
    question_id: str,
    fields: dict,
    profile_id: uuid.UUID,
    today: date,
) -> None:
    """Guarda el plan de una pregunta legal. Reglas: un riesgo distinto del base exige motivo; una
    fecha distinta de la recomendada exige motivo; «descartada» exige motivo."""
    question = await db.scalar(
        select(AssessmentCatalogQuestion).where(
            AssessmentCatalogQuestion.version_id == version.id,
            AssessmentCatalogQuestion.id == question_id,
        )
    )
    if question is None:
        raise UnknownQuestion(question_id)
    if question.nature not in LEGAL:
        raise NotLegalQuestion(question_id)
    risk = fields["risk_adjusted"]
    if risk is not None and risk not in RISKS:
        raise PlanInvalid("El riesgo debe ser alto, medio o bajo.")
    if risk == question.base_risk:
        risk = None
    risk_reason = fields["risk_reason"] if risk is not None else None
    if risk is not None and not risk_reason:
        raise PlanInvalid(
            "Cambiar el riesgo respecto del base exige indicar el motivo."
        )
    status = fields["status"]
    if status not in PLAN_STATUSES:
        raise PlanInvalid("Estado no válido.")
    status_reason = fields["status_reason"] if status == "descartada" else None
    if status == "descartada" and not status_reason:
        raise PlanInvalid("Descartar una acción exige indicar el motivo.")
    agreed_due = fields["agreed_due"]
    agreed_due_reason = fields["agreed_due_reason"] if agreed_due is not None else None
    if agreed_due is not None:
        policy = version.catalog_json["default_schedule"]
        suggested = recommended_due(
            risk or question.base_risk, today, version.legal_effective_date, policy
        )
        if agreed_due != suggested and not agreed_due_reason:
            raise PlanInvalid(
                "Una fecha distinta de la recomendada exige indicar el motivo."
            )
        if agreed_due == suggested:
            agreed_due_reason = None
    values = {
        "risk_adjusted": risk,
        "risk_reason": risk_reason,
        "owner": fields["owner"],
        "agreed_due": agreed_due,
        "agreed_due_reason": agreed_due_reason,
        "status": status,
        "status_reason": status_reason,
        "evidence_ref": fields["evidence_ref"],
    }
    current = await db.scalar(
        select(OrgSelfAssessmentRemediation).where(
            OrgSelfAssessmentRemediation.assessment_id == assessment.id,
            OrgSelfAssessmentRemediation.question_id == question_id,
        )
    )
    new_json = {
        **values,
        "agreed_due": None if agreed_due is None else agreed_due.isoformat(),
    }
    if (
        current is None
        and not any(v is not None for k, v in values.items() if k != "status")
        and status == "pendiente"
    ):
        return
    if current is not None and _plan_json(current) == new_json:
        return
    stmt = pg_insert(OrgSelfAssessmentRemediation).values(
        assessment_id=assessment.id,
        organization_id=assessment.organization_id,
        catalog_version_id=assessment.catalog_version_id,
        question_id=question_id,
        updated_by=profile_id,
        **values,
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["assessment_id", "question_id"],
            set_={
                **{key: getattr(stmt.excluded, key) for key in values},
                "updated_by": stmt.excluded.updated_by,
                "updated_at": func.now(),
            },
        )
    )
    await _add_event(
        db, assessment, "plan", question_id, _plan_json(current), new_json, profile_id
    )
    assessment.updated_at = func.now()


async def build_results(
    db: AsyncSession,
    organization_id: uuid.UUID,
    version: AssessmentCatalogVersion,
    today: date,
    assessment: OrgSelfAssessment | None = None,
) -> dict:
    """Resultados: brechas legales confirmadas con riesgo y plazo, oportunidades de mejora y
    pendientes. Brecha = pregunta legal efectivamente aplicable respondida «No» o «Parcial».
    Las complementarias se informan aparte y no puntúan. No crea nada."""
    if assessment is None:
        assessment = await find_assessment(db, organization_id, version.id)
    questions = (
        await db.scalars(
            select(AssessmentCatalogQuestion)
            .where(AssessmentCatalogQuestion.version_id == version.id)
            .order_by(AssessmentCatalogQuestion.position)
        )
    ).all()
    flags = (
        await db.scalars(
            select(AssessmentCatalogFlag.code).where(
                AssessmentCatalogFlag.version_id == version.id,
                AssessmentCatalogFlag.code != essential.GENERAL_FLAG,
            )
        )
    ).all()
    answers: dict[str, OrgSelfAssessmentAnswer] = {}
    scopes: dict[str, str] = {}
    overrides: dict[str, OrgSelfAssessmentQuestionOverride] = {}
    plans: dict[str, OrgSelfAssessmentRemediation] = {}
    changes: dict[str, dict] = {}
    if assessment is not None:
        changes = await last_changes(db, assessment.id)
        answers = {
            a.question_id: a
            for a in (
                await db.scalars(
                    select(OrgSelfAssessmentAnswer).where(
                        OrgSelfAssessmentAnswer.assessment_id == assessment.id
                    )
                )
            ).all()
        }
        scopes = {
            sc.flag_code: sc.status
            for sc in (
                await db.scalars(
                    select(OrgSelfAssessmentScope).where(
                        OrgSelfAssessmentScope.assessment_id == assessment.id
                    )
                )
            ).all()
        }
        overrides = await _overrides(db, assessment.id)
        plans = {
            p.question_id: p
            for p in (
                await db.scalars(
                    select(OrgSelfAssessmentRemediation).where(
                        OrgSelfAssessmentRemediation.assessment_id == assessment.id
                    )
                )
            ).all()
        }
    status_of = {flag: scopes.get(flag, "pendiente") for flag in flags}
    policy = version.catalog_json["default_schedule"]
    effective_date = version.legal_effective_date
    basis = risk_basis(version.version)
    gaps: list[dict] = []
    opportunities: list[dict] = []
    unanswered = 0
    pending_questions = 0
    verified_pending = 0
    for q in questions:
        answer = answers.get(q.id)
        if q.nature in EXTRA:
            if answer is not None and answer.answer in ("no", "partial"):
                opportunities.append(
                    {
                        "question_id": q.id,
                        "article": q.article,
                        "text": q.text,
                        "nature": q.nature,
                        "answer": answer.answer,
                        "note": answer.note,
                        "corrective_action": q.corrective_action,
                        "last_change": changes.get(q.id),
                    }
                )
            continue
        eff = effective_status(q.nature, q.applies_if, status_of, overrides, q.id)
        if eff == "pendiente":
            pending_questions += 1
            continue
        if eff != "aplicable":
            continue
        if answer is None:
            unanswered += 1
            continue
        if answer.answer == "yes":
            verified_pending += 1
        if answer.answer not in ("no", "partial"):
            continue
        plan = plans.get(q.id)
        risk = (plan.risk_adjusted if plan is not None else None) or q.base_risk
        entry = basis["questions"].get(q.id) if basis else None
        gaps.append(
            {
                "criterion": entry["criterion"] if entry else None,
                "criterion_name": (
                    basis["criteria"][entry["criterion"]]["name"] if entry else None
                ),
                "question_id": q.id,
                "section_id": q.section_id,
                "article": q.article,
                "text": q.text,
                "nature": q.nature,
                "answer": answer.answer,
                "note": answer.note,
                "last_change": changes.get(q.id),
                "corrective_action": q.corrective_action,
                "base_risk": q.base_risk,
                "risk": risk,
                "recommended_due": recommended_due(risk, today, effective_date, policy),
                "plan": (
                    None
                    if plan is None
                    else {
                        "risk_adjusted": plan.risk_adjusted,
                        "risk_reason": plan.risk_reason,
                        "owner": plan.owner,
                        "agreed_due": plan.agreed_due,
                        "agreed_due_reason": plan.agreed_due_reason,
                        "status": plan.status,
                        "status_reason": plan.status_reason,
                        "evidence_ref": plan.evidence_ref,
                    }
                ),
            }
        )
    order = {risk: i for i, risk in enumerate(RISKS)}
    gaps.sort(key=lambda g: (order[g["risk"]], g["question_id"]))
    return {
        "catalog_version": version.version,
        "legal_caveat": version.legal_caveat,
        "assessment_date": today,
        "effective_date": effective_date,
        "before_effective": today < effective_date,
        "deadline_policy": policy,
        "summary": {
            "gaps_total": len(gaps),
            "gaps_by_risk": {r: sum(1 for g in gaps if g["risk"] == r) for r in RISKS},
            "opportunities_total": len(opportunities),
            "unanswered_applicable_questions": unanswered,
            "pending_questions": pending_questions,
            "pending_flags": sum(1 for f in flags if status_of[f] == "pendiente"),
            "declared_compliant_pending_check": verified_pending,
        },
        "gaps": gaps,
        "opportunities": opportunities,
    }
