"""F5c: registrar una versión de la autoevaluación completa (siempre sobre lo ya guardado)."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class OrgSelfAssessmentVersionRegister(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    request_id: UUID
    data_kind: Literal["ficticios"]
    expected_source_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    expected_latest_version: int = Field(ge=0)
    note: str | None = Field(default=None, max_length=4000)

    @field_validator("note", mode="before")
    @classmethod
    def _blank_is_none(cls, value):
        if isinstance(value, str) and not value.strip():
            return None
        return value
