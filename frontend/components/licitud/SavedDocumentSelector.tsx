"use client";
import { savedDocumentSteps } from "@/components/navigation/connected-destinations";
import { documentIdentity } from "@/lib/licitud/document-identity";
import { documentStatusText } from "@/lib/licitud/document-identity";
import type { DocumentKey, DocumentStatus } from "@/lib/licitud/document-status";

// Selector de documento en Versiones registradas. Cada documento tiene identidad propia
// (nombre, color y descripción) para no confundir las versiones de EIPD, de Base y
// fundamento y de Infancia y adolescencia. Los colores nunca son la única señal: el
// documento activo también lleva aria-current y su nombre en texto.
type Doc = {
  key: DocumentKey | "alcance";
  name: string;
  detail: string;
  step: number;
  steps: number[];
};
// Mismo orden que Preparar y Completar: primero el alcance, luego la base y los documentos.
const documents: Doc[] = [
  {
    key: "alcance",
    name: "Alcance de la evaluación",
    detail: "Finalidad, categorías de datos y titulares del RAT con que se evaluó.",
    step: 3,
    steps: [3],
  },
  {
    key: "base",
    name: "Base y fundamento",
    detail: "Versiones de la base de licitud, con sus revisiones.",
    step: savedDocumentSteps.base,
    steps: [2],
  },
  {
    key: "eipd",
    name: "EIPD",
    detail: "Versiones, revisiones y decisiones del documento EIPD.",
    step: savedDocumentSteps.eipd,
    steps: [0, 1],
  },
  {
    key: "infancia",
    name: "Infancia y adolescencia",
    detail: "Versiones del documento de infancia, con sus revisiones y decisiones.",
    step: savedDocumentSteps.infancia,
    steps: [4],
  },
];
const scopeIdentity = {
  stripe: "border-l-slate-600",
  active: "bg-slate-700 text-white border-slate-700",
};
export function SavedDocumentSelector({
  step,
  onOpen,
}: {
  step: number;
  onOpen: (step: number) => void;
}) {
  return (
    <nav aria-label="Versiones registradas" className="space-y-3">
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {documents.map((doc) => {
          const current = doc.steps.includes(step);
          const identity = doc.key === "alcance" ? scopeIdentity : documentIdentity[doc.key];
          return (
            <li key={doc.key}>
              <button
                type="button"
                aria-label={doc.key === "alcance" ? doc.name : `Documento ${doc.name}`}
                aria-current={current ? "page" : undefined}
                data-document={doc.key}
                className={`h-full w-full border-l-8 p-3 text-left ${current ? identity.active : `bg-white text-slate-900 ${identity.stripe}`}`}
                onClick={() => onOpen(doc.step)}
              >
                <span className="block font-semibold">{doc.name}</span>
                <span className="block text-sm">{doc.detail}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Franja con la identidad del documento que se está viendo y el estado de su última versión.
export function DocumentBanner({
  document,
  status,
}: {
  document: DocumentKey;
  status?: DocumentStatus | null;
}) {
  const id = documentIdentity[document];
  return (
    <p
      data-testid="document-banner"
      data-document={document}
      className={`border-l-8 bg-white p-3 ${id.stripe}`}
    >
      <span className={`mr-2 inline-block rounded border px-2 py-0.5 text-sm ${id.chip}`}>
        Documento: {id.name}
      </span>
      {status ? documentStatusText(status) : "Consultando el estado de la última versión…"}
    </p>
  );
}
