import { apiFetch, ApiError } from "./client";

// Informe para el cliente de un expediente (solo lectura). Espejo de ClientReportOutV1 y
// ClientReportListOutV1 del backend. El cliente valida que la respuesta sea del expediente pedido
// y que no afirme más de lo registrado: si algo no calza, no se muestra el informe.
export type ReportPerson = { id: string; name: string | null; email: string | null };
export type ReportVersion = {
  version: number;
  at: string;
  by: ReportPerson | null;
  source_hash: string | null;
  bundle_hash: string | null;
};
export type ReportOutcome = { outcome: string; at: string; by: ReportPerson | null };
export type ReportDocumentKey = "eipd" | "base" | "infancia";
export type ReportDocumentState =
  "sin_version" | "version_registrada" | "con_revision" | "con_decision";
export type ReportDraftChanges = "sin_cambios" | "con_cambios" | "no_comparable" | "no_evaluado";
export type ReportDocument = {
  key: ReportDocumentKey;
  label: string;
  state: ReportDocumentState;
  versions_count: number;
  latest_version: ReportVersion | null;
  latest_review: ReportOutcome | null;
  latest_decision: ReportOutcome | null;
  draft_changes: ReportDraftChanges;
};
export type ReportEvent = {
  at: string;
  kind: "registro" | "revision" | "decision";
  document: ReportDocumentKey;
  text: string;
  by: ReportPerson | null;
};
export type ReportRisk = {
  risk_id: string | null;
  description: string | null;
  inherent_level: string | null;
  residual_level: string | null;
  residual_follow_up: string | null;
};
export type ReportMeasure = {
  measure_id: string | null;
  description: string | null;
  implemented: string | null;
  risk_ids: string[];
};
export type ReportValuation = {
  revision: number;
  saved_at: string;
  current: boolean;
  risks: { risk_id: string; inherent: string; projected: string; residual: string }[];
};
export type ClientReport = {
  schema_version: 1;
  organization_id: string;
  organization_name: string;
  treatment_id: string;
  assessment_id: string;
  assessment_version: number;
  assessment_status: string;
  generated_at: string;
  generated_by: ReportPerson;
  can_emit: boolean;
  emit_blocked_reason: string | null;
  treatment: {
    name: string;
    purpose: string;
    organization_role: string | null;
    categories: { code: string; name: string; is_sensitive: boolean }[];
    subjects: string[];
  };
  basis: { legal_basis: string | null; status: string; justification_present: boolean };
  readiness: { result: string; issues: { field: string; code: string; category: string }[] };
  documents: ReportDocument[];
  risk_section: {
    residual_risk_level: string | null;
    risks: ReportRisk[];
    measures: ReportMeasure[];
    valuation: ReportValuation | null;
  } | null;
  events: ReportEvent[];
  data_provenance: "no_verificada";
  notice: "Esto no acredita cumplimiento";
  activation: "deshabilitada";
  can_confirm: false;
  authorizes_action: false;
  emission_recorded: false;
};
export type ReportScope = {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  token: string;
};

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const keys = ["eipd", "base", "infancia"];
function requireValid(value: unknown): asserts value {
  if (!value) throw new ApiError(502, "Informe incompatible; no se muestra");
}
export function validateDocuments(documents: ReportDocument[]) {
  requireValid(
    Array.isArray(documents) &&
      documents.length === 3 &&
      documents.map((d) => d.key).join(",") === keys.join(",") &&
      documents.every((d) => typeof d.label === "string" && Number.isInteger(d.versions_count))
  );
}
export async function loadClientReport(s: ReportScope): Promise<ClientReport> {
  if (![s.organizationId, s.treatmentId, s.assessmentId].every((x) => uuid.test(x)))
    throw new ApiError(400, "Expediente no válido");
  const v = await apiFetch<ClientReport>(
    `/licitud/treatments/${s.treatmentId}/assessments/${s.assessmentId}/client-report/v1`,
    { ...s, cache: "no-store" }
  );
  requireValid(
    v &&
      v.schema_version === 1 &&
      v.organization_id === s.organizationId &&
      typeof v.organization_name === "string" &&
      v.treatment_id === s.treatmentId &&
      v.assessment_id === s.assessmentId &&
      v.can_confirm === false &&
      v.authorizes_action === false &&
      v.activation === "deshabilitada" &&
      v.data_provenance === "no_verificada" &&
      v.emission_recorded === false &&
      v.notice === "Esto no acredita cumplimiento" &&
      Number.isInteger(v.assessment_version) &&
      Number.isFinite(Date.parse(v.generated_at)) &&
      typeof v.can_emit === "boolean" &&
      Array.isArray(v.events)
  );
  validateDocuments(v.documents);
  return v;
}

// Listado de expedientes vigentes con el estado registrado de cada documento (solo lectura).
export type ReportListItem = {
  treatment_id: string;
  treatment_name: string;
  assessment_id: string;
  assessment_version: number;
  assessment_status: string;
  legal_basis: string | null;
  can_emit: boolean;
  documents: ReportDocument[];
};
export type ClientReportList = {
  schema_version: 1;
  organization_id: string;
  generated_at: string;
  items: ReportListItem[];
  data_provenance: "no_verificada";
  notice: "Esto no acredita cumplimiento";
  activation: "deshabilitada";
  can_confirm: false;
  authorizes_action: false;
};
export async function loadClientReportList(s: {
  organizationId: string;
  token: string;
}): Promise<ClientReportList> {
  if (!uuid.test(s.organizationId)) throw new ApiError(400, "Organización no válida");
  const v = await apiFetch<ClientReportList>("/licitud/client-reports/v1", {
    ...s,
    cache: "no-store",
  });
  requireValid(
    v &&
      v.schema_version === 1 &&
      v.organization_id === s.organizationId &&
      v.can_confirm === false &&
      v.authorizes_action === false &&
      v.activation === "deshabilitada" &&
      v.data_provenance === "no_verificada" &&
      v.notice === "Esto no acredita cumplimiento" &&
      Number.isFinite(Date.parse(v.generated_at)) &&
      Array.isArray(v.items)
  );
  for (const item of v.items) {
    requireValid(
      uuid.test(item.treatment_id) &&
        uuid.test(item.assessment_id) &&
        typeof item.treatment_name === "string" &&
        typeof item.can_emit === "boolean"
    );
    validateDocuments(item.documents);
  }
  return v;
}
