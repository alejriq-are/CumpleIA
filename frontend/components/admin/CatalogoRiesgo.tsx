"use client";

import { useEffect, useMemo, useState } from "react";
import type { CatalogoRiesgo, PreguntaRiesgo, RiesgoNivel } from "@/lib/api/admin-riesgo";

const RISK_LABEL: Record<RiesgoNivel, string> = { alto: "Alto", medio: "Medio", bajo: "Bajo" };
const RISK_STYLE: Record<RiesgoNivel, string> = {
  alto: "border-red-300 bg-red-50 text-red-900",
  medio: "border-amber-300 bg-amber-50 text-amber-900",
  bajo: "border-green-300 bg-green-50 text-green-900",
};
const BASIS_LABEL: Record<string, string> = {
  borrador_para_revision_juridica: "Borrador para revisión jurídica",
};

type Props = { load: () => Promise<CatalogoRiesgo> };

// Catálogo de la autoevaluación con su riesgo base y el fundamento propuesto, para el panel
// interno. Solo lectura: no cambia el catálogo ni el riesgo de ninguna organización.
export function CatalogoRiesgo({ load }: Props) {
  const [data, setData] = useState<CatalogoRiesgo | null>(null);
  const [error, setError] = useState("");
  const [risk, setRisk] = useState<"" | RiesgoNivel>("");
  const [criterion, setCriterion] = useState("");
  const [section, setSection] = useState("");
  const [onlyValidate, setOnlyValidate] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    load()
      .then((d) => active && setData(d))
      .catch(
        (e) => active && setError(e instanceof Error ? e.message : "No se pudo leer el catálogo.")
      );
    return () => {
      active = false;
    };
  }, [load]);

  const matches = (q: PreguntaRiesgo) => {
    const text = query.trim().toLowerCase();
    return (
      (!risk || q.base_risk === risk) &&
      (!criterion || q.criterion === criterion) &&
      (!onlyValidate || q.needs_validation === true) &&
      (!text || `${q.id} ${q.article} ${q.text} ${q.rationale ?? ""}`.toLowerCase().includes(text))
    );
  };
  const sections = useMemo(
    () =>
      (data?.sections ?? [])
        .filter((s) => !section || s.id === section)
        .map((s) => ({ ...s, questions: s.questions.filter(matches) }))
        .filter((s) => s.questions.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, risk, criterion, section, onlyValidate, query]
  );
  const shown = sections.reduce((n, s) => n + s.questions.length, 0);

  if (error)
    return (
      <p role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-900">
        {error}
      </p>
    );
  if (!data)
    return (
      <p role="status" className="text-sm text-gray-700">
        Consultando el catálogo…
      </p>
    );

  const select = "rounded border border-gray-300 bg-white px-2 py-1 text-sm";
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Catálogo de la autoevaluación</h1>
        <p className="text-sm text-gray-700">
          Versión {data.catalog_version}. Preguntas con su riesgo base y el fundamento propuesto.
          Solo lectura.
        </p>
        {data.basis_disclaimer ? (
          <p
            data-testid="catalogo-aviso"
            className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          >
            <strong>
              {BASIS_LABEL[data.basis_status ?? ""] ?? data.basis_status ?? "Fundamento"}.
            </strong>{" "}
            {data.basis_disclaimer}
          </p>
        ) : (
          <p
            data-testid="catalogo-aviso"
            className="rounded border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800"
          >
            No hay fundamentos redactados para esta versión del catálogo. Se muestran solo el riesgo
            base y el texto de cada pregunta.
          </p>
        )}
      </header>

      <dl data-testid="catalogo-totales" className="flex flex-wrap gap-3 text-sm">
        {[
          ["Preguntas", data.totals.questions],
          ["Riesgo alto", data.totals.alto],
          ["Riesgo medio", data.totals.medio],
          ["Riesgo bajo", data.totals.bajo],
          ["A validar", data.totals.to_validate],
        ].map(([label, value]) => (
          <div key={label} className="rounded border border-gray-200 bg-white px-3 py-2">
            <dt className="text-xs text-gray-600">{label}</dt>
            <dd className="text-lg font-semibold text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      {data.criteria.length > 0 && (
        <details className="rounded border border-gray-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-medium text-blue-800">
            Criterios de riesgo propuestos ({data.criteria.length})
          </summary>
          <ul className="mt-3 space-y-2 text-sm text-gray-800">
            {data.criteria.map((c) => (
              <li key={c.code}>
                <strong>
                  {c.code} · {c.name}
                </strong>{" "}
                ({RISK_LABEL[c.level]}): se asigna cuando la medida {c.when}.
              </li>
            ))}
          </ul>
        </details>
      )}

      <form
        aria-label="Filtros del catálogo"
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="text-sm">
          <span className="block text-xs text-gray-600">Buscar</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${select} w-56`}
            placeholder="ID, artículo o texto"
          />
        </label>
        <label className="text-sm">
          <span className="block text-xs text-gray-600">Riesgo base</span>
          <select
            value={risk}
            onChange={(e) => setRisk(e.target.value as "" | RiesgoNivel)}
            className={select}
          >
            <option value="">Todos</option>
            <option value="alto">Alto</option>
            <option value="medio">Medio</option>
            <option value="bajo">Bajo</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="block text-xs text-gray-600">Criterio</span>
          <select
            value={criterion}
            onChange={(e) => setCriterion(e.target.value)}
            className={select}
          >
            <option value="">Todos</option>
            {data.criteria.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block text-xs text-gray-600">Sección</span>
          <select value={section} onChange={(e) => setSection(e.target.value)} className={select}>
            <option value="">Todas</option>
            {data.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-1 text-sm">
          <input
            type="checkbox"
            checked={onlyValidate}
            onChange={(e) => setOnlyValidate(e.target.checked)}
          />
          Solo las marcadas «A validar»
        </label>
      </form>

      <p role="status" data-testid="catalogo-conteo" className="text-sm text-gray-700">
        Mostrando {shown} de {data.totals.questions} preguntas.
      </p>

      {sections.length === 0 ? (
        <p data-testid="catalogo-vacio" className="text-sm text-gray-700">
          Ninguna pregunta coincide con los filtros.
        </p>
      ) : (
        sections.map((s) => (
          <section key={s.id} aria-labelledby={`sec-${s.id}`} className="space-y-3">
            <h2 id={`sec-${s.id}`} className="text-lg font-semibold text-gray-900">
              {s.id} · {s.title}
            </h2>
            <ul className="space-y-3">
              {s.questions.map((q) => (
                <li
                  key={q.id}
                  data-testid={`pregunta-${q.id}`}
                  className="space-y-2 rounded border border-gray-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-gray-900">{q.id}</span>
                    <span className="text-gray-600">{q.article}</span>
                    <span
                      className={`rounded border px-2 py-0.5 font-medium ${RISK_STYLE[q.base_risk]}`}
                    >
                      Riesgo base: {RISK_LABEL[q.base_risk]}
                    </span>
                    {q.criterion && (
                      <span className="rounded border border-gray-300 bg-gray-50 px-2 py-0.5 text-gray-800">
                        {q.criterion} · {q.criterion_name}
                      </span>
                    )}
                    {q.needs_validation && (
                      <span className="rounded border border-blue-300 bg-blue-50 px-2 py-0.5 font-medium text-blue-900">
                        A validar
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-900">{q.text}</p>
                  <p className="text-xs text-gray-600">
                    {q.nature_label} · Se aplica: {q.applies_label}
                  </p>
                  {q.rationale ? (
                    <p className="text-sm text-gray-800">
                      <strong>Fundamento propuesto:</strong> {q.rationale}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-600">Sin fundamento redactado.</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
