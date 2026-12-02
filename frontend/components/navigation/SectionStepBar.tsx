"use client";

// Guía de la sección y barra Anterior · Guardar · Siguiente de una evaluación. Navega entre
// las mismas secciones de la barra de secciones. Guardar y Guardar y continuar solo delegan
// en el guardado de cada formulario (registro de section-savers): no validan ni confirman
// nada por su cuenta, y cada formulario conserva su botón, sus condiciones y sus avisos.
import { useId, useState } from "react";
import { saveSection, useSectionSavers } from "./section-savers";
export type StepItem = { id: string; label: string; step?: number };
const guides: Record<string, string> = {
  resumen:
    "Aquí ves lo guardado y lo que falta. Sigue el paso recomendado; el avance no acredita cumplimiento.",
  aplicabilidad:
    "Indica si corresponde una EIPD y el análisis de infancia y adolescencia. Al guardar se habilitan o se bloquean esas secciones.",
  alcance: "Contexto del RAT asociado a esta evaluación. Es de solo lectura.",
  base: "Elige la base de licitud y explica en qué se apoya. Guardar no aprueba la evaluación.",
  anexos: "Registra los anexos de respaldo. Guardar un anexo no equivale a una aprobación.",
  eipd: "Completa el borrador de la EIPD por pasos. Guardar el borrador no activa la EIPD.",
  infancia: "Documenta infancia y adolescencia cuando corresponda según la determinación guardada.",
  preparar: "Prepara una nueva versión documental de infancia a partir de lo guardado.",
  revisar: "Mira lo guardado. Abrir una versión no emite una revisión formal.",
  historial: "Descarga el expediente con lo guardado en el servidor.",
};
const saverLabels: Record<string, string> = {
  aplicabilidad: "la determinación",
  base: "la base y fundamento",
  "eipd:1-borrador": "el borrador EIPD",
  "eipd:2-valoracion": "la valoración de riesgos",
  infancia: "el documento de infancia",
};
export function SectionStepBar({
  items,
  current,
  onGo,
}: {
  items: StepItem[];
  current: Pick<StepItem, "id" | "step">;
  onGo: (item: StepItem) => void;
}) {
  const registry = useSectionSavers();
  const noteId = useId();
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const index = items.findIndex(
    (item) => item.id === current.id && (item.step ?? 0) === (current.step ?? 0)
  );
  const previous = index > 0 ? items[index - 1] : null;
  // Fuera de la secuencia (p. ej. «Evaluaciones y creación de borrador») no hay posición,
  // pero sí un destino claro: la primera sección de la evaluación.
  const next =
    index >= 0 ? (index < items.length - 1 ? items[index + 1] : null) : (items[0] ?? null);
  const guide = guides[current.id];
  const savers = registry ? registry.list(current.id) : [];
  const dirty = savers.filter((s) => s.dirty);
  const blocked = dirty.find((s) => !s.canSave && !s.deferred);
  const hasChanges = dirty.length > 0;
  const busy = saving || savers.some((s) => s.busy);
  async function run(): Promise<boolean> {
    if (!registry) return false;
    setSaving(true);
    setStatus(null);
    try {
      const out = await saveSection(registry, current.id, saverLabels);
      if (out.ok) {
        setStatus(out.saved ? { ok: true, text: "Cambios guardados." } : null);
        return true;
      }
      setStatus({
        ok: false,
        text: `No se guardó ${out.failed}. ${out.reason}${
          out.saved ? " Lo anterior sí quedó guardado." : ""
        } No se cambió de sección.`,
      });
      return false;
    } finally {
      setSaving(false);
    }
  }
  const nextLabel = next
    ? `${hasChanges ? "Guardar y continuar" : "Siguiente"}: ${next.label}`
    : "";
  return (
    <div className="mt-6 space-y-2">
      {guide && (
        <details className="rounded border bg-white p-3" data-testid="section-guide">
          <summary className="cursor-pointer font-semibold">Guía de esta sección</summary>
          <p className="mt-2">{guide}</p>
        </details>
      )}
      <nav
        aria-label="Anterior y siguiente sección"
        data-testid="step-bar"
        className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded border bg-white p-3"
      >
        <button
          type="button"
          disabled={!previous || busy}
          onClick={() => previous && onGo(previous)}
        >
          {previous ? `Anterior: ${previous.label}` : "Anterior"}
        </button>
        <span className="text-sm">
          {index >= 0 ? `Sección ${index + 1} de ${items.length}` : ""}
        </span>
        {savers.length > 0 && (
          <button
            type="button"
            data-testid="step-save"
            aria-describedby={hasChanges ? noteId : undefined}
            disabled={!hasChanges || !!blocked || busy}
            onClick={() => void run()}
          >
            {busy ? "Guardando…" : "Guardar"}
          </button>
        )}
        <button
          type="button"
          disabled={!next || (hasChanges && (!!blocked || busy)) || busy}
          onClick={async () => {
            if (!next) return;
            if (hasChanges && !(await run())) return;
            onGo(next);
          }}
        >
          {next ? nextLabel : "Siguiente"}
        </button>
        {hasChanges && next && (
          <button
            type="button"
            disabled={busy}
            data-testid="step-continue-unsaved"
            onClick={() => onGo(next)}
          >
            Continuar sin guardar
          </button>
        )}
      </nav>
      {hasChanges && (
        <p id={noteId} className="text-sm" data-testid="step-bar-note">
          {blocked
            ? `${blocked.reason ?? "Esta sección no permite guardar todavía."} Los cambios se conservan durante esta visita.`
            : "Hay cambios sin guardar en esta sección."}
        </p>
      )}
      {status && (
        <p
          role={status.ok ? "status" : "alert"}
          data-testid="step-bar-status"
          className={status.ok ? "text-sm text-teal-900" : "text-sm text-red-900"}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}
