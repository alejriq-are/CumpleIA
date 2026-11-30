import type { DocumentKey, DocumentStatus } from "./document-status";

// Identidad visible de cada documento: el nombre siempre va en texto y el color solo
// refuerza. Se usa igual en Documentos guardados, en el Resumen y en los avisos.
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
  return `Versión ${doc.version} · ${doc.reviews} revisión${doc.reviews === 1 ? "" : "es"}${doc.outcome ? ` · última: ${doc.outcome}` : ""}`;
}
