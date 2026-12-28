"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CompleteResults,
  VersionDetail,
  VersionPreview,
  VersionRegisterIn,
  VersionSummary,
} from "@/lib/api/autoevaluacion-completa";
import {
  assessmentReportFileName,
  buildAssessmentReportHtml,
} from "@/lib/autoevaluacion/informe-html";
import { COMPLETA } from "@/lib/autoevaluacion/textos";
import { dateLabel } from "./PlanResultados";
import {
  CircuitBadges,
  FuncionesPanel,
  RevisionDecisionPanel,
  type CircuitApi,
} from "./RevisionDecision";

export type VersionsApi = CircuitApi & {
  listVersions: () => Promise<VersionSummary[]>;
  previewVersion: () => Promise<VersionPreview>;
  registerVersion: (body: VersionRegisterIn) => Promise<VersionDetail>;
  getVersion: (versionId: string) => Promise<VersionDetail>;
};

const when = (iso: string) => new Date(iso).toLocaleDateString("es-CL");

function newRequestId(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === "function") return c.randomUUID();
  const bytes = c.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function failureMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : COMPLETA.versionesError;
}

function resultsOf(detail: VersionDetail): CompleteResults {
  const { bundle } = detail;
  return {
    catalog_version: bundle.catalog_version,
    legal_caveat: bundle.results.legal_caveat,
    assessment_date: bundle.rules.assessment_date,
    effective_date: bundle.rules.effective_date,
    before_effective: bundle.rules.before_effective,
    summary: bundle.results.summary,
    gaps: bundle.results.gaps,
    opportunities: bundle.results.opportunities,
  };
}

export function VersionesRegistradas({
  api,
  readOnly,
  needsDeclaration = false,
  organizationName,
}: {
  api: VersionsApi;
  readOnly: boolean;
  needsDeclaration?: boolean;
  organizationName: string | null;
}) {
  const [versions, setVersions] = useState<VersionSummary[] | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<VersionPreview | null>(null);
  const [requestId, setRequestId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setVersions(await api.listVersions());
    } catch (e) {
      setError(failureMessage(e));
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openPanel() {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      setPreview(await api.previewVersion());
      setRequestId(newRequestId());
      setNote("");
      setOpened(true);
    } catch (e) {
      setError(failureMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!preview) return;
    setBusy(true);
    setError("");
    try {
      const created = await api.registerVersion({
        request_id: requestId,
        data_kind: "ficticios",
        expected_source_hash: preview.source_hash,
        expected_latest_version: preview.latest_version,
        note: note.trim() || null,
      });
      setOpened(false);
      setPreview(null);
      setMessage(`Versión ${created.version} registrada.`);
      await load();
    } catch (e) {
      if ((e as { status?: number } | null)?.status === 409) {
        setError(COMPLETA.versionesCambio);
        try {
          setPreview(await api.previewVersion());
          setRequestId(newRequestId());
        } catch {
          /* se informa el cambio; la persona puede cerrar y volver a abrir */
        }
      } else {
        setError(failureMessage(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function download(summary: VersionSummary) {
    setError("");
    try {
      const detail = await api.getVersion(summary.id);
      const [rev, dec] = await Promise.all([
        api.reviewState(summary.id),
        api.decisionState(summary.id),
      ]);
      const entry = (x: {
        outcome: string;
        created_at: string;
        created_by_name: string | null;
        reason: string;
        reference: string;
      }) => ({
        outcome: x.outcome,
        at: x.created_at,
        by: x.created_by_name,
        reason: x.reason,
        reference: x.reference,
      });
      const html = buildAssessmentReportHtml(
        resultsOf(detail),
        {
          organizationName,
          generatedAt: new Date(),
          registered: {
            version: detail.version,
            registeredAt: detail.created_at,
            registeredBy: detail.registered_by,
            note: detail.note,
            circuit: { reviews: rev.reviews.map(entry), decisions: dec.decisions.map(entry) },
          },
        },
        detail.bundle_hash
      );
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = assessmentReportFileName(resultsOf(detail), organizationName, detail.version);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(failureMessage(e));
    }
  }

  const s = preview?.bundle.results.summary;
  return (
    <section
      className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
      aria-labelledby="versiones-titulo"
      data-testid="versiones-registradas"
    >
      <h2 id="versiones-titulo" className="text-base font-semibold text-gray-900">
        {COMPLETA.versionesTitulo}
      </h2>
      <p className="text-xs text-gray-500">{COMPLETA.versionesAyuda}</p>
      {needsDeclaration && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {COMPLETA.versionesSinDeclaracion}
        </p>
      )}

      {!readOnly && !opened && (
        <div className="space-y-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void openPanel()}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {COMPLETA.versionesRegistrar}
          </button>
          <p className="text-xs text-gray-500">{COMPLETA.versionesGuardarAntes}</p>
        </div>
      )}

      {opened && preview && s && (
        <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
          {!preview.can_register ? (
            <p role="status" className="text-amber-800">
              {COMPLETA.versionesSinEvaluacion}
            </p>
          ) : (
            <>
              <p className="font-medium text-gray-900">
                Se registrará la versión {preview.latest_version + 1} con lo guardado hoy:
              </p>
              <ul className="list-disc pl-5 text-gray-700">
                <li>
                  {s.gaps_total} {s.gaps_total === 1 ? "brecha" : "brechas"}: Alto{" "}
                  {s.gaps_by_risk.alto} · Medio {s.gaps_by_risk.medio} · Bajo {s.gaps_by_risk.bajo}
                </li>
                <li>{s.opportunities_total} oportunidades de mejora</li>
                <li>
                  {s.pending_flags} supuestos pendientes y {s.unanswered_applicable_questions}{" "}
                  preguntas aplicables sin responder
                </li>
                <li>
                  Fecha de la evaluación: {dateLabel(preview.bundle.rules.assessment_date)} ·
                  Entrada en vigencia: {dateLabel(preview.bundle.rules.effective_date)}
                </li>
              </ul>
              <label className="block text-xs font-medium text-gray-600">
                {COMPLETA.versionesNota}
                <textarea
                  value={note}
                  maxLength={4000}
                  rows={2}
                  disabled={busy}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
                />
              </label>
            </>
          )}
          <div className="flex gap-2">
            {preview.can_register && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirm()}
                className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {COMPLETA.versionesConfirmar}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpened(false);
                setPreview(null);
                setError("");
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
            >
              {COMPLETA.versionesCancelar}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p role="status" className="text-sm text-green-700">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {versions === null ? (
        <p className="text-sm text-gray-500">Cargando…</p>
      ) : versions.length === 0 ? (
        <p className="text-sm text-gray-600">{COMPLETA.versionesVacio}</p>
      ) : (
        <ul className="space-y-2">
          {[...versions].reverse().map((v) => (
            <li
              key={v.id}
              className="space-y-1 rounded-lg border border-gray-200 p-3 text-sm"
              data-testid={`version-${v.version}`}
            >
              <p className="font-medium text-gray-900">
                Versión {v.version} · {when(v.created_at)}
                {v.registered_by ? ` · ${v.registered_by}` : ""}
              </p>
              <p className="text-gray-700">
                {v.gaps_total} {v.gaps_total === 1 ? "brecha" : "brechas"} (Alto{" "}
                {v.gaps_by_risk.alto} · Medio {v.gaps_by_risk.medio} · Bajo {v.gaps_by_risk.bajo}) ·{" "}
                {v.opportunities_total} oportunidades de mejora
              </p>
              {v.note && <p className="text-xs text-gray-600">Nota: {v.note}</p>}
              <CircuitBadges review={v.review} decision={v.decision} />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void download(v)}
                  className="rounded-lg border border-blue-700 px-3 py-1.5 text-sm font-medium text-blue-800"
                >
                  {COMPLETA.versionesVerInforme}
                </button>
                <button
                  type="button"
                  aria-expanded={expanded === v.id}
                  onClick={() => setExpanded(expanded === v.id ? null : v.id)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800"
                >
                  {COMPLETA.revisionToggle}
                </button>
              </div>
              {expanded === v.id && (
                <RevisionDecisionPanel
                  api={api}
                  versionId={v.id}
                  readOnly={readOnly}
                  onChanged={() => void load()}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {versions && versions.length > 0 && (
        <FuncionesPanel
          api={api}
          latestVersionId={versions[versions.length - 1].id}
          readOnly={readOnly}
        />
      )}
    </section>
  );
}
