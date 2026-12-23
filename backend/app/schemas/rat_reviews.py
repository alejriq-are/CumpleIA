"""Revisión de versiones registradas del RAT."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.base_fundamento_versions import FollowupObservation
from app.schemas.eipd_document_versions import EipdReviewAuthority


class RatReviewAuthority(EipdReviewAuthority):
    """Función de revisión del RAT, por actividad de tratamiento."""


class RatReviewRegister(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    data_kind: Literal["ficticios"]
    authority_id: UUID
    expected_previous_id: UUID | None
    outcome: Literal["favorable", "requiere_cambios", "desfavorable"]
    reason: str = Field(min_length=1, max_length=4000)
    reference: str = Field(min_length=1, max_length=1000)
    observations: list[FollowupObservation] = Field(default_factory=list, max_length=50)
