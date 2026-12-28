"""F5d: funciones, revisiones y decisiones sobre versiones registradas de la autoevaluación."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.base_fundamento_versions import FollowupObservation
from app.schemas.eipd_document_versions import EipdReviewAuthority


class OrgSelfAssessmentReviewAuthority(EipdReviewAuthority):
    """Función de revisión, otorgada para la evaluación de la organización."""


class OrgSelfAssessmentDecisionAuthority(EipdReviewAuthority):
    """Función de decisión; documenta la compatibilidad si quien decide también revisa."""

    compatibility_reason: str | None = Field(
        default=None, min_length=1, max_length=4000
    )


class OrgSelfAssessmentReviewRegister(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    data_kind: Literal["ficticios"]
    authority_id: UUID
    expected_previous_id: UUID | None
    outcome: Literal["favorable", "requiere_cambios", "desfavorable"]
    reason: str = Field(min_length=1, max_length=4000)
    reference: str = Field(min_length=1, max_length=1000)
    observations: list[FollowupObservation] = Field(default_factory=list, max_length=50)


class OrgSelfAssessmentDecisionRegister(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    data_kind: Literal["ficticios"]
    expected_authority_id: UUID
    expected_review_id: UUID | None
    expected_decision_id: UUID | None
    outcome: Literal["acepta", "requiere_cambios", "rechaza"]
    reason: str = Field(min_length=1, max_length=4000)
    reference: str = Field(min_length=1, max_length=1000)
