"""Autoevaluación esencial (F2): preguntas generales, respuestas por persona e índice.

El nivel gratuito solo entrega sección, artículo y texto de las 38 obligaciones generales, y un
índice orientativo; nunca evidencia esperada, acción correctiva ni riesgo base.
"""

import json
import uuid
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import func

from app.db.assessment_catalog import (
    AssessmentCatalogQuestion,
    AssessmentCatalogSection,
    AssessmentCatalogVersion,
)
from app.db.self_assessment import SelfAssessment, SelfAssessmentAnswer

ANSWERS = ("yes", "partial", "no", "na")
GENERAL_FLAG = "all"


class EssentialUnavailable(RuntimeError):
    """No hay catálogo importado."""


class QuestionNotAvailable(LookupError):
    """La pregunta no existe o no es una obligación general de esta versión."""


@dataclass(frozen=True)
class Index:
    total: int
    answered: int
    yes: int
    partial: int
    no: int
    na: int
    value: float | None
    provisional: bool


def compute_index(answers: list[str], total: int) -> Index:
    """(Sí + 0,5 × Parcial) ÷ (Sí + Parcial + No) × 100; «No aplica» queda fuera.

    Es un resumen de lo que la persona declaró, no una medida de cumplimiento. Es provisional
    mientras queden preguntas sin responder.
    """
    counts = {a: answers.count(a) for a in ANSWERS}
    denominator = counts["yes"] + counts["partial"] + counts["no"]
    value = (
        round((counts["yes"] + 0.5 * counts["partial"]) / denominator * 100, 1)
        if denominator
        else None
    )
    return Index(
        total=total,
        answered=len(answers),
        yes=counts["yes"],
        partial=counts["partial"],
        no=counts["no"],
        na=counts["na"],
        value=value,
        provisional=len(answers) < total,
    )


async def current_catalog_version(db: AsyncSession) -> AssessmentCatalogVersion:
    """Versión importada más reciente (la vigencia explícita se define cuando haga falta)."""
    version = await db.scalar(
        select(AssessmentCatalogVersion)
        .order_by(AssessmentCatalogVersion.imported_at.desc())
        .limit(1)
    )
    if version is None:
        raise EssentialUnavailable("Catálogo de autoevaluación no importado")
    return version


_HELP_FILE = (
    Path(__file__).resolve().parent.parent / "data" / "autoevaluacion_ayudas.json"
)


@lru_cache(maxsize=1)
def _help_data() -> dict:
    return json.loads(_HELP_FILE.read_text(encoding="utf-8"))


def question_help(catalog_version: str) -> dict[str, dict]:
    """Ayuda orientativa por pregunta (no jurídica). Solo aplica a la versión del catálogo para la
    que se redactó; con otra versión no se muestra, para no desalinear texto y pregunta.
    """
    data = _help_data()
    return data["help"] if data.get("catalog_version") == catalog_version else {}


def help_disclaimer(catalog_version: str) -> str | None:
    data = _help_data()
    return (
        data.get("disclaimer")
        if data.get("catalog_version") == catalog_version
        else None
    )


async def general_questions(db: AsyncSession, version_id: uuid.UUID) -> list[dict]:
    """Secciones con sus preguntas generales, sin evidencia, acción ni riesgo."""
    rows = (
        await db.execute(
            select(
                AssessmentCatalogSection.id,
                AssessmentCatalogSection.title,
                AssessmentCatalogSection.articles,
                AssessmentCatalogQuestion.id,
                AssessmentCatalogQuestion.article,
                AssessmentCatalogQuestion.text,
            )
            .join(
                AssessmentCatalogQuestion,
                (
                    AssessmentCatalogQuestion.version_id
                    == AssessmentCatalogSection.version_id
                )
                & (AssessmentCatalogQuestion.section_id == AssessmentCatalogSection.id),
            )
            .where(
                AssessmentCatalogSection.version_id == version_id,
                AssessmentCatalogQuestion.applies_if == GENERAL_FLAG,
            )
            .order_by(
                AssessmentCatalogSection.position, AssessmentCatalogQuestion.position
            )
        )
    ).all()
    sections: dict[str, dict] = {}
    for s_id, s_title, s_articles, q_id, q_article, q_text in rows:
        section = sections.setdefault(
            s_id,
            {"id": s_id, "title": s_title, "articles": s_articles, "questions": []},
        )
        section["questions"].append({"id": q_id, "article": q_article, "text": q_text})
    return list(sections.values())


async def get_or_create_assessment(
    db: AsyncSession, profile_id: uuid.UUID, version_id: uuid.UUID
) -> SelfAssessment:
    """Idempotente y seguro ante concurrencia: INSERT … ON CONFLICT DO NOTHING y luego SELECT."""
    await db.execute(
        pg_insert(SelfAssessment)
        .values(profile_id=profile_id, catalog_version_id=version_id)
        .on_conflict_do_nothing(index_elements=["profile_id", "catalog_version_id"])
    )
    return await db.scalar(
        select(SelfAssessment).where(
            SelfAssessment.profile_id == profile_id,
            SelfAssessment.catalog_version_id == version_id,
        )
    )


async def load_answers(
    db: AsyncSession, assessment_id: uuid.UUID
) -> list[SelfAssessmentAnswer]:
    return list(
        (
            await db.scalars(
                select(SelfAssessmentAnswer)
                .where(SelfAssessmentAnswer.assessment_id == assessment_id)
                .order_by(SelfAssessmentAnswer.question_id)
            )
        ).all()
    )


async def save_answer(
    db: AsyncSession,
    assessment: SelfAssessment,
    question_id: str,
    answer: str,
    note: str | None,
) -> None:
    """Guarda o corrige la respuesta vigente; solo preguntas generales de la versión."""
    allowed = await db.scalar(
        select(AssessmentCatalogQuestion.id).where(
            AssessmentCatalogQuestion.version_id == assessment.catalog_version_id,
            AssessmentCatalogQuestion.id == question_id,
            AssessmentCatalogQuestion.applies_if == GENERAL_FLAG,
        )
    )
    if allowed is None:
        raise QuestionNotAvailable(question_id)
    stmt = pg_insert(SelfAssessmentAnswer).values(
        assessment_id=assessment.id,
        catalog_version_id=assessment.catalog_version_id,
        question_id=question_id,
        answer=answer,
        note=note,
    )
    await db.execute(
        stmt.on_conflict_do_update(
            index_elements=["assessment_id", "question_id"],
            set_={
                "answer": stmt.excluded.answer,
                "note": stmt.excluded.note,
                "updated_at": func.now(),
            },
        )
    )
    assessment.updated_at = func.now()
