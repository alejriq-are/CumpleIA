import { apiFetch } from "./client";

// Espejo de `/me/datos-comerciales` y `/autoevaluacion/esencial` (cualquier persona con cuenta,
// sin organización ni suscripción).
export type CompanySize = "micro" | "pequeña" | "mediana" | "grande";

export type CommercialDataIn = {
  phone: string;
  company_name: string;
  rut: string;
  industry: string;
  size: CompanySize;
  accepts_notice: boolean;
  commercial_opt_in: boolean;
};

export type CommercialDataOut = {
  phone: string;
  company_name: string;
  rut: string;
  industry: string;
  size: CompanySize;
  notice_version: string;
  notice_accepted_at: string;
  commercial_opt_in: boolean;
  commercial_opt_in_at: string | null;
};

export type CommercialDataResponse = {
  data: CommercialDataOut | null;
  current_notice_version: string;
};

export type QuestionHelp = { meaning: string; examples: string[]; partial: string };
export type EssentialQuestion = {
  id: string;
  article: string;
  text: string;
  help?: QuestionHelp | null;
};
export type EssentialSection = {
  id: string;
  title: string;
  articles: string;
  questions: EssentialQuestion[];
};
export type EssentialCatalog = {
  catalog_version: string;
  catalog_status: string;
  legal_caveat: string;
  help_disclaimer?: string | null;
  sections: EssentialSection[];
};

export type AnswerValue = "yes" | "partial" | "no" | "na";
export type EssentialAnswer = {
  question_id: string;
  answer: AnswerValue;
  note: string | null;
  updated_at: string;
};
export type EssentialIndex = {
  total: number;
  answered: number;
  yes: number;
  partial: number;
  no: number;
  na: number;
  value: number | null;
  provisional: boolean;
};
export type EssentialEvaluation = {
  id: string;
  catalog_version: string;
  answers: EssentialAnswer[];
  index: EssentialIndex;
};

export const essentialApi = {
  getCommercial: (token: string): Promise<CommercialDataResponse> =>
    apiFetch<CommercialDataResponse>("/me/datos-comerciales", { token, cache: "no-store" }),

  putCommercial: (token: string, body: CommercialDataIn): Promise<CommercialDataResponse> =>
    apiFetch<CommercialDataResponse>("/me/datos-comerciales", { token, method: "PUT", body }),

  getCatalog: (token: string): Promise<EssentialCatalog> =>
    apiFetch<EssentialCatalog>("/autoevaluacion/esencial/catalogo", { token }),

  getEvaluation: (token: string): Promise<EssentialEvaluation> =>
    apiFetch<EssentialEvaluation>("/autoevaluacion/esencial", { token, cache: "no-store" }),

  putAnswer: (
    token: string,
    questionId: string,
    body: { answer: AnswerValue; note: string | null }
  ): Promise<EssentialEvaluation> =>
    apiFetch<EssentialEvaluation>(
      `/autoevaluacion/esencial/respuestas/${encodeURIComponent(questionId)}`,
      { token, method: "PUT", body }
    ),
};
