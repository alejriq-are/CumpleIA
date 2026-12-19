"use client";
import type { Assessment } from "@/lib/api/licitud";
import type { Applicability } from "@/lib/api/navigation";
import {
  documentDutyText,
  documentIdentity,
  documentStatusText,
} from "@/lib/licitud/document-identity";
import type { DocumentKey, DocumentStatus } from "@/lib/licitud/document-status";
import { isDetermined, preparationProgress } from "@/lib/licitud/stage-progress";

// Resumen de la evaluación (espacio conectado). Solo usa datos ya guardados en el servidor
// y cargados por el flujo; no consulta nada por su cuenta. El avance cuenta secciones con
// datos guardados: no indica cumplimiento ni aprobación.
export type SummarySection = "alcance" | "base" | "infancia" | "eipd" | "anexos";
type Tone = "ok" | "warn" | "info" | "";
type Row = {
  id: string;
  label: string;
  state: string;
  tone: Tone;
  done: boolean;
  optional?: boolean;
  open: () => void;
};

const basisLabels: Record<string, string> = {
  consentimiento: "Consentimiento",
  contrato: "Contrato o medidas precontractuales",
  obligacion_legal: "Obligación legal",
  interes_legitimo: "Interés legítimo",
  interes_vital: "Interés vital",
  interes_publico: "Interés público",
  reclamaciones: "Reclamaciones",
};
const toneClass: Record<Tone, string> = {
  ok: "border-green-700 bg-green-50 text-green-900",
  warn: "border-amber-600 bg-amber-50 text-amber-950",
  info: "border-blue-700 bg-blue-50 text-blue-950",
  "": "border-slate-400 bg-slate-50 text-slate-900",
};
function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-sm ${toneClass[tone]}`}>
      {children}
    </span>
  );
}
const determined = isDetermined;
function topicState(
  applicability: Applicability | null | undefined,
  topic: "eipd" | "infancia",
  label: string
): { text: string; tone: Tone } {
  if (!applicability || applicability.revision === 0)
    return { text: "Bloqueada · falta determinar aplicabilidad", tone: "warn" };
  if (!applicability.current)
    return { text: "Bloqueada · la determinación requiere revisión", tone: "warn" };
  switch (applicability[topic].state) {
    case "corresponde":
      return { text: "Habilitada", tone: "ok" };
    case "no_corresponde":
      return { text: `No corresponde ${label}`, tone: "" };
    case "informacion_insuficiente":
      return { text: "Bloqueada · información insuficiente", tone: "warn" };
    default:
      return { text: "Bloqueada · pendiente de analizar", tone: "warn" };
  }
}
export function AssessmentSummary({
  applicability,
  scope,
  row,
  annexCount,
  hasUnsaved,
  readOnly,
  onDetermine,
  onOpen,
  onOpenDocuments,
  documents,
  onOpenDocument,
}: {
  applicability: Applicability | null | undefined;
  scope: { eipd: boolean; infancia: boolean };
  row: Assessment | null;
  annexCount: number | null;
  hasUnsaved: boolean;
  readOnly: boolean;
  onDetermine: () => void;
  onOpen: (section: SummarySection) => void;
  onOpenDocuments: () => void;
  documents?: DocumentStatus[] | null;
  onOpenDocument?: (key: DocumentKey) => void;
}) {
  const hasBasis = !!row?.legal_basis;
  const hasJustification = !!row?.justification?.trim();
  const preparation: Row[] = [
    {
      id: "alcance",
      label: "Alcance de la evaluación",
      state: "Solo lectura",
      tone: "",
      done: true,
      open: () => onOpen("alcance"),
    },
    {
      id: "base",
      label: "Base y fundamento",
      state: !row
        ? "Cargando"
        : !hasBasis
          ? "Sin base elegida"
          : !hasJustification
            ? `${basisLabels[row.legal_basis ?? ""] ?? row.legal_basis} · falta fundamento`
            : `${basisLabels[row.legal_basis ?? ""] ?? row.legal_basis} · guardada`,
      tone: !row ? "" : hasBasis && hasJustification ? "ok" : "warn",
      done: hasBasis && hasJustification,
      open: () => onOpen("base"),
    },
    {
      id: "aplicabilidad",
      label: "Determinar aplicabilidad",
      state: determined(applicability)
        ? "Determinación guardada"
        : applicability && applicability.revision > 0
          ? "Por revisar · alcance modificado"
          : "Sin guardar",
      tone: determined(applicability) ? "ok" : "warn",
      done: determined(applicability),
      open: onDetermine,
    },
    {
      id: "anexos",
      label: "Anexos de respaldo",
      state:
        annexCount === null
          ? "Cargando"
          : annexCount === 0
            ? "Opcional · sin anexos registrados"
            : `${annexCount} registrado${annexCount === 1 ? "" : "s"}`,
      tone: annexCount ? "ok" : "",
      done: !!annexCount,
      optional: true,
      open: () => onOpen("anexos"),
    },
  ];
  const eipd = topicState(applicability, "eipd", "EIPD");
  const child = topicState(applicability, "infancia", "Infancia y adolescencia");
  const completion: Row[] = [
    {
      id: "eipd",
      label: "Completar EIPD",
      state: eipd.text,
      tone: eipd.tone,
      done: false,
      open: () => (scope.eipd ? onOpen("eipd") : onDetermine()),
    },
    {
      id: "infancia",
      label: "Infancia y adolescencia",
      state: child.text,
      tone: child.tone,
      done: false,
      open: () => (scope.infancia ? onOpen("infancia") : onDetermine()),
    },
  ];
  const { done: prepared, total: preparedTotal } = preparationProgress({ applicability, row });
  const next = hasUnsaved
    ? {
        title: "Guardar los cambios pendientes",
        detail:
          "Hay ediciones sin guardar en esta evaluación. Los documentos y las descargas usan solo lo guardado en el servidor.",
        action: "Ir a Base y fundamento",
        run: () => onOpen("base"),
      }
    : !hasBasis || !hasJustification
      ? {
          title: "Completar Base y fundamento",
          detail: "Elige la base de licitud y explica en qué se apoya.",
          action: "Ir a Base y fundamento",
          run: () => onOpen("base"),
        }
      : !determined(applicability)
        ? {
            title: "Determinar aplicabilidad",
            detail:
              "Con la base y el fundamento ya definidos, indica si corresponde una EIPD y el análisis de infancia y adolescencia. Al guardar se habilitan o se bloquean esas secciones.",
            action: "Ir a Determinar aplicabilidad",
            run: onDetermine,
          }
        : scope.eipd
          ? {
              title: "Completar la EIPD",
              detail:
                "La EIPD está habilitada. Abre el borrador para ver sus pendientes documentales.",
              action: "Ir a Completar EIPD",
              run: () => onOpen("eipd"),
            }
          : {
              title: "Revisar las versiones registradas",
              detail:
                "Consulta las versiones guardadas antes de pedir una revisión o decisión. Registrar una versión congela lo guardado.",
              action: "Abrir Versiones registradas",
              run: onOpenDocuments,
            };
  const list = (title: string, rows: Row[]) => (
    <section aria-label={title} className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      <ul className="divide-y rounded border">
        {rows.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <span>
              <span className="font-medium">{item.label}</span>{" "}
              <Chip tone={item.tone}>{item.state}</Chip>
            </span>
            <button type="button" onClick={item.open} aria-label={`Abrir ${item.label}`}>
              Abrir
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  const documentRow = (doc: DocumentStatus) => {
    const text = documentStatusText(doc);
    const duty = documentDutyText(doc);
    const tone: Tone = doc.state === "waiting" ? "warn" : doc.state === "reviewed" ? "info" : "";
    return (
      <li
        key={doc.key}
        className={`flex flex-wrap items-center justify-between gap-3 border-l-8 p-3 ${documentIdentity[doc.key].stripe}`}
      >
        <span>
          <span className="font-medium">{doc.name}</span> <Chip tone={tone}>{text}</Chip>
          {duty && (
            <span className="mt-1 block text-sm" data-testid={`duty-${doc.key}`}>
              {duty}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => onOpenDocument?.(doc.key)}
          aria-label={`Abrir versiones de ${doc.name}`}
        >
          Abrir
        </button>
      </li>
    );
  };
  const waiting = documents?.filter((doc) => doc.state === "waiting") ?? [];
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold">Resumen de la evaluación</h2>
      <p className="text-sm">
        Aquí ves lo que ya está guardado y lo que falta. El avance cuenta secciones con datos
        guardados; esto no acredita cumplimiento.
        {readOnly && " Tu rol permite solo consulta."}
      </p>
      <section
        aria-label="Siguiente paso recomendado"
        className="space-y-2 rounded bg-blue-950 p-5 text-white"
      >
        <p className="text-sm">Siguiente paso recomendado</p>
        <p className="text-lg font-semibold">{next.title}</p>
        <p>{next.detail}</p>
        <button
          type="button"
          className="!bg-white !text-blue-950"
          onClick={next.run}
          data-testid="summary-next"
        >
          {next.action}
        </button>
      </section>
      <section aria-label="Etapas de la evaluación" className="space-y-2">
        <h3 className="font-semibold">Etapas de la evaluación</h3>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <li className="space-y-1 rounded border p-3">
            <p className="font-semibold">1. Preparar</p>
            <p className="text-sm">
              {prepared} de {preparedTotal} secciones con datos guardados. Los anexos son
              opcionales.
            </p>
            <div
              role="img"
              aria-label={`${prepared} de ${preparedTotal} secciones de Preparar con datos guardados`}
              className="h-2 rounded bg-slate-200"
            >
              <div
                className="h-2 rounded bg-blue-800"
                style={{ width: `${(prepared / preparedTotal) * 100}%` }}
              />
            </div>
          </li>
          <li className="space-y-1 rounded border p-3">
            <p className="font-semibold">2. Completar</p>
            <p className="text-sm">
              EIPD: {eipd.text.toLowerCase()}. Infancia y adolescencia: {child.text.toLowerCase()}.
            </p>
          </li>
          <li className="space-y-1 rounded border p-3">
            <p className="font-semibold">3. Registrar versión</p>
            <p className="text-sm">
              Congela una copia de lo guardado para que otras personas la revisen.
            </p>
          </li>
          <li className="space-y-1 rounded border p-3">
            <p className="font-semibold">4. Revisar y decidir</p>
            <p className="text-sm">
              La revisión emite un resultado. La decisión es de la organización.
            </p>
            <button type="button" onClick={onOpenDocuments}>
              Abrir Versiones registradas
            </button>
          </li>
          <li className="space-y-1 rounded border border-dashed bg-slate-50 p-3">
            <p className="font-semibold">5. Confirmar y activar</p>
            <Chip tone="info">Próximamente</Chip>
            <p className="text-sm">
              La confirmación y la activación de la EIPD siguen bloqueadas en esta entrega.
              Completar los campos no las habilita.
            </p>
          </li>
        </ol>
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {list("Preparar", preparation)}
        {list("Completar", completion)}
      </div>
      {documents && (
        <section aria-label="Estado de los documentos registrados" className="space-y-2">
          <h3 className="font-semibold">Estado de los documentos registrados</h3>
          <p className="text-sm">
            {waiting.length
              ? `${waiting.length} documento${waiting.length === 1 ? "" : "s"} con una versión registrada sin revisión, a la espera de otra persona.`
              : "Última versión de cada documento y quién puede actuar sobre ella."}{" "}
            Registrar o revisar una versión no activa nada.
          </p>
          <ul className="divide-y rounded border">{documents.map(documentRow)}</ul>
        </section>
      )}
    </div>
  );
}
