"""Autoevaluación esencial (F2): cualquier persona con cuenta, sin organización ni suscripción."""

import uuid
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import CurrentProfile
from app.db.session import get_db
from app.services import self_assessment as svc

router = APIRouter(prefix="/autoevaluacion/esencial", tags=["autoevaluacion-esencial"])


class HelpOut(BaseModel):
    meaning: str
    examples: list[str]
    partial: str


class QuestionOut(BaseModel):
    id: str
    article: str
    text: str
    help: HelpOut | None = None


class SectionOut(BaseModel):
    id: str
    title: str
    articles: str
    questions: list[QuestionOut]


class CatalogOut(BaseModel):
    catalog_version: str
    catalog_status: str
    legal_caveat: str
    help_disclaimer: str | None = None
    sections: list[SectionOut]


class AnswerOut(BaseModel):
    question_id: str
    answer: str
    note: str | None
    updated_at: datetime


class IndexOut(BaseModel):
    total: int
    answered: int
    yes: int
    partial: int
    no: int
    na: int
    value: float | None
    provisional: bool


class EvaluationOut(BaseModel):
    id: uuid.UUID
    catalog_version: str
    answers: list[AnswerOut]
    index: IndexOut


class AnswerIn(BaseModel):
    answer: Literal["yes", "partial", "no", "na"]
    note: str | None = None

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


async def _evaluation(db: AsyncSession, profile_id: uuid.UUID) -> EvaluationOut:
    try:
        version = await svc.current_catalog_version(db)
    except svc.EssentialUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    assessment = await svc.get_or_create_assessment(db, profile_id, version.id)
    answers = await svc.load_answers(db, assessment.id)
    sections = await svc.general_questions(db, version.id)
    total = sum(len(s["questions"]) for s in sections)
    index = svc.compute_index([a.answer for a in answers], total)
    return EvaluationOut(
        id=assessment.id,
        catalog_version=version.version,
        answers=[
            AnswerOut(
                question_id=a.question_id,
                answer=a.answer,
                note=a.note,
                updated_at=a.updated_at,
            )
            for a in answers
        ],
        index=IndexOut(**index.__dict__),
    )


@router.get("/catalogo", response_model=CatalogOut)
async def get_catalog(
    current_profile: CurrentProfile, db: AsyncSession = Depends(get_db)
) -> CatalogOut:
    """Las obligaciones generales: sección, artículo y texto. Sin evidencia, acción ni riesgo."""
    try:
        version = await svc.current_catalog_version(db)
    except svc.EssentialUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    sections = await svc.general_questions(db, version.id)
    helps = svc.question_help(version.version)
    for section in sections:
        for question in section["questions"]:
            question["help"] = helps.get(question["id"])
    return CatalogOut(
        catalog_version=version.version,
        catalog_status=version.status,
        legal_caveat=version.legal_caveat,
        help_disclaimer=svc.help_disclaimer(version.version),
        sections=sections,
    )


@router.get("", response_model=EvaluationOut)
async def get_my_evaluation(
    current_profile: CurrentProfile, db: AsyncSession = Depends(get_db)
) -> EvaluationOut:
    """Mi evaluación esencial (se crea en el primer acceso), mis respuestas y el índice."""
    return await _evaluation(db, current_profile.id)


@router.put("/respuestas/{question_id}", response_model=EvaluationOut)
async def put_answer(
    question_id: str,
    body: AnswerIn,
    current_profile: CurrentProfile,
    db: AsyncSession = Depends(get_db),
) -> EvaluationOut:
    """Guarda o corrige una respuesta; devuelve la evaluación y el índice actualizados."""
    try:
        version = await svc.current_catalog_version(db)
    except svc.EssentialUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    assessment = await svc.get_or_create_assessment(db, current_profile.id, version.id)
    try:
        await svc.save_answer(db, assessment, question_id, body.answer, body.note)
    except svc.QuestionNotAvailable as exc:
        raise HTTPException(
            status_code=404,
            detail="Esa pregunta no está en la autoevaluación esencial.",
        ) from exc
    return await _evaluation(db, current_profile.id)
