import type { LastChange } from "@/lib/api/autoevaluacion-completa";
import { COMPLETA } from "@/lib/autoevaluacion/textos";

/** Último cambio de una respuesta con su motivo (viene de la bitácora; solo lectura). */
export function UltimoCambio({ change, testId }: { change?: LastChange | null; testId?: string }) {
  if (!change) return null;
  const date = new Date(change.at).toLocaleDateString("es-CL");
  return (
    <p className="text-xs text-gray-500" data-testid={testId}>
      {COMPLETA.ultimoCambio}: {date}
      {change.by ? ` · ${change.by}` : ""} · Motivo: {change.reason}
    </p>
  );
}
