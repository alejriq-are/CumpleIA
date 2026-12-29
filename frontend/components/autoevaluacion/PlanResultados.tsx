"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CompleteResults,
  Gap,
  PlanIn,
  PlanStatus,
  Risk,
} from "@/lib/api/autoevaluacion-completa";
import { AVISO_INDICE, COMPLETA } from "@/lib/autoevaluacion/textos";
import { onPlanFocus, takePlanFocus } from "@/lib/panel/vencimientos";
import {
  assessmentReportFileName,
  buildAssessmentReportHtml,
  resultsDigest,
} from "@/lib/autoevaluacion/informe-html";
import { UltimoCambio } from "./UltimoCambio";

export type PlanApi = {
  getResults: () => Promise<CompleteResults>;
  putPlan: (questionId: string, body: PlanIn) => Promise<CompleteResults>;
};

const RISKS: { value: Risk; label: string }[] = [
  { value: "alto", label: "Alto" },
  { value: "medio", label: "Medio" },
  { value: "bajo", label: "Bajo" },
];
const STATUSES: { value: PlanStatus; label: string }[] = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_curso", label: "En curso" },
  { value: "hecha", label: "Hecha" },
  { value: "descartada", label: "Descartada" },
];
const ANSWER_LABEL: Record<string, string> = { no: "No", partial: "Parcial" };

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100";

type Draft = {
  risk: Risk;
  riskReason: string;
  owner: string;
  due: string;
  dueReason: string;
  status: PlanStatus;
  statusReason: string;
  evidence: string;
};

export function dateLabel(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

function draftFrom(gap: Gap): Draft {
  const plan = gap.plan;
  return {
    risk: plan?.risk_adjusted ?? gap.base_risk,
    riskReason: plan?.risk_reason ?? "",
    owner: plan?.owner ?? "",
    due: plan?.agreed_due ?? "",
    dueReason: plan?.agreed_due_reason ?? "",
    status: plan?.status ?? "pendiente",
    statusReason: plan?.status_reason ?? "",
    evidence: plan?.evidence_ref ?? "",
  };
}

function missing(gap: Gap, d: Draft): string[] {
  const out: string[] = [];
  if (d.risk !== gap.base_risk && !d.riskReason.trim()) out.push("el motivo del cambio de riesgo");
  if (d.due && d.due !== gap.recommended_due && !d.dueReason.trim())
    out.push("el motivo de la fecha distinta de la recomendada");
  if (d.status === "descartada" && !d.statusReason.trim())
    out.push("el motivo para descartar la acción");
  return out;
}

function failureMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo completar la acción. Inténtalo de nuevo.";
}

function DescargarInforme({
  results,
  organizationName,
}: {
  results: CompleteResults;
  organizationName: string | null;
}) {
  const [failed, setFailed] = useState(false);
  async function download() {
    setFailed(false);
    try {
      const html = buildAssessmentReportHtml(
        results,
        { organizationName, generatedAt: new Date() },
        await resultsDigest(results)
      );
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = assessmentReportFileName(results, organizationName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => void download()}
        className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-medium text-blue-800"
      >
        {COMPLETA.informeBoton}
      </button>
      <p className="text-xs text-gray-500">{COMPLETA.informeAyuda}</p>
      {failed && (
        <p role="alert" className="text-xs text-red-700">
          {COMPLETA.informeError}
        </p>
      )}
    </div>
  );
}

export function PlanResultados({
  api,
  readOnly,
  organizationName = null,
  sectionTitles = {},
  onSection,
}: {
  api: PlanApi;
  readOnly: boolean;
  organizationName?: string | null;
  sectionTitles?: Record<string, string>;
  onSection: (section: string) => void;
}) {
  const [results, setResults] = useState<CompleteResults | null>(null);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [focusId, setFocusId] = useState<string | null>(null);

  const apply = useCallback((r: CompleteResults, only?: string) => {
    setResults(r);
    setDrafts((prev) => {
      const next = { ...prev };
      for (const gap of r.gaps)
        if (!only || gap.question_id === only || !next[gap.question_id])
          next[gap.question_id] = draftFrom(gap);
      return next;
    });
  }, []);

  const showFocus = useCallback(() => {
    const id = takePlanFocus();
    if (!id) return;
    setFocusId(id);
    // Después del desplazamiento propio de la navegación, que lleva la página al inicio.
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-testid="brecha-${CSS.escape(id)}"]`);
      if (!el) return;
      const header = el.closest(".min-w-0")?.querySelector("header");
      el.style.scrollMarginTop = `${(header?.getBoundingClientRect().height ?? 140) + 12}px`;
      el.scrollIntoView({ block: "start" });
    }, 150);
    window.setTimeout(() => setFocusId((cur) => (cur === id ? null : cur)), 8000);
  }, []);

  // Si la pantalla ya estaba abierta, el aviso llega mientras sigue montada.
  useEffect(() => onPlanFocus(showFocus), [showFocus]);
  // Si se monta después, o los datos llegan después, se atiende el pedido pendiente.
  useEffect(() => {
    if (results) showFocus();
  }, [results, showFocus]);

  useEffect(() => {
    let alive = true;
    api
      .getResults()
      .then((r) => alive && apply(r))
      .catch((e) => alive && setError(failureMessage(e)));
    return () => {
      alive = false;
    };
  }, [api, apply]);

  async function save(gap: Gap) {
    const d = drafts[gap.question_id];
    const id = gap.question_id;
    setBusy((b) => ({ ...b, [id]: true }));
    setSaved((s) => ({ ...s, [id]: false }));
    setErrors((e) => ({ ...e, [id]: "" }));
    try {
      const changedRisk = d.risk !== gap.base_risk;
      const result = await api.putPlan(id, {
        risk_adjusted: changedRisk ? d.risk : null,
        risk_reason: changedRisk ? d.riskReason.trim() : null,
        owner: d.owner.trim() || null,
        agreed_due: d.due || null,
        agreed_due_reason: d.due && d.due !== gap.recommended_due ? d.dueReason.trim() : null,
        status: d.status,
        status_reason: d.status === "descartada" ? d.statusReason.trim() : null,
        evidence_ref: d.evidence.trim() || null,
      });
      apply(result, id);
      setSaved((s) => ({ ...s, [id]: true }));
    } catch (e) {
      setErrors((x) => ({ ...x, [id]: failureMessage(e) }));
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  }

  if (error)
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  if (!results) return <p className="text-sm text-gray-500">Cargando…</p>;

  const s = results.summary;
  const set = (id: string, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  return (
    <div className="space-y-4" data-testid="brechas-plan">
      <div className="space-y-1 rounded-lg border border-gray-200 bg-white p-4" aria-live="polite">
        <p className="text-sm text-gray-700">
          <strong>
            {s.gaps_total} {s.gaps_total === 1 ? "brecha" : "brechas"}
          </strong>{" "}
          · Alto {s.gaps_by_risk.alto} · Medio {s.gaps_by_risk.medio} · Bajo {s.gaps_by_risk.bajo}
        </p>
        <p className="text-sm text-gray-700">
          Entrada en vigencia de la ley: {dateLabel(results.effective_date)}. Fecha de esta
          evaluación: {dateLabel(results.assessment_date)}.
        </p>
        {(s.pending_flags > 0 || s.unanswered_applicable_questions > 0) && (
          <p className="text-sm text-amber-800">
            Hay {s.pending_flags} supuestos pendientes y {s.unanswered_applicable_questions}{" "}
            preguntas aplicables sin responder: pueden aparecer más brechas.{" "}
            <button type="button" onClick={() => onSection("generales")} className="underline">
              Ir a la autoevaluación
            </button>
          </p>
        )}
        {s.declared_compliant_pending_check > 0 && (
          <p className="text-xs text-gray-600">
            {s.declared_compliant_pending_check === 1
              ? "1 respuesta «Sí» queda pendiente de comprobar con su evidencia."
              : `${s.declared_compliant_pending_check} respuestas «Sí» quedan pendientes de comprobar con su evidencia.`}
          </p>
        )}
        <p className="text-xs text-gray-500">{COMPLETA.planAviso}</p>
        <p className="text-xs text-gray-500">{AVISO_INDICE}</p>
      </div>

      <DescargarInforme results={results} organizationName={organizationName} />

      {results.gaps.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-600">
          {COMPLETA.planSinBrechas}
        </p>
      ) : (
        <ul className="space-y-3">
          {results.gaps.map((gap) => {
            const id = gap.question_id;
            const d = drafts[id] ?? draftFrom(gap);
            const isBusy = !!busy[id];
            const lacking = missing(gap, d);
            return (
              <li
                key={id}
                className={`space-y-2 rounded-lg border bg-white p-3 ${
                  focusId === id ? "border-blue-700 ring-2 ring-blue-700" : "border-gray-200"
                }`}
                data-testid={`brecha-${id}`}
              >
                <p className="text-sm font-medium text-gray-900">{gap.text}</p>
                <p className="text-xs text-gray-500" data-testid={`ubicacion-${id}`}>
                  <span className="font-semibold text-gray-700">
                    {gap.section_id}
                    {sectionTitles[gap.section_id] ? ` · ${sectionTitles[gap.section_id]}` : ""}
                  </span>
                  {" · "}
                  <span className="font-mono font-semibold text-gray-700">{gap.question_id}</span>
                  {" · "}
                  {gap.article} · Respondiste: {ANSWER_LABEL[gap.answer] ?? gap.answer}
                  {gap.note ? ` · Nota: ${gap.note}` : ""}
                </p>
                <UltimoCambio change={gap.last_change} testId={`ultimo-cambio-${id}`} />
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Riesgo: </span>
                  {RISKS.find((r) => r.value === gap.risk)?.label}
                  {gap.risk !== gap.base_risk ? " (ajustado)" : ""}
                  {gap.criterion
                    ? ` · Criterio del riesgo base: ${gap.criterion} ${gap.criterion_name}`
                    : ""}{" "}
                  · <span className="font-medium">Fecha recomendada: </span>
                  {dateLabel(gap.recommended_due)}
                </p>
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Acción sugerida: </span>
                  {gap.corrective_action}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-gray-600">
                    Riesgo
                    <select
                      aria-label="Riesgo"
                      value={d.risk}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { risk: e.target.value as Risk })}
                      className={`${inputClass} font-normal`}
                    >
                      {RISKS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-gray-600">
                    Responsable
                    <input
                      type="text"
                      value={d.owner}
                      maxLength={200}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { owner: e.target.value })}
                      className={`${inputClass} font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-medium text-gray-600">
                    Fecha acordada
                    <input
                      type="date"
                      value={d.due}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { due: e.target.value })}
                      className={`${inputClass} font-normal`}
                    />
                  </label>
                  <label className="block text-xs font-medium text-gray-600">
                    Estado
                    <select
                      value={d.status}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { status: e.target.value as PlanStatus })}
                      className={`${inputClass} font-normal`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {d.risk !== gap.base_risk && (
                  <label className="block text-xs font-medium text-gray-600">
                    Motivo del cambio de riesgo (obligatorio)
                    <textarea
                      value={d.riskReason}
                      maxLength={1000}
                      rows={2}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { riskReason: e.target.value })}
                      className={`${inputClass} font-normal`}
                    />
                  </label>
                )}
                {d.due && d.due !== gap.recommended_due && (
                  <label className="block text-xs font-medium text-gray-600">
                    Motivo de la fecha distinta (obligatorio)
                    <textarea
                      value={d.dueReason}
                      maxLength={1000}
                      rows={2}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { dueReason: e.target.value })}
                      className={`${inputClass} font-normal`}
                    />
                  </label>
                )}
                {d.status === "descartada" && (
                  <label className="block text-xs font-medium text-gray-600">
                    Motivo para descartar (obligatorio)
                    <textarea
                      value={d.statusReason}
                      maxLength={1000}
                      rows={2}
                      disabled={isBusy || readOnly}
                      onChange={(e) => set(id, { statusReason: e.target.value })}
                      className={`${inputClass} font-normal`}
                    />
                  </label>
                )}
                <label className="block text-xs font-medium text-gray-600">
                  Respaldo (referencia en texto, opcional)
                  <input
                    type="text"
                    value={d.evidence}
                    maxLength={500}
                    disabled={isBusy || readOnly}
                    onChange={(e) => set(id, { evidence: e.target.value })}
                    className={`${inputClass} font-normal`}
                  />
                </label>
                {!readOnly && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={isBusy || lacking.length > 0}
                      onClick={() => void save(gap)}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                    >
                      {COMPLETA.planGuardar}
                    </button>
                    {lacking.length > 0 && (
                      <p role="status" className="text-xs text-amber-800">
                        Falta indicar {lacking.join(" y ")}.
                      </p>
                    )}
                    {saved[id] && !isBusy && <p className="text-xs text-green-700">Guardado</p>}
                  </div>
                )}
                {errors[id] && (
                  <p role="alert" className="text-xs text-red-700">
                    {errors[id]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {results.opportunities.length > 0 && (
        <section className="space-y-2" aria-labelledby="plan-oportunidades">
          <h2 id="plan-oportunidades" className="text-base font-semibold text-gray-900">
            {COMPLETA.planOportunidades}
          </h2>
          <p className="text-xs text-gray-500">{COMPLETA.planOportunidadesAyuda}</p>
          <ul className="space-y-2">
            {results.opportunities.map((o) => (
              <li
                key={o.question_id}
                className="rounded-lg border border-gray-200 bg-white p-3 text-sm"
                data-testid={`oportunidad-${o.question_id}`}
              >
                <p className="font-medium text-gray-900">{o.text}</p>
                <p className="text-xs text-gray-500">
                  <span className="font-mono font-semibold text-gray-700">{o.question_id}</span> ·{" "}
                  {o.article} · Respondiste: {ANSWER_LABEL[o.answer] ?? o.answer}
                </p>
                <UltimoCambio change={o.last_change} testId={`ultimo-cambio-${o.question_id}`} />
                <p className="text-gray-700">
                  <span className="font-medium">Acción sugerida: </span>
                  {o.corrective_action}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
