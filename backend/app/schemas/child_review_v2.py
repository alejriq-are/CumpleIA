"""Revision de infancia V2: entrada sin hashes ni actor; salida nunca autoriza EIPD."""

from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictInt, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class ReviewAuthorityCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    data_kind: Literal["ficticios"]
    actor_id: UUID
    expected_revision: StrictInt = Field(ge=0)
    action: Literal["otorgar", "revocar"]
    faculty_reference: Text
    evidence_reference: Text


class ReviewAuthorityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    id: UUID
    organization_id: UUID
    treatment_id: UUID
    assessment_id: UUID
    actor_id: UUID
    revision: StrictInt
    action: Literal["otorgar", "revocar"]
    faculty_reference: str
    evidence_reference: str
    created_by: UUID
    created_at: datetime
    data_kind: Literal["ficticios"]
    authorizes_action: Literal[False] = False
    can_confirm: Literal[False] = False


class ReviewAuthorityState(BaseModel):
    actor_id: UUID
    may_designate: bool
    authorities: list[ReviewAuthorityOut]
    authorizes_action: Literal[False] = False
    can_confirm: Literal[False] = False


class ReviewCreateV2(BaseModel):
    model_config = ConfigDict(extra="forbid")
    data_kind: Literal["ficticios"]
    request_id: UUID
    authority_id: UUID
    outcome: Literal["favorable", "requiere_cambios", "no_continuar"]
    rationale: Text
    review_reference: Text


class ReviewOutV2(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    id: UUID
    organization_id: UUID
    treatment_id: UUID
    assessment_id: UUID
    resolution_id: UUID
    authority_id: UUID
    actor_id: UUID
    created_by: UUID
    created_at: datetime
    data_kind: Literal["ficticios"]
    outcome: Literal["favorable", "requiere_cambios", "no_continuar"]
    rationale: str
    review_reference: str
    policy_reference: Literal["m3-t1-infancia-revision-v2"]
    document_hash: str
    context_hash: str
    child_material_hash: str
    authorizes_action: Literal[False] = False
    can_confirm: Literal[False] = False


class ReviewStateV2(BaseModel):
    resolution_id: UUID
    reviews: list[ReviewOutV2]
    authority_id: UUID | None
    blocked_reason: str | None
    can_review: bool
    can_favorable: bool
    authorizes_action: Literal[False] = False
    can_confirm: Literal[False] = False
