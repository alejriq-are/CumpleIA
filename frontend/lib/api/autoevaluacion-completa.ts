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

export type CompleteAnswer = {
  question_id: string;
  answer: AnswerValue;
  note: string | null;
  answered_at: string;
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
export type CompleteEvaluation = {
  id: string | null;
  catalog_version: string;
  scope: ScopeDecision[];
  answers: CompleteAnswer[];
  progress: CompleteProgress;
  free_answers_available: number;
};
export type ImportResult = { imported: number; evaluation: CompleteEvaluation };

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

  importEssential: (token: string, organizationId: string): Promise<ImportResult> =>
    apiFetch<ImportResult>(`${base}/importar-esencial`, {
      token,
      organizationId,
      method: "POST",
    }),
};
