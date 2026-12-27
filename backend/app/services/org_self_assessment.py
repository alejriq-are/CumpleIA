"""Autoevaluación completa (F4a): supuestos, respuestas y avance por organización.

Reglas del catálogo `workflow`: las generales siempre aplican; las condicionadas solo con su
supuesto en «aplicable» (sin decisión = pendiente, que no se cuenta como cumplida); las
complementarias se muestran siempre y no puntúan brechas. Cambiar un supuesto nunca borra
respuestas ni notas. Este nivel no calcula riesgo, plazos ni plan (F5).
"""

import uuid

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
from app.db.org_self_assessment import (
    OrgSelfAssessment,
    OrgSelfAssessmentAnswer,
    OrgSelfAssessmentEvent,
    OrgSelfAssessmentScope,
)
from app.db.self_assessment import SelfAssessment, SelfAssessmentAnswer
from app.services import self_assessment as essential

GENERAL = "obligacion_legal"
CONDITIONAL = "obligacion_condicionada"
EXTRA = ("buena_practica", "compromiso_voluntario")
SCOPE_STATUSES = ("aplicable", "no_aplicable", "pendiente")


class UnknownFlag(LookupError):
    """El supuesto no existe en esta versión del catálogo."""


class UnknownQuestion(LookupError):
    """La pregunta no existe en esta versión del catálogo."""


class ScopeNotApplicable(RuntimeError):
    """La pregunta condicionada no se responde mientras su supuesto no esté «aplicable»."""


class ChangeReasonRequired(ValueError):
    """Cambiar una decisión ya tomada exige explicar el motivo."""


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
    sections: dict[str, dict] = {}
    for s_id, s_title, s_articles, q in rows:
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
    if question.nature == CONDITIONAL:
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
    if assessment is not None:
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
    general_ids = [q.id for q in questions if q.nature == GENERAL]
    extra_ids = [q.id for q in questions if q.nature in EXTRA]
    conditional = [q for q in questions if q.nature == CONDITIONAL]
    applicable = [q for q in conditional if status_of.get(q.applies_if) == "aplicable"]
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
            }
            for a in answers
        ],
        "progress": {
            "general": general_idx.__dict__,
            "conditional": {
                **cond_idx.__dict__,
                "catalog_total": len(conditional),
                "pending_questions": sum(
                    1
                    for q in conditional
                    if status_of.get(q.applies_if, "pendiente") == "pendiente"
                ),
                "not_applicable_questions": sum(
                    1
                    for q in conditional
                    if status_of.get(q.applies_if) == "no_aplicable"
                ),
            },
            "complementary": {
                "total": len(extra_ids),
                "answered": len(extra_answers),
            },
            "scope_pending_flags": sum(
                1 for flag in flags if status_of[flag] == "pendiente"
            ),
            "scope_total_flags": len(flags),
        },
        "free_answers_available": await free_answers_available(
            db, assessment, version.id, profile_id
        ),
    }
