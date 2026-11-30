"use client";
import { savedDocumentSteps } from "@/components/navigation/connected-destinations";
import { documentIdentity } from "@/lib/licitud/document-identity";
import { documentStatusText } from "@/lib/licitud/document-identity";
import type { DocumentKey, DocumentStatus } from "@/lib/licitud/document-status";

// Selector de documento en Documentos guardados. Cada documento tiene identidad propia
// (nombre, color y descripción) para no confundir las versiones de EIPD, de Base y
// fundamento y de Infancia y adolescencia. Los colores nunca son la única señal: el
// documento activo también lleva aria-current y su nombre en texto.
type Doc = {
  key: DocumentKey;
  name: string;
  detail: string;
  step: number;
  steps: number[];
};
const documents: Doc[] = [
  {
    key: "eipd",
    name: "EIPD",
    detail: "Versiones, revisiones y decisiones del documento EIPD.",
    step: savedDocumentSteps.eipd,
    steps: [0, 1],
  },
  {
    key: "base",
    name: "Base y fundamento",
    detail: "Versiones de la base de licitud, con sus revisiones.",
    step: savedDocumentSteps.base,
    steps: [2],
  },
  {
    key: "infancia",
    name: "Infancia y adolescencia",
    detail: "Versiones del documento de infancia, con sus revisiones y decisiones.",
    step: savedDocumentSteps.infancia,
    steps: [4],
  },
];
const readOnly = [
  { name: "Borrador EIPD guardado", step: 1 },
  { name: "Alcance RAT asociado", step: 3 },
];
export function SavedDocumentSelector({
  step,
  onOpen,
}: {
  step: number;
  onOpen: (step: number) => void;
}) {
  return (
    <nav aria-label="Documentos guardados" className="space-y-3">
      <ul className="grid gap-3 md:grid-cols-3">
        {documents.map((doc) => {
          const current = doc.steps.includes(step);
          return (
            <li key={doc.key}>
              <button
                type="button"
                aria-label={`Documento ${doc.name}`}
                aria-current={current ? "page" : undefined}
                data-document={doc.key}
                className={`h-full w-full border-l-8 p-3 text-left ${current ? documentIdentity[doc.key].active : `bg-white text-slate-900 ${documentIdentity[doc.key].stripe}`}`}
                onClick={() => onOpen(doc.step)}
              >
                <span className="block font-semibold">{doc.name}</span>
                <span className="block text-sm">{doc.detail}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-sm">
        Consultas de solo lectura:{" "}
        {readOnly.map((item, index) => (
          <span key={item.step}>
            {index > 0 && " · "}
            <button
              type="button"
              aria-current={step === item.step ? "page" : undefined}
              className="underline"
              onClick={() => onOpen(item.step)}
            >
              {item.name}
            </button>
          </span>
        ))}
      </p>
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
