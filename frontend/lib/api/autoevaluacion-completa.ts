import { apiFetch } from "./client";
import type { AnswerValue, EssentialIndex, QuestionHelp } from "./autoevaluacion-esencial";

// Espejo de `/autoevaluacion/completa` (organización con suscripción vigente; cabecera
// `X-Organization-Id`). Lectura para cualquier miembro; escritura para Editor, Administrador y
// Propietario.
export type Nature =
  "obligacion_legal" | "obligacion_condicionada" | "buena_practica" | "compromiso_voluntario";

export type CompleteQuestion = {
  id: string;
  article: string;
  text: string;
  nature: Nature;
  applies_if: string;
  evidence: string;
  corrective_action: string;
  interpretive_note: string;
  help?: QuestionHelp | null;
  // Riesgo base de la pregunta y criterio que lo explica (el mismo del catálogo del panel interno).
  base_risk: Risk;
  criterion?: string | null;
  criterion_name?: string | null;
};
export type CompleteSection = {
  id: string;
  title: string;
  articles: string;
  questions: CompleteQuestion[];
};
export type CompleteFlag = { code: string; label: string };
export type CompleteCatalog = {
  catalog_version: string;
  catalog_status: string;
  legal_caveat: string;
  help_disclaimer?: string | null;
  flags: CompleteFlag[];
  sections: CompleteSection[];
};

export type ScopeStatus = "aplicable" | "no_aplicable" | "pendiente";
export type ScopeDecision = {
  flag_code: string;
  status: ScopeStatus;
  rationale: string | null;
  source: string | null;
  decided_at: string | null;
};
export type AnswerIn = { answer: AnswerValue; note: string | null; change_reason?: string };
export type ScopeIn = { status: ScopeStatus; rationale: string | null; source: string | null };

export type LastChange = { at: string; by: string | null; reason: string };

export type CompleteAnswer = {
  question_id: string;
  answer: AnswerValue;
  note: string | null;
  answered_at: string;
  last_change?: LastChange | null;
};
export type ConditionalProgress = EssentialIndex & {
  catalog_total: number;
  pending_questions: number;
  not_applicable_questions: number;
};
export type CompleteProgress = {
  general: EssentialIndex;
  conditional: ConditionalProgress;
  complementary: { total: number; answered: number };
  scope_pending_flags: number;
  scope_total_flags: number;
};
export type OverrideStatus = "aplicable" | "no_aplicable" | "automatico";
export type QuestionOverride = {
  question_id: string;
  status: OverrideStatus;
  rationale: string | null;
  decided_at: string;
};
export type OverrideIn = { status: OverrideStatus; rationale: string | null };

export type Risk = "alto" | "medio" | "bajo";
export type PlanStatus = "pendiente" | "en_curso" | "hecha" | "descartada";
export type PlanData = {
  risk_adjusted: Risk | null;
  risk_reason: string | null;
  owner: string | null;
  agreed_due: string | null;
  agreed_due_reason: string | null;
  status: PlanStatus;
  status_reason: string | null;
  evidence_ref: string | null;
};
export type PlanIn = PlanData;
export type Gap = {
  question_id: string;
  section_id: string;
  article: string;
  text: string;
  nature: Nature;
  answer: AnswerValue;
  note: string | null;
  last_change?: LastChange | null;
  corrective_action: string;
  base_risk: Risk;
  criterion?: string | null;
  criterion_name?: string | null;
  risk: Risk;
  recommended_due: string;
  plan: PlanData | null;
};
export type Opportunity = {
  question_id: string;
  article: string;
  text: string;
  nature: Nature;
  answer: AnswerValue;
  note: string | null;
  last_change?: LastChange | null;
  corrective_action: string;
};
export type CompleteResults = {
  catalog_version: string;
  legal_caveat: string;
  assessment_date: string;
  effective_date: string;
  before_effective: boolean;
  summary: {
    gaps_total: number;
    gaps_by_risk: Record<Risk, number>;
    opportunities_total: number;
    unanswered_applicable_questions: number;
    pending_questions: number;
    pending_flags: number;
    declared_compliant_pending_check: number;
  };
  gaps: Gap[];
  opportunities: Opportunity[];
};

export type CompleteEvaluation = {
  id: string | null;
  catalog_version: string;
  scope: ScopeDecision[];
  answers: CompleteAnswer[];
  progress: CompleteProgress;
  question_overrides?: QuestionOverride[];
  free_answers_available: number;
};
export type ImportResult = { imported: number; evaluation: CompleteEvaluation };

export type CircuitBrief = { outcome: string; at: string; by: string | null } | null;
export type ReviewOutcome = "favorable" | "requiere_cambios" | "desfavorable";
export type DecisionOutcome = "acepta" | "requiere_cambios" | "rechaza";
export type FunctionKind = "revision" | "decision";
export type Authority = {
  id: string;
  subject_id: string;
  subject_id_name: string | null;
  created_by_name: string | null;
  created_at: string;
  sequence: number;
  action: "grant" | "revoke";
  expires_at: string | null;
  reason: string;
  reference: string;
  compatibility_reason?: string | null;
};
export type AuthorityIn = {
  subject_id: string;
  action: "grant" | "revoke";
  expected_sequence: number;
  expires_at?: string | null;
  reason: string;
  reference: string;
  compatibility_reason?: string | null;
};
export type ReviewEntry = {
  id: string;
  sequence: number;
  outcome: ReviewOutcome;
  reason: string;
  reference: string;
  created_at: string;
  created_by_name: string | null;
};
export type DecisionEntry = {
  id: string;
  sequence: number;
  outcome: DecisionOutcome;
  reason: string;
  reference: string;
  created_at: string;
  created_by_name: string | null;
};
export type ReviewState = {
  version_id: string;
  reviews: ReviewEntry[];
  authority_id: string | null;
  blocked_reason: string | null;
  can_review: boolean;
  favorable_blocked_reason: string | null;
  may_manage: boolean;
};
export type DecisionState = {
  version_id: string;
  decisions: DecisionEntry[];
  latest_review_id: string | null;
  authority_id: string | null;
  blocked_reason: string | null;
  can_decide: boolean;
  acceptance_blocked_reason: string | null;
  can_accept: boolean;
  may_manage: boolean;
};
export type ReviewRegisterIn = {
  request_id: string;
  data_kind: "ficticios";
  authority_id: string;
  expected_previous_id: string | null;
  outcome: ReviewOutcome;
  reason: string;
  reference: string;
};
export type DecisionRegisterIn = {
  request_id: string;
  data_kind: "ficticios";
  expected_authority_id: string;
  expected_review_id: string | null;
  expected_decision_id: string | null;
  outcome: DecisionOutcome;
  reason: string;
  reference: string;
};

export type VersionSummary = {
  id: string;
  version: number;
  created_at: string;
  note: string | null;
  bundle_hash: string;
  gaps_total: number;
  gaps_by_risk: Record<Risk, number>;
  opportunities_total: number;
  assessment_date: string;
  registered_by: string | null;
  review?: CircuitBrief;
  decision?: CircuitBrief;
};
export type VersionBundle = {
  catalog_version: string;
  version?: number;
  rules: {
    effective_date: string;
    assessment_date: string;
    before_effective: boolean;
    company_size: string | null;
  };
  results: {
    legal_caveat: string;
    summary: CompleteResults["summary"];
    gaps: Gap[];
    opportunities: Opportunity[];
  };
};
export type VersionDetail = VersionSummary & {
  request_id: string;
  source_hash: string;
  bundle: VersionBundle;
};
export type VersionPreview = {
  can_register: boolean;
  source_hash: string;
  latest_version: number;
  bundle: VersionBundle;
};
export type VersionRegisterIn = {
  request_id: string;
  data_kind: "ficticios";
  expected_source_hash: string;
  expected_latest_version: number;
  note: string | null;
};

const base = "/autoevaluacion/completa";

export const completeApi = {
  getCatalog: (token: string, organizationId: string): Promise<CompleteCatalog> =>
    apiFetch<CompleteCatalog>(`${base}/catalogo`, { token, organizationId }),

  getEvaluation: (token: string, organizationId: string): Promise<CompleteEvaluation> =>
    apiFetch<CompleteEvaluation>(base, { token, organizationId, cache: "no-store" }),

  putScope: (
    token: string,
    organizationId: string,
    flagCode: string,
    body: ScopeIn
  ): Promise<CompleteEvaluation> =>
    apiFetch<CompleteEvaluation>(`${base}/supuestos/${encodeURIComponent(flagCode)}`, {
      token,
      organizationId,
      method: "PUT",
      body,
    }),

  putAnswer: (
    token: string,
    organizationId: string,
    questionId: string,
    body: AnswerIn
  ): Promise<CompleteEvaluation> =>
    apiFetch<CompleteEvaluation>(`${base}/respuestas/${encodeURIComponent(questionId)}`, {
      token,
      organizationId,
      method: "PUT",
      body,
    }),

  putOverride: (
    token: string,
    organizationId: string,
    questionId: string,
    body: OverrideIn
  ): Promise<CompleteEvaluation> =>
    apiFetch<CompleteEvaluation>(`${base}/anulaciones/${encodeURIComponent(questionId)}`, {
      token,
      organizationId,
      method: "PUT",
      body,
    }),

  getResults: (token: string, organizationId: string): Promise<CompleteResults> =>
    apiFetch<CompleteResults>(`${base}/resultados`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  putPlan: (
    token: string,
    organizationId: string,
    questionId: string,
    body: PlanIn
  ): Promise<CompleteResults> =>
    apiFetch<CompleteResults>(`${base}/plan/${encodeURIComponent(questionId)}`, {
      token,
      organizationId,
      method: "PUT",
      body,
    }),

  importEssential: (token: string, organizationId: string): Promise<ImportResult> =>
    apiFetch<ImportResult>(`${base}/importar-esencial`, {
      token,
      organizationId,
      method: "POST",
    }),

  listVersions: (token: string, organizationId: string): Promise<VersionSummary[]> =>
    apiFetch<VersionSummary[]>(`${base}/versiones`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  previewVersion: (token: string, organizationId: string): Promise<VersionPreview> =>
    apiFetch<VersionPreview>(`${base}/versiones/vista-previa`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  registerVersion: (
    token: string,
    organizationId: string,
    body: VersionRegisterIn
  ): Promise<VersionDetail> =>
    apiFetch<VersionDetail>(`${base}/versiones`, {
      token,
      organizationId,
      method: "POST",
      body,
    }),

  getVersion: (token: string, organizationId: string, versionId: string): Promise<VersionDetail> =>
    apiFetch<VersionDetail>(`${base}/versiones/${encodeURIComponent(versionId)}`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  authorities: (token: string, organizationId: string, kind: FunctionKind): Promise<Authority[]> =>
    apiFetch<Authority[]>(`${base}/funciones/${kind}`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  grantAuthority: (
    token: string,
    organizationId: string,
    kind: FunctionKind,
    body: AuthorityIn
  ): Promise<Authority> =>
    apiFetch<Authority>(`${base}/funciones/${kind}`, {
      token,
      organizationId,
      method: "POST",
      body,
    }),

  reviewState: (token: string, organizationId: string, versionId: string): Promise<ReviewState> =>
    apiFetch<ReviewState>(`${base}/versiones/${encodeURIComponent(versionId)}/estado-revision`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  registerReview: (
    token: string,
    organizationId: string,
    versionId: string,
    body: ReviewRegisterIn
  ): Promise<ReviewEntry> =>
    apiFetch<ReviewEntry>(`${base}/versiones/${encodeURIComponent(versionId)}/revisiones`, {
      token,
      organizationId,
      method: "POST",
      body,
    }),

  decisionState: (
    token: string,
    organizationId: string,
    versionId: string
  ): Promise<DecisionState> =>
    apiFetch<DecisionState>(`${base}/versiones/${encodeURIComponent(versionId)}/estado-decision`, {
      token,
      organizationId,
      cache: "no-store",
    }),

  registerDecision: (
    token: string,
    organizationId: string,
    versionId: string,
    body: DecisionRegisterIn
  ): Promise<DecisionEntry> =>
    apiFetch<DecisionEntry>(`${base}/versiones/${encodeURIComponent(versionId)}/decisiones`, {
      token,
      organizationId,
      method: "POST",
      body,
    }),
};
