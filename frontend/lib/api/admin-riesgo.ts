import { apiFetch } from "./client";

// Espejo de `GET /admin/autoevaluacion/catalogo-riesgo` (solo superadmin, solo lectura).
export type RiesgoNivel = "alto" | "medio" | "bajo";

export type CriterioRiesgo = {
  code: string;
  level: RiesgoNivel;
  name: string;
  when: string;
};

export type PreguntaRiesgo = {
  id: string;
  article: string;
  text: string;
  nature: string;
  nature_label: string;
  applies_if: string;
  applies_label: string;
  base_risk: RiesgoNivel;
  criterion: string | null;
  criterion_name: string | null;
  rationale: string | null;
  needs_validation: boolean | null;
};

export type SeccionRiesgo = {
  id: string;
  title: string;
  articles: string;
  questions: PreguntaRiesgo[];
};

export type CatalogoRiesgo = {
  catalog_version: string;
  catalog_status: string;
  basis_status: string | null;
  basis_disclaimer: string | null;
  criteria: CriterioRiesgo[];
  totals: { questions: number; alto: number; medio: number; bajo: number; to_validate: number };
  sections: SeccionRiesgo[];
};

export const adminRiesgoApi = {
  catalogo: (token: string): Promise<CatalogoRiesgo> =>
    apiFetch<CatalogoRiesgo>("/admin/autoevaluacion/catalogo-riesgo", {
      token,
      cache: "no-store",
    }),
};
