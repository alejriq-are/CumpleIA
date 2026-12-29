"""Próxima revisión de la base de licitud (F7b): contratos de la API."""

import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, field_validator

MIN_REVIEW_DATE = date(2020, 1, 1)
MAX_REVIEW_DATE = date(2100, 12, 31)


class NextReviewIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # None borra la fecha.
    next_review_at: date | None = None

    @field_validator("next_review_at")
    @classmethod
    def _plausible(cls, value: date | None) -> date | None:
        if value is not None and not MIN_REVIEW_DATE <= value <= MAX_REVIEW_DATE:
            raise ValueError("La fecha de próxima revisión no es válida")
        return value


class NextReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    assessment_id: uuid.UUID
    series_id: uuid.UUID
    purpose_text: str
    next_review_at: date | None
    set_by_id: uuid.UUID | None
    set_by_name: str | None
    set_at: datetime | None


class NextReviewItemOut(BaseModel):
    series_id: uuid.UUID
    treatment_id: uuid.UUID
    treatment_name: str
    treatment_status: str
    purpose_text: str
    next_review_at: date
    # Versión más reciente de la serie: es la que se abre desde Novedades.
    assessment_id: uuid.UUID
    assessment_version: int
    assessment_status: str
