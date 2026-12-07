// Etiquetas del informe para el cliente, compartidas por la pantalla y la descarga HTML para que
// ambas digan lo mismo. Nunca afirman más de lo que hay registrado.
import { legalBases } from "@/lib/api/licitud";
import { residualLevelLabels } from "@/lib/licitud/residual-check";
import type { ReportDocument, ReportDocumentState, ReportPerson } from "@/lib/api/client-report";

export type Tone = "" | "ok" | "warn" | "bad" | "info";

export const level = (value?: string | null) =>
  value ? (residualLevelLabels[value] ?? value) : "Sin resolver";
const outcomeLabels: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  no_continuar: "No continuar",
  desfavorable: "Desfavorable",
  acepta: "Acepta",
  rechaza: "Rechaza",
};
export const outcome = (value: string) => outcomeLabels[value] ?? value.replaceAll("_", " ");
export const outcomeTone = (value: string): Tone =>
  ["favorable", "acepta"].includes(value)
    ? "ok"
    : ["no_continuar", "desfavorable", "rechaza"].includes(value)
      ? "bad"
      : "warn";
export const kindMarks = { registro: "●", revision: "◆", decision: "■" } as const;

/** Nombre (si existe) y correo; si no hay ninguno, se dice. */
export function personLabel(person: ReportPerson | null | undefined): string {
  if (!person) return "Persona no identificada";
  if (person.name && person.email) return `${person.name} (${person.email})`;
  return person.name ?? person.email ?? "Persona no identificada";
}

/** Estado de un documento según lo registrado; nunca afirma más de lo que hay. */
export function documentState(doc: ReportDocument): { label: string; tone: Tone } {
  const states: Record<ReportDocumentState, () => { label: string; tone: Tone }> = {
    sin_version: () => ({ label: "Sin versión registrada", tone: "" }),
    version_registrada: () => ({ label: "Versión registrada, sin revisar", tone: "info" }),
    con_revision: () => ({
      label: `Revisión: ${outcome(doc.latest_review?.outcome ?? "sin dato").toLowerCase()}, falta decisión`,
      tone: outcomeTone(doc.latest_review?.outcome ?? ""),
    }),
    con_decision: () => ({
      label: `Decisión: ${outcome(doc.latest_decision?.outcome ?? "sin dato").toLowerCase()}`,
      tone: outcomeTone(doc.latest_decision?.outcome ?? ""),
    }),
  };
  return states[doc.state]();
}

/** Base de licitud legible: «Consentimiento (art. 12)»; si no se reconoce, el código sin guiones. */
export function basisLabel(value: string | null | undefined): string {
  if (!value) return "Sin base registrada";
  const name = legalBases.find(([code]) => code === value)?.[1];
  const article = /_art(\d+)([a-z])?$/.exec(value);
  const ref = article ? `art. ${article[1]}${article[2] ? ` letra ${article[2]}` : ""}` : "";
  if (name) return ref ? `${name} (${ref})` : name;
  return value.replaceAll("_", " ");
}
/** Línea de la base de licitud: sin base no se habla del fundamento, que solo tiene sentido con una. */
export function basisSummary(basis: {
  legal_basis: string | null;
  status: string;
  justification_present: boolean;
}): string {
  const status = `Estado: ${basisStatusLabel(basis.status)}`;
  if (!basis.legal_basis) return `Aún no se registra una base de licitud · ${status}`;
  return `${basisLabel(basis.legal_basis)} · ${status} · Fundamento: ${
    basis.justification_present ? "escrito" : "sin escribir"
  }`;
}
const basisStatusLabels: Record<string, string> = {
  borrador: "Borrador",
  confirmado: "Confirmado",
  reemplazado: "Reemplazado",
};
export const basisStatusLabel = (value: string) =>
  basisStatusLabels[value] ?? value.replaceAll("_", " ");
const measureStateLabels: Record<string, string> = { si: "Sí", no: "No", pendiente: "Pendiente" };
export const measureState = (value: string | null | undefined) =>
  value ? (measureStateLabels[value] ?? value) : "—";
export const pendingPoints = (count: number) =>
  count === 1
    ? "Hay 1 punto por completar en la evaluación."
    : `Hay ${count} puntos por completar en la evaluación.`;
/** La columna Seguimiento solo se muestra si algún riesgo la trae. */
export const hasFollowUp = (risks: { residual_follow_up?: string | null }[]) =>
  risks.some((r) => Boolean(r.residual_follow_up));
