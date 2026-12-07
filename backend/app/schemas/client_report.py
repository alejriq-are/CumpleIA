"""Informe para el cliente de un expediente: solo lectura, sin efectos ni acreditacion."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class Closed(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ReportPerson(Closed):
    id: UUID
    # Nombre cuando existe y correo de quien actuo en el expediente (lo ve cualquier miembro).
    name: str | None = None
    email: str | None = None


class ReportVersion(Closed):
    version: int
    at: datetime
    by: ReportPerson | None
    source_hash: str | None = None
    bundle_hash: str | None = None


class ReportOutcome(Closed):
    outcome: str
    at: datetime
    by: ReportPerson | None


DocumentKey = Literal["eipd", "base", "infancia"]
DocumentState = Literal[
    "sin_version", "version_registrada", "con_revision", "con_decision"
]
DraftChanges = Literal["sin_cambios", "con_cambios", "no_comparable", "no_evaluado"]


class ReportDocument(Closed):
    key: DocumentKey
    label: str
    state: DocumentState
    versions_count: int
    latest_version: ReportVersion | None
    latest_review: ReportOutcome | None
    latest_decision: ReportOutcome | None
    draft_changes: DraftChanges


class ReportEvent(Closed):
    at: datetime
    kind: Literal["registro", "revision", "decision"]
    document: DocumentKey
    text: str
    by: ReportPerson | None


class ReportCategory(Closed):
    code: str
    name: str
    is_sensitive: bool


class ReportTreatment(Closed):
    name: str
    purpose: str
    organization_role: str | None
    categories: list[ReportCategory]
    subjects: list[str]


class ReportBasis(Closed):
    legal_basis: str | None
    status: str
    justification_present: bool


class ReportIssue(Closed):
    field: str
    code: str
    category: str


class ReportReadiness(Closed):
    result: str
    issues: list[ReportIssue]


class ReportValuationRisk(Closed):
    risk_id: str
    inherent: str
    projected: str
    residual: str


class ReportValuation(Closed):
    revision: int
    saved_at: datetime
    current: bool
    risks: list[ReportValuationRisk]


class ReportRisk(Closed):
    risk_id: str | None
    description: str | None
    inherent_level: str | None
    residual_level: str | None
    residual_follow_up: str | None


class ReportMeasure(Closed):
    measure_id: str | None
    description: str | None
    implemented: str | None
    risk_ids: list[str]


class ReportRiskSection(Closed):
    residual_risk_level: str | None
    risks: list[ReportRisk]
    measures: list[ReportMeasure]
    valuation: ReportValuation | None


class ClientReportOutV1(Closed):
    schema_version: Literal[1] = 1
    organization_id: UUID
    organization_name: str
    treatment_id: UUID
    assessment_id: UUID
    assessment_version: int
    assessment_status: str
    generated_at: datetime
    generated_by: ReportPerson
    can_emit: bool
    emit_blocked_reason: str | None
    treatment: ReportTreatment
    basis: ReportBasis
    readiness: ReportReadiness
    documents: list[ReportDocument]
    risk_section: ReportRiskSection | None
    events: list[ReportEvent]
    data_provenance: Literal["no_verificada"] = "no_verificada"
    notice: Literal["Esto no acredita cumplimiento"] = "Esto no acredita cumplimiento"
    activation: Literal["deshabilitada"] = "deshabilitada"
    can_confirm: Literal[False] = False
    authorizes_action: Literal[False] = False
    # Reservado para cuando exista registro de emision; hoy no se registra.
    emission_recorded: Literal[False] = False


class ReportListItem(Closed):
    treatment_id: UUID
    treatment_name: str
    assessment_id: UUID
    assessment_version: int
    assessment_status: str
    legal_basis: str | None
    can_emit: bool
    documents: list[ReportDocument]


class ClientReportListOutV1(Closed):
    """Estado registrado de cada documento de cada expediente vigente de la organizacion."""

    schema_version: Literal[1] = 1
    organization_id: UUID
    generated_at: datetime
    items: list[ReportListItem]
    data_provenance: Literal["no_verificada"] = "no_verificada"
    notice: Literal["Esto no acredita cumplimiento"] = "Esto no acredita cumplimiento"
    activation: Literal["deshabilitada"] = "deshabilitada"
    can_confirm: Literal[False] = False
    authorizes_action: Literal[False] = False
