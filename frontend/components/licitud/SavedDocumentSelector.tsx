"use client";
import { savedDocumentSteps } from "@/components/navigation/connected-destinations";

// Selector de documento en Documentos guardados. Cada documento tiene identidad propia
// (nombre, color y descripción) para no confundir las versiones de EIPD, de Base y
// fundamento y de Infancia y adolescencia. Los colores nunca son la única señal: el
// documento activo también lleva aria-current y su nombre en texto.
type Doc = {
  key: "eipd" | "base" | "infancia";
  name: string;
  detail: string;
  step: number;
  steps: number[];
  idle: string;
  active: string;
};
const documents: Doc[] = [
  {
    key: "eipd",
    name: "EIPD",
    detail: "Versiones, revisiones y decisiones del documento EIPD.",
    step: savedDocumentSteps.eipd,
    steps: [0, 1],
    idle: "border-l-blue-800",
    active: "bg-blue-800 text-white border-blue-800",
  },
  {
    key: "base",
    name: "Base y fundamento",
    detail: "Versiones de la base de licitud, con sus revisiones.",
    step: savedDocumentSteps.base,
    steps: [2],
    idle: "border-l-emerald-800",
    active: "bg-emerald-800 text-white border-emerald-800",
  },
  {
    key: "infancia",
    name: "Infancia y adolescencia",
    detail: "Versiones del documento de infancia, con sus revisiones y decisiones.",
    step: savedDocumentSteps.infancia,
    steps: [4],
    idle: "border-l-violet-800",
    active: "bg-violet-800 text-white border-violet-800",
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
                className={`h-full w-full border-l-8 p-3 text-left ${current ? doc.active : `bg-white text-slate-900 ${doc.idle}`}`}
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
