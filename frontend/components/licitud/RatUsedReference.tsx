"use client";
// Referencia del RAT usado en la evaluación: la copia congelada que se guardó al crearla
// (finalidad, categorías de datos y titulares) y, si el RAT cambió después, un aviso. El
// aviso viene de la lectura del servidor (`rat_context_current`); si no se puede consultar
// no se afirma nada.
import { useEffect, useState } from "react";
import { licitudApi, type Assessment, type Scope } from "@/lib/api/licitud";

function formatDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Santiago",
  });
}

function names(items?: { category_name: string }[]) {
  const list = (items ?? []).map((item) => item.category_name).filter(Boolean);
  return list.length ? list.join(", ") : "sin registro";
}

export function RatUsedReference({
  row,
  scope,
  assessmentId,
  reloadKey,
}: {
  row: Assessment;
  scope: () => Promise<Scope>;
  assessmentId: string;
  reloadKey: string;
}) {
  const [current, setCurrent] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const found = await licitudApi.readiness(await scope(), assessmentId);
      if (live)
        setCurrent(
          typeof found.rat_context_current === "boolean" ? found.rat_context_current : null
        );
    })().catch(() => live && setCurrent(null));
    return () => {
      live = false;
    };
    // `scope` se recrea en cada render; solo importa cuándo cambian la evaluación o lo guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId, reloadKey]);
  const snapshot = row.rat_context_snapshot;
  const date = formatDate(row.created_at);
  return (
    <aside
      aria-label="RAT usado en esta evaluación"
      data-testid="rat-used-reference"
      className="space-y-1 rounded border border-slate-300 bg-slate-50 p-3 text-sm"
    >
      <p className="font-semibold">
        RAT usado · evaluación n.º {row.version}
        {date ? ` · al ${date}` : ""}
      </p>
      <p>Finalidad: {row.purpose_snapshot}</p>
      <p>Categorías de datos: {names(snapshot?.data_categories)}</p>
      <p>Titulares: {names(snapshot?.data_subjects)}</p>
      {current === false && (
        <p role="status" className="rounded border border-amber-400 bg-amber-50 p-2 font-semibold">
          El RAT cambió después de esta evaluación. Lo que ves es el RAT de ese momento; revisa el
          alcance para decidir si se actualiza.
        </p>
      )}
      {current === true && <p>El RAT actual coincide con este.</p>}
    </aside>
  );
}
