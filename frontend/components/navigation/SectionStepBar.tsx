"use client";

// Guía de la sección y barra Anterior / Siguiente de una evaluación. Solo navega entre
// las mismas secciones de la barra de secciones; no guarda, no valida y no confirma nada.
// Cada formulario conserva su propio botón de guardado y sus condiciones.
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
export function SectionStepBar({
  items,
  current,
  onGo,
}: {
  items: StepItem[];
  current: Pick<StepItem, "id" | "step">;
  onGo: (item: StepItem) => void;
}) {
  const index = items.findIndex(
    (item) => item.id === current.id && (item.step ?? 0) === (current.step ?? 0)
  );
  const previous = index > 0 ? items[index - 1] : null;
  const next = index >= 0 && index < items.length - 1 ? items[index + 1] : null;
  const guide = guides[current.id];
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
        <button type="button" disabled={!previous} onClick={() => previous && onGo(previous)}>
          {previous ? `Anterior: ${previous.label}` : "Anterior"}
        </button>
        <span className="text-sm">
          {index >= 0 ? `Sección ${index + 1} de ${items.length}` : ""}
        </span>
        <button type="button" disabled={!next} onClick={() => next && onGo(next)}>
          {next ? `Siguiente: ${next.label}` : "Siguiente"}
        </button>
      </nav>
    </div>
  );
}
