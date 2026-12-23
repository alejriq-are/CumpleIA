"""Decisión de la organización sobre versiones registradas del RAT."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.eipd_document_versions import EipdReviewAuthority


class RatDecisionAuthority(EipdReviewAuthority):
    """Función de decisión del RAT, por actividad de tratamiento."""

    compatibility_reason: str | None = Field(
        default=None, min_length=1, max_length=4000
    )


class RatDecisionRegister(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    data_kind: Literal["ficticios"]
    expected_authority_id: UUID
    expected_review_id: UUID | None
    expected_decision_id: UUID | None
    outcome: Literal["acepta", "requiere_cambios", "rechaza"]
    reason: str = Field(min_length=1, max_length=4000)
    reference: str = Field(min_length=1, max_length=1000)
