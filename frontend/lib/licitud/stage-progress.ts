import type { Assessment } from "@/lib/api/licitud";
import type { Applicability } from "@/lib/api/navigation";

// Avance de la etapa Preparar: cuenta secciones con datos guardados en el servidor.
// No indica cumplimiento ni aprobación. Lo usan el Resumen y la pestaña de la etapa.
export type StageProgress = { done: number; total: number };

export function isDetermined(applicability: Applicability | null | undefined) {
  return !!applicability && applicability.revision > 0 && applicability.current;
}
export function preparationProgress(input: {
  applicability: Applicability | null | undefined;
  row: Assessment | null;
  annexCount?: number | null;
}): StageProgress {
  const { applicability } = input;
  // «Alcance de la evaluación» es de solo lectura y siempre cuenta como consultado. Base y
  // fundamento y los anexos de respaldo son documentos aparte: no entran en el avance de Preparar.
  const done = [isDetermined(applicability), true].filter(Boolean).length;
  return { done, total: 2 };
}
