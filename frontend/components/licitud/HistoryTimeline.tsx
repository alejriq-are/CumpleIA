"use client";

// Línea de tiempo de Historial y descargas: lo registrado en la evaluación, el más reciente
// arriba y agrupado por día. Solo lectura; no registra, revisa ni decide nada.
import { useEffect, useId, useState } from "react";
import { PersonName } from "@/components/organizacion/PersonName";
import {
  groupByDay,
  loadTimeline,
  timeLabel,
  type TimelineKind,
  type TimelineResult,
} from "@/lib/licitud/evaluation-timeline";
import { documentIdentity } from "@/lib/licitud/document-identity";
import { documentNames } from "@/lib/licitud/document-status";

const filters: { key: "todos" | TimelineKind; label: string }[] = [
  { key: "todos", label: "Todo" },
  { key: "registro", label: "Versiones" },
  { key: "revision", label: "Revisiones" },
  { key: "decision", label: "Decisiones" },
];
const kindMarks: Record<TimelineKind, string> = { registro: "●", revision: "◆", decision: "■" };

export function HistoryTimeline({
  organizationId,
  scope,
  reloadKey,
}: {
  organizationId: string;
  scope: () => Promise<{
    organizationId: string;
    treatmentId: string;
    assessmentId: string;
    token: string;
  }>;
  reloadKey: string;
}) {
  const [result, setResult] = useState<TimelineResult | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<"todos" | TimelineKind>("todos");
  const name = useId();
  useEffect(() => {
    let current = true;

    setResult(null);
    setError(false);
    void scope()
      .then(loadTimeline)
      .then((value) => current && setResult(value))
      .catch(() => current && setError(true));
    return () => {
      current = false;
    };
    // `scope` se recrea en cada dibujo; solo importa cuándo cambia la evaluación o lo guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);
  const shown = result?.events.filter((e) => filter === "todos" || e.kind === filter) ?? [];
  return (
    <section aria-label="Línea de tiempo de la evaluación" className="space-y-3">
      <h3 className="text-lg font-semibold">Línea de tiempo</h3>
      <div
        role="radiogroup"
        aria-label="Filtrar la línea de tiempo"
        className="flex flex-wrap gap-2"
      >
        {filters.map((f) => (
          <label
            key={f.key}
            className={`relative cursor-pointer rounded border px-3 py-1.5 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700 ${
              filter === f.key
                ? "border-blue-800 bg-blue-800 !text-white"
                : "border-slate-400 bg-white text-slate-900 hover:bg-slate-50"
            }`}
          >
            <input
              type="radio"
              name={`${name}-filter`}
              value={f.key}
              checked={filter === f.key}
              onChange={() => setFilter(f.key)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            {f.label}
          </label>
        ))}
      </div>
      {!result && !error && <p role="status">Consultando lo registrado…</p>}
      {error && (
        <p role="alert">No se pudo consultar la línea de tiempo. Intenta de nuevo más tarde.</p>
      )}
      {result && result.failed.length > 0 && (
        <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-3 text-sm">
          No se pudo consultar el historial de:{" "}
          {result.failed.map((k) => documentNames[k]).join(", ")}. Lo que se muestra puede estar
          incompleto.
        </p>
      )}
      {result && result.failed.length < 3 && shown.length === 0 && (
        <p>No hay registros para este filtro en la evaluación.</p>
      )}
      {shown.length > 0 && (
        <div data-testid="history-timeline" className="space-y-4">
          {groupByDay(shown).map((group) => (
            <div key={group.day}>
              <h4 className="mb-2 font-semibold">{group.day}</h4>
              <ol className="space-y-2 border-l-2 border-slate-300 pl-4">
                {group.events.map((event) => {
                  const id = documentIdentity[event.document];
                  return (
                    <li
                      key={event.id}
                      data-kind={event.kind}
                      data-document={event.document}
                      className={`rounded border border-l-8 bg-white p-3 ${id.stripe}`}
                    >
                      <p className="text-sm">
                        <span aria-hidden="true" className="mr-2">
                          {kindMarks[event.kind]}
                        </span>
                        {timeLabel(event.at) && <span className="mr-2">{timeLabel(event.at)}</span>}
                        <span className={`rounded border px-2 py-0.5 font-semibold ${id.chip}`}>
                          {id.name}
                        </span>
                      </p>
                      <p className="font-semibold">{event.title}</p>
                      {event.detail && <p className="break-words">{event.detail}</p>}
                      {event.by && (
                        <p className="text-sm">
                          Registrada por:{" "}
                          <PersonName organizationId={organizationId} id={event.by} />
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}
      <p className="text-sm">
        Las revisiones y decisiones de infancia y adolescencia se consultan en Versiones
        registradas.
      </p>
    </section>
  );
}
