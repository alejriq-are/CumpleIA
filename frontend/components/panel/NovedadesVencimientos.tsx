"use client";

// Área destacada del Panel principal: compromisos que vencen o ya vencieron. Reúne el plan de la
// autoevaluación, las revisiones del RAT y las funciones con fecha de término. Solo lectura; cada fila lleva a donde se
// gestiona.
import { useEffect, useMemo, useState } from "react";
import { completeApi } from "@/lib/api/autoevaluacion-completa";
import { api } from "@/lib/api/client";
import { licitudReviewsApi } from "@/lib/api/licitud-reviews";
import { sessionToken } from "@/lib/auth/session";
import {
  bucketOf,
  itemsFromAuthorities,
  itemsFromBaseReviews,
  itemsFromResults,
  itemsFromTreatments,
  localDay,
  setPlanFocus,
  sortByDate,
  whenLabel,
  type Bucket,
  type DueItem,
} from "@/lib/panel/vencimientos";

type Filter = "todos" | Exclude<Bucket, "despues">;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "vencidos", label: "Vencidos" },
  { key: "hoy", label: "Hoy" },
  { key: "semana", label: "Próximos 7 días" },
  { key: "mes", label: "Entre 8 y 30 días" },
];
const PAGE = 6;

export function NovedadesVencimientos({
  organizationId,
  onOpenPlan,
  onOpenFunctions,
  onOpenTreatment,
  onOpenBase,
  resume,
}: {
  organizationId: string;
  onOpenPlan: () => void;
  onOpenFunctions: () => void;
  onOpenTreatment: (treatmentId: string) => void;
  onOpenBase: (treatmentId: string, assessmentId: string) => void;
  resume?: { label: string; context: string; onClick: () => void } | null;
}) {
  const [items, setItems] = useState<DueItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("todos");
  const [shown, setShown] = useState(PAGE);
  const today = localDay(new Date());

  useEffect(() => {
    let active = true;
    setItems(null);
    setFailed(false);
    (async () => {
      const token = await sessionToken();
      const [results, revision, decision, treatments, bases] = await Promise.allSettled([
        completeApi.getResults(token, organizationId),
        completeApi.authorities(token, organizationId, "revision"),
        completeApi.authorities(token, organizationId, "decision"),
        api.rat.treatments(token, organizationId),
        licitudReviewsApi.list(token, organizationId),
      ]);
      if (!active) return;
      setFailed(
        [results, revision, decision, treatments, bases].some((r) => r.status === "rejected")
      );
      setItems(
        sortByDate([
          ...itemsFromResults(results.status === "fulfilled" ? results.value : null),
          ...itemsFromTreatments(treatments.status === "fulfilled" ? treatments.value : null),
          ...itemsFromBaseReviews(bases.status === "fulfilled" ? bases.value : null),
          ...(revision.status === "fulfilled"
            ? itemsFromAuthorities("revision", revision.value)
            : []),
          ...(decision.status === "fulfilled"
            ? itemsFromAuthorities("decision", decision.value)
            : []),
        ])
      );
    })().catch(() => active && (setItems([]), setFailed(true)));
    return () => {
      active = false;
    };
  }, [organizationId]);

  const counts = useMemo(() => {
    const c: Record<Bucket, number> = { vencidos: 0, hoy: 0, semana: 0, mes: 0, despues: 0 };
    for (const i of items ?? []) c[bucketOf(i.date, today)] += 1;
    return c;
  }, [items, today]);
  const total = counts.vencidos + counts.hoy + counts.semana + counts.mes;
  const visible = (items ?? []).filter((i) => {
    const b = bucketOf(i.date, today);
    return b !== "despues" && (filter === "todos" || filter === b);
  });
  const countOf = (f: Filter) => (f === "todos" ? total : counts[f]);

  return (
    <section
      aria-labelledby="novedades-titulo"
      data-testid="novedades-vencimientos"
      className="max-w-full space-y-3 rounded bg-blue-800 p-4 text-white"
    >
      <div>
        <h2 id="novedades-titulo" className="text-lg font-semibold">
          Novedades y vencimientos
        </h2>
        <p className="text-sm text-blue-100">
          Compromisos del plan de la autoevaluación, revisiones de actividades del RAT y de bases de
          licitud, y funciones que vencen, de los próximos 30 días y los ya vencidos.
        </p>
      </div>
      {items === null ? (
        <p role="status" className="text-sm">
          Consultando compromisos…
        </p>
      ) : (
        <>
          <div role="group" aria-label="Filtrar compromisos" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => {
                  setFilter(f.key);
                  setShown(PAGE);
                }}
                className={`rounded-lg border px-3 py-1 text-sm ${
                  filter === f.key
                    ? "border-white bg-white font-semibold text-blue-900"
                    : "border-blue-300 text-white"
                }`}
              >
                {f.label} ({countOf(f.key)})
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="text-sm" data-testid="novedades-vacio">
              {total === 0
                ? "No hay compromisos vencidos ni que venzan en los próximos 30 días."
                : "No hay compromisos en este filtro."}
            </p>
          ) : (
            <ul className="space-y-2">
              {visible.slice(0, shown).map((i) => {
                const overdue = bucketOf(i.date, today) === "vencidos";
                return (
                  <li
                    key={i.id}
                    data-testid="novedad"
                    className="flex flex-wrap items-start justify-between gap-2 rounded bg-white p-3 text-gray-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold ${overdue ? "text-red-700" : ""}`}>
                        {whenLabel(i.date, today)} · {i.date.split("-").reverse().join("-")}
                        {i.recommended ? " (fecha recomendada)" : ""}
                      </p>
                      <p className="text-sm">{i.title}</p>
                      <p className="text-xs text-gray-600">{i.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (i.kind === "plan") {
                          setPlanFocus(i.questionId ?? null);
                          onOpenPlan();
                        } else if (i.kind === "rat") onOpenTreatment(i.treatmentId ?? "");
                        else if (i.kind === "base")
                          onOpenBase(i.treatmentId ?? "", i.assessmentId ?? "");
                        else onOpenFunctions();
                      }}
                      className="rounded-lg border border-blue-800 px-3 py-1 text-sm font-medium text-blue-900"
                    >
                      {i.kind === "plan"
                        ? "Abrir plan"
                        : i.kind === "rat"
                          ? "Abrir actividad"
                          : i.kind === "base"
                            ? "Abrir base de licitud"
                            : "Abrir facultades"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {visible.length > shown && (
            <button
              type="button"
              onClick={() => setShown(shown + PAGE)}
              className="text-sm underline"
            >
              Mostrar {Math.min(PAGE, visible.length - shown)} más
            </button>
          )}
          {counts.despues > 0 && (
            <p className="text-xs text-blue-100">
              {counts.despues} compromisos más adelante, a más de 30 días.
            </p>
          )}
          {failed && (
            <p role="status" className="text-xs text-blue-100">
              No se pudo consultar una parte de los compromisos; la lista puede estar incompleta.
            </p>
          )}
        </>
      )}
      {resume && (
        <button
          type="button"
          onClick={resume.onClick}
          className="block max-w-full border-t border-blue-600 pt-3 text-left text-sm"
        >
          <span className="underline">Continuar en {resume.label}</span>
          <span className="block text-xs text-blue-200">{resume.context}</span>
        </button>
      )}
    </section>
  );
}
