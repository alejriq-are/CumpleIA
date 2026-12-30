import { liaFieldCode, liaGroups, liaSectionCode } from "@/lib/licitud/lia-fields";
import { consentCode, consentQuestions, consentSections } from "./LegalBasisForms";

export type FieldLocation = { section: string; code: string; label: string };

/** Sección, código y nombre de la pregunta a la que se refiere un hallazgo del diagnóstico. */
export function issueLocation(kind: "consent" | "lia", field: string): FieldLocation | null {
  if (kind === "lia") {
    const [groupKey, fieldKey] = field.split(".");
    const group = liaGroups.find((g) => g.key === groupKey);
    const item = group?.fields.find((f) => f.key === fieldKey);
    if (!group || !item) return null;
    return {
      section: `${liaSectionCode(group.key)} · ${group.label}`,
      code: liaFieldCode(group.key, item.key),
      label: item.label,
    };
  }
  const own: Record<string, [string, string]> = {
    given_by: ["given_by", "Quién otorga el consentimiento"],
    grant_method: ["grant_method", "Método de otorgamiento"],
    "conclusion.decision": ["conclusion", "Conclusión propuesta"],
    notes: ["notes", "Observaciones"],
  };
  const answer = field.startsWith("answers.") ? field.slice(8) : "";
  const question = consentQuestions.find(([key]) => key === answer);
  const [key, label] = question ?? own[field] ?? [null, null];
  if (!key || !label) return null;
  const code = consentCode(key);
  const section = consentSections.find((s) => s.code === code.slice(0, 3));
  return code && section ? { section: `${section.code} · ${section.title}`, code, label } : null;
}
