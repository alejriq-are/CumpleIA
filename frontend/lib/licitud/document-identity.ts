import type { DocumentKey, DocumentStatus } from "./document-status";

// Identidad visible de cada documento: el nombre siempre va en texto y el color solo
// refuerza. Se usa igual en Versiones registradas, en el Resumen y en los avisos.
export const documentIdentity: Record<
  DocumentKey,
  { name: string; stripe: string; active: string; chip: string }
> = {
  eipd: {
    name: "EIPD",
    stripe: "border-l-blue-800",
    active: "bg-blue-800 text-white border-blue-800",
    chip: "border-blue-800 bg-blue-50 text-blue-950",
  },
  base: {
    name: "Base y fundamento",
    stripe: "border-l-emerald-800",
    active: "bg-emerald-800 text-white border-emerald-800",
    chip: "border-emerald-800 bg-emerald-50 text-emerald-950",
  },
  infancia: {
    name: "Infancia y adolescencia",
    stripe: "border-l-violet-800",
    active: "bg-violet-800 text-white border-violet-800",
    chip: "border-violet-800 bg-violet-50 text-violet-950",
  },
};
export function documentStatusText(doc: DocumentStatus) {
  if (doc.state === "none") return "Sin versiones registradas";
  if (doc.state === "error") return "No se pudo consultar";
  if (doc.state === "waiting") return `Versión ${doc.version} · esperando revisión de otra persona`;
  return `Versión ${doc.version} · ${doc.reviews} revisión${doc.reviews === 1 ? "" : "es"}${doc.outcome ? ` · última revisión: ${doc.outcome}` : ""}`;
}

// Qué función falta sobre la última versión y quién puede cumplirla. Devuelve null cuando no
// hay dato confiable (no se adivina).
export function documentDutyText(doc: DocumentStatus): string | null {
  if (doc.state === "waiting" && doc.review) {
    const { holders, mine } = doc.review;
    if (holders === 0)
      return "Falta una revisión y nadie tiene la facultad de revisar: hay que otorgarla desde las versiones del documento.";
    if (mine) return "Falta una revisión. Tú puedes hacerla.";
    return holders === 1
      ? "Falta una revisión. La puede hacer 1 persona con facultad, no tú."
      : `Falta una revisión. La pueden hacer ${holders} personas con facultad, no tú.`;
  }
  if (doc.state === "reviewed" && doc.decision) {
    const { holders, mine, decided } = doc.decision;
    if (decided) return "Ya tiene una decisión registrada.";
    if (holders === 0)
      return "Falta la decisión y nadie tiene la facultad de decidir: hay que otorgarla desde las versiones del documento.";
    if (mine) return "Falta la decisión. Tú puedes tomarla.";
    return `Falta la decisión. La pueden tomar ${holders} persona${holders === 1 ? "" : "s"} con facultad, no tú.`;
  }
  return null;
}

// Documento al que pertenece una sección de la evaluación; null si la sección no es de uno.
export function documentOfSection(section: string): DocumentKey | null {
  if (section === "eipd") return "eipd";
  if (section === "base") return "base";
  if (section === "infancia" || section === "preparar") return "infancia";
  return null;
}
