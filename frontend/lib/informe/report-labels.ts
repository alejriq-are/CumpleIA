// Etiquetas del informe para el cliente, compartidas por la pantalla y la descarga HTML para que
// ambas digan lo mismo. Nunca afirman más de lo que hay registrado.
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
