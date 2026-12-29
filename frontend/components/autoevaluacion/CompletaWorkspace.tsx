"use client";

import { useCallback, useEffect, useState } from "react";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";
import type { AnswerValue } from "@/lib/api/autoevaluacion-esencial";
import type { MemberDirectoryOut } from "@/lib/api/client";
import type {
  CompleteCatalog,
  CompleteEvaluation,
  CompleteQuestion,
  ImportResult,
  ScopeIn,
  AnswerIn,
  ScopeStatus,
  OverrideIn,
  OverrideStatus,
  QuestionOverride,
  CompleteResults,
  PlanIn,
  LastChange,
  VersionSummary,
  VersionPreview,
  VersionRegisterIn,
  VersionDetail,
  Authority,
  AuthorityIn,
  FunctionKind,
  ReviewState,
  ReviewEntry,
  ReviewRegisterIn,
  DecisionState,
  DecisionEntry,
  DecisionRegisterIn,
} from "@/lib/api/autoevaluacion-completa";
import { MapaSecciones } from "./MapaSecciones";
import { PlanResultados } from "./PlanResultados";
import { UltimoCambio } from "./UltimoCambio";
import { VersionesRegistradas } from "./VersionesRegistradas";
import { avancePorcentaje } from "@/lib/autoevaluacion/avance";
import { AVISO_INDICE, COMPLETA } from "@/lib/autoevaluacion/textos";

export type CompletaApi = {
  getCatalog: () => Promise<CompleteCatalog>;
  getEvaluation: () => Promise<CompleteEvaluation>;
  putScope: (flagCode: string, body: ScopeIn) => Promise<CompleteEvaluation>;
  putAnswer: (questionId: string, body: AnswerIn) => Promise<CompleteEvaluation>;
  importEssential: () => Promise<ImportResult>;
  putOverride: (questionId: string, body: OverrideIn) => Promise<CompleteEvaluation>;
  getResults: () => Promise<CompleteResults>;
  putPlan: (questionId: string, body: PlanIn) => Promise<CompleteResults>;
  listVersions: () => Promise<VersionSummary[]>;
  previewVersion: () => Promise<VersionPreview>;
  registerVersion: (body: VersionRegisterIn) => Promise<VersionDetail>;
  getVersion: (versionId: string) => Promise<VersionDetail>;
  authorities: (kind: FunctionKind) => Promise<Authority[]>;
  grantAuthority: (kind: FunctionKind, body: AuthorityIn) => Promise<Authority>;
  reviewState: (versionId: string) => Promise<ReviewState>;
  registerReview: (versionId: string, body: ReviewRegisterIn) => Promise<ReviewEntry>;
  decisionState: (versionId: string) => Promise<DecisionState>;
  registerDecision: (versionId: string, body: DecisionRegisterIn) => Promise<DecisionEntry>;
  listMembers: () => Promise<MemberDirectoryOut[]>;
};

const ANSWERS: { value: AnswerValue; label: string }[] = [
  { value: "yes", label: "Sí" },
  { value: "partial", label: "Parcial" },
  { value: "no", label: "No" },
  { value: "na", label: "No aplica" },
];

const SCOPES: { value: ScopeStatus; label: string }[] = [
  { value: "aplicable", label: "Aplicable" },
  { value: "no_aplicable", label: "No aplicable" },
  { value: "pendiente", label: "Pendiente de determinar" },
];

const STAGES = [
  { id: "generales", label: COMPLETA.etapa1 },
  { id: "supuestos", label: COMPLETA.etapa2 },
  { id: "condicionadas", label: COMPLETA.etapa3 },
  { id: "complementarias", label: COMPLETA.etapa4 },
  { id: "resultados", label: COMPLETA.resultados },
  { id: "plan", label: COMPLETA.plan },
  { id: "versiones", label: COMPLETA.versionesTitulo },
] as const;

const OVERRIDES: { value: OverrideStatus; label: string }[] = [
  { value: "automatico", label: "Según las reglas de la autoevaluación" },
  { value: "aplicable", label: "Aplicable" },
  { value: "no_aplicable", label: "No aplicable" },
];

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100";

const RISK_LABEL = { alto: "Alto", medio: "Medio", bajo: "Bajo" } as const;

function failureMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo completar la acción. Inténtalo de nuevo.";
}

type ScopeDraft = { status: ScopeStatus; rationale: string; source: string };

function draftsFrom(evaluation: CompleteEvaluation): Record<string, ScopeDraft> {
  return Object.fromEntries(
    evaluation.scope.map((s) => [
      s.flag_code,
      { status: s.status, rationale: s.rationale ?? "", source: s.source ?? "" },
    ])
  );
}

function AplicabilidadPregunta({
  questionId,
  override,
  readOnly,
  busy,
  onSave,
}: {
  questionId: string;
  override: QuestionOverride | undefined;
  readOnly: boolean;
  busy: boolean;
  onSave: (body: OverrideIn) => void;
}) {
  const savedStatus: OverrideStatus = override?.status ?? "automatico";
  const [status, setStatus] = useState<OverrideStatus>(savedStatus);
  const [reason, setReason] = useState(override?.rationale ?? "");
  useEffect(() => {
    setStatus(savedStatus);
    setReason(override?.rationale ?? "");
  }, [savedStatus, override?.rationale]);
  const needsReason = status !== "automatico" || savedStatus !== "automatico";
  const changed =
    status !== savedStatus ||
    (status !== "automatico" && reason.trim() !== (override?.rationale ?? ""));
  return (
    <details
      className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700"
      data-testid={`aplicabilidad-${questionId}`}
    >
      <summary className="cursor-pointer font-medium text-blue-800">
        {COMPLETA.aplicabilidadTitulo}
      </summary>
      <div className="mt-2 space-y-2">
        <p className="text-xs text-gray-500">{COMPLETA.aplicabilidadAyuda}</p>
        <div
          className="flex flex-wrap gap-4"
          role="radiogroup"
          aria-label={COMPLETA.aplicabilidadTitulo}
        >
          {OVERRIDES.map((option) => (
            <label key={option.value} className="flex items-center gap-1 text-sm">
              <input
                type="radio"
                name={`apl-${questionId}`}
                value={option.value}
                checked={status === option.value}
                disabled={busy || readOnly}
                onChange={() => {
                  setStatus(option.value);
                  if (option.value === savedStatus) setReason(override?.rationale ?? "");
                  else setReason("");
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
        {needsReason && changed && (
          <label className="block text-xs font-medium text-gray-600">
            Motivo (obligatorio)
            <textarea
              value={reason}
              maxLength={1000}
              rows={2}
              disabled={busy || readOnly}
              onChange={(event) => setReason(event.target.value)}
              className={`${inputClass} font-normal`}
            />
          </label>
        )}
        {!readOnly && changed && (
          <button
            type="button"
            disabled={busy || (needsReason && !reason.trim())}
            onClick={() =>
              onSave({
                status,
                rationale: status === "automatico" ? reason.trim() || null : reason.trim(),
              })
            }
            className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {COMPLETA.aplicabilidadGuardar}
          </button>
        )}
      </div>
    </details>
  );
}

function QuestionCard({
  question,
  catalog,
  context,
  answer,
  note,
  lastChange,
  busy,
  saved,
  error,
  readOnly,
  pending,
  reason,
  override,
  onOverride,
  onAnswer,
  onReason,
  onConfirmChange,
  onNoteChange,
  onNoteBlur,
}: {
  question: CompleteQuestion;
  catalog: CompleteCatalog;
  context?: string;
  answer: AnswerValue | undefined;
  note: string;
  lastChange?: LastChange | null;
  busy: boolean;
  saved: boolean;
  error: string;
  readOnly: boolean;
  pending: AnswerValue | null;
  reason: string;
  override?: QuestionOverride;
  onOverride?: (body: OverrideIn) => void;
  onAnswer: (value: AnswerValue) => void;
  onReason: (value: string) => void;
  onConfirmChange: () => void;
  onNoteChange: (value: string) => void;
  onNoteBlur: () => void;
}) {
  const excluded = override?.status === "no_aplicable";
  const isLegal =
    question.nature === "obligacion_legal" || question.nature === "obligacion_condicionada";
  return (
    <fieldset
      className="space-y-2 rounded-lg border border-gray-200 bg-white p-3"
      data-testid={`pregunta-${question.id}`}
    >
      <legend className="px-1 text-sm font-medium text-gray-900">{question.text}</legend>
      <p className="text-xs text-gray-500">
        <span className="font-mono font-semibold text-gray-700">{question.id}</span> ·{" "}
        {question.article}
        {context ? ` · ${context}` : ""}
      </p>
      <p
        className="flex flex-wrap items-center gap-2 text-xs"
        data-testid={`riesgo-${question.id}`}
      >
        <span
          className={`rounded border px-2 py-0.5 font-medium ${
            question.base_risk === "alto"
              ? "border-red-300 bg-red-50 text-red-900"
              : question.base_risk === "medio"
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-green-300 bg-green-50 text-green-900"
          }`}
        >
          Riesgo base: {RISK_LABEL[question.base_risk]}
        </span>
        {question.criterion && (
          <span className="text-gray-600">
            {question.criterion} · {question.criterion_name}
          </span>
        )}
      </p>
      {question.help && (
        <details className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
          <summary className="cursor-pointer font-medium text-blue-800">¿Qué significa?</summary>
          <div className="mt-2 space-y-2">
            <p>{question.help.meaning}</p>
            <div>
              <p className="font-medium">Para responder «Sí», por ejemplo, tendrías:</p>
              <ul className="list-disc pl-5">
                {question.help.examples.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
            </div>
            <p>{question.help.partial}</p>
            {catalog.help_disclaimer && (
              <p className="text-xs text-gray-500">{catalog.help_disclaimer}</p>
            )}
          </div>
        </details>
      )}
      <details className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
        <summary className="cursor-pointer font-medium text-blue-800">
          Evidencia esperada y acción sugerida
        </summary>
        <div className="mt-2 space-y-2">
          <p>
            <span className="font-medium">Evidencia esperada: </span>
            {question.evidence}
          </p>
          <p>
            <span className="font-medium">Acción sugerida si falta: </span>
            {question.corrective_action}
          </p>
          {question.interpretive_note && (
            <p className="text-xs text-gray-500">{question.interpretive_note}</p>
          )}
        </div>
      </details>
      {excluded && (
        <p role="status" className="text-xs text-amber-800">
          {COMPLETA.aplicabilidadNoAplicable}
        </p>
      )}
      {isLegal && onOverride && (
        <AplicabilidadPregunta
          questionId={question.id}
          override={override}
          readOnly={readOnly}
          busy={busy}
          onSave={onOverride}
        />
      )}
      <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={question.text}>
        {ANSWERS.map((option) => (
          <label key={option.value} className="flex items-center gap-1 text-sm">
            <input
              type="radio"
              name={`resp-${question.id}`}
              value={option.value}
              checked={(pending ?? answer) === option.value}
              disabled={busy || readOnly || excluded}
              onChange={() => onAnswer(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {pending && (
        <div className="space-y-2">
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.motivoCambio}
            <textarea
              value={reason}
              maxLength={1000}
              rows={2}
              disabled={busy || readOnly}
              onChange={(event) => onReason(event.target.value)}
              className={`${inputClass} font-normal`}
            />
          </label>
          {!readOnly && (
            <button
              type="button"
              disabled={busy || !reason.trim()}
              onClick={onConfirmChange}
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
            >
              Guardar cambio
            </button>
          )}
          <p role="status" className="text-xs text-amber-800">
            {COMPLETA.sinGuardarRespuesta}
          </p>
        </div>
      )}
      <label className="block text-xs font-medium text-gray-600">
        Nota (opcional)
        <textarea
          value={note}
          maxLength={1000}
          rows={2}
          disabled={!answer || !!pending || busy || readOnly || excluded}
          onChange={(event) => onNoteChange(event.target.value)}
          onBlur={onNoteBlur}
          className={`${inputClass} font-normal`}
        />
      </label>
      <UltimoCambio change={lastChange} testId={`ultimo-cambio-${question.id}`} />
      {saved && !busy && !pending && <p className="text-xs text-green-700">Guardado</p>}
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function CompletaWorkspace({
  api,
  section,
  readOnly: viewerReadOnly,
  organizationName,
  onSection,
  onManageFunctions,
  showTabs = true,
}: {
  api: CompletaApi;
  section: string;
  readOnly: boolean;
  organizationName?: string | null;
  onSection: (section: string) => void;
  onManageFunctions?: () => void;
  /** Falso en el espacio conectado: las etapas ya están en la barra de navegación. */
  showTabs?: boolean;
}) {
  // Dentro del espacio conectado, guardar exige la declaración de datos ficticios de la sesión.
  const [declared, , declarationShared] = useFictionDeclaration();
  const needsDeclaration = !viewerReadOnly && declarationShared && !declared;
  const readOnly = viewerReadOnly || needsDeclaration;
  const [phase, setPhase] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState("");
  const [catalog, setCatalog] = useState<CompleteCatalog | null>(null);
  const [evaluation, setEvaluation] = useState<CompleteEvaluation | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, ScopeDraft>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [pendingAnswers, setPendingAnswers] = useState<
    Record<string, { value: AnswerValue; reason: string }>
  >({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");

  const load = useCallback(async () => {
    const [cat, evalu] = await Promise.all([api.getCatalog(), api.getEvaluation()]);
    setCatalog(cat);
    setEvaluation(evalu);
    setNotes(Object.fromEntries(evalu.answers.map((a) => [a.question_id, a.note ?? ""])));
    setDrafts(draftsFrom(evalu));
  }, [api]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await load();
        if (alive) setPhase("ready");
      } catch (e) {
        if (!alive) return;
        setLoadError(failureMessage(e));
        setPhase("error");
      }
    })();
    return () => {
      alive = false;
    };
  }, [load]);

  function mark(key: string, patch: { busy?: boolean; saved?: boolean; error?: string }) {
    if (patch.busy !== undefined) setBusy((s) => ({ ...s, [key]: patch.busy as boolean }));
    if (patch.saved !== undefined) setSaved((s) => ({ ...s, [key]: patch.saved as boolean }));
    if (patch.error !== undefined) setErrors((s) => ({ ...s, [key]: patch.error as string }));
  }

  async function saveAnswer(
    questionId: string,
    answer: AnswerValue,
    note: string,
    changeReason?: string
  ) {
    mark(questionId, { busy: true, saved: false, error: "" });
    try {
      setEvaluation(
        await api.putAnswer(questionId, {
          answer,
          note: note.trim() || null,
          ...(changeReason ? { change_reason: changeReason } : {}),
        })
      );
      mark(questionId, { saved: true });
    } catch (e) {
      mark(questionId, { error: failureMessage(e) });
    } finally {
      mark(questionId, { busy: false });
    }
  }

  async function saveOverride(questionId: string, body: OverrideIn) {
    mark(questionId, { busy: true, saved: false, error: "" });
    try {
      setEvaluation(await api.putOverride(questionId, body));
      mark(questionId, { saved: true });
    } catch (e) {
      mark(questionId, { error: failureMessage(e) });
    } finally {
      mark(questionId, { busy: false });
    }
  }

  async function saveScope(flagCode: string, body: ScopeIn) {
    mark(flagCode, { busy: true, saved: false, error: "" });
    try {
      const result = await api.putScope(flagCode, body);
      setEvaluation(result);
      setDrafts((d) => ({
        ...d,
        ...Object.fromEntries(
          Object.entries(draftsFrom(result)).filter(([code]) => code === flagCode)
        ),
      }));
      mark(flagCode, { saved: true });
    } catch (e) {
      mark(flagCode, { error: failureMessage(e) });
    } finally {
      mark(flagCode, { busy: false });
    }
  }

  async function importEssential() {
    setImporting(true);
    setImportMessage("");
    try {
      const result = await api.importEssential();
      setEvaluation(result.evaluation);
      setNotes(
        Object.fromEntries(result.evaluation.answers.map((a) => [a.question_id, a.note ?? ""]))
      );
      setImportMessage(`Se trajeron ${result.imported} respuestas de tu autoevaluación gratuita.`);
    } catch (e) {
      setImportMessage(failureMessage(e));
    } finally {
      setImporting(false);
    }
  }

  if (phase === "loading") return <p className="text-sm text-gray-500">Cargando…</p>;
  if (phase === "error")
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {loadError}
      </p>
    );
  if (!catalog || !evaluation) return <p className="text-sm text-gray-500">Cargando…</p>;

  const progress = evaluation.progress;
  const answers = new Map(evaluation.answers.map((a) => [a.question_id, a]));
  const stage = STAGES.some((st) => st.id === section) ? section : "generales";
  const stage2 = stage === "supuestos";
  const questionsByFlag = new Map<string, number>();
  for (const s of catalog.sections)
    for (const q of s.questions)
      questionsByFlag.set(q.applies_if, (questionsByFlag.get(q.applies_if) ?? 0) + 1);
  const defined = progress.scope_total_flags - progress.scope_pending_flags;
  const flagStatus = new Map(evaluation.scope.map((sc) => [sc.flag_code, sc.status]));
  const flagLabel = new Map(catalog.flags.map((f) => [f.code, f.label]));
  const isComplementary = (q: CompleteQuestion) =>
    q.nature === "buena_practica" || q.nature === "compromiso_voluntario";
  const overrides = new Map((evaluation.question_overrides ?? []).map((o) => [o.question_id, o]));
  const overrideOf = (q: CompleteQuestion) => {
    const o = overrides.get(q.id);
    return o && o.status !== "automatico" ? o : undefined;
  };
  const isApplicableConditional = (q: CompleteQuestion) =>
    q.nature === "obligacion_condicionada" &&
    (flagStatus.get(q.applies_if) === "aplicable" || overrideOf(q) !== undefined);

  const cat: CompleteCatalog = catalog;
  function renderQuestions(
    accept: (q: CompleteQuestion) => boolean,
    context?: (q: CompleteQuestion) => string | undefined
  ) {
    return cat.sections.map((sec) => {
      const questions = sec.questions.filter(accept);
      if (questions.length === 0) return null;
      return (
        <section key={sec.id} aria-labelledby={`sec-${sec.id}`} className="space-y-3">
          <div>
            <h2 id={`sec-${sec.id}`} className="text-lg font-semibold text-gray-900">
              {sec.id} · {sec.title}
            </h2>
            <p className="text-xs text-gray-500">Artículos: {sec.articles}</p>
          </div>
          {questions.map((question) => {
            const answer = answers.get(question.id);
            return (
              <QuestionCard
                key={question.id}
                question={question}
                catalog={cat}
                context={context?.(question)}
                answer={answer?.answer}
                note={notes[question.id] ?? ""}
                lastChange={answer?.last_change}
                busy={!!busy[question.id]}
                saved={!!saved[question.id]}
                error={errors[question.id] ?? ""}
                readOnly={readOnly}
                override={overrideOf(question)}
                onOverride={(body) => void saveOverride(question.id, body)}
                pending={pendingAnswers[question.id]?.value ?? null}
                reason={pendingAnswers[question.id]?.reason ?? ""}
                onAnswer={(value) => {
                  if (answer && value !== answer.answer) {
                    setPendingAnswers((p) => ({
                      ...p,
                      [question.id]: { value, reason: p[question.id]?.reason ?? "" },
                    }));
                    return;
                  }
                  setPendingAnswers((p) => {
                    const { [question.id]: _drop, ...rest } = p;
                    return rest;
                  });
                  if (!answer) void saveAnswer(question.id, value, notes[question.id] ?? "");
                }}
                onReason={(value) =>
                  setPendingAnswers((p) => ({
                    ...p,
                    [question.id]: { value: p[question.id].value, reason: value },
                  }))
                }
                onConfirmChange={() => {
                  const change = pendingAnswers[question.id];
                  if (!change) return;
                  void saveAnswer(
                    question.id,
                    change.value,
                    notes[question.id] ?? "",
                    change.reason.trim()
                  ).then(() =>
                    setPendingAnswers((p) => {
                      const { [question.id]: _drop, ...rest } = p;
                      return rest;
                    })
                  );
                }}
                onNoteChange={(value) => setNotes((n) => ({ ...n, [question.id]: value }))}
                onNoteBlur={() => {
                  const text = (notes[question.id] ?? "").trim();
                  if (answer && text !== (answer.note ?? "")) {
                    void saveAnswer(question.id, answer.answer, text);
                  }
                }}
              />
            );
          })}
        </section>
      );
    });
  }

  const tabs = (
    <nav aria-label="Etapas de la autoevaluación" className="flex flex-wrap gap-2">
      {STAGES.map((tab) => {
        const active = tab.id === stage;
        return (
          <button
            key={tab.id}
            type="button"
            aria-current={active ? "step" : undefined}
            onClick={() => onSection(tab.id)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              active
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-gray-300 bg-white text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="max-w-3xl space-y-6" data-testid="autoevaluacion-completa">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold text-gray-900">{COMPLETA.titulo}</h1>
        <p className="text-sm text-gray-600">
          {catalog.legal_caveat} Cada respuesta se guarda al instante.
        </p>
        <p className="text-sm text-gray-600" data-testid="aviso-riesgo-base">
          El riesgo base es una prioridad operativa para ordenar tu plan de acción. No indica que
          exista una infracción ni su gravedad, y puedes ajustarlo con una justificación en «Brechas
          y plan».
        </p>
        {viewerReadOnly && (
          <p role="status" className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
            {COMPLETA.lectura}
          </p>
        )}
        {needsDeclaration && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {COMPLETA.sinDeclaracion}
          </p>
        )}
        {showTabs && tabs}
      </header>

      {!readOnly && evaluation.free_answers_available > 0 && (
        <section
          aria-labelledby="completa-importar"
          className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-4"
        >
          <h2 id="completa-importar" className="text-base font-semibold text-blue-900">
            {COMPLETA.importarTitulo}
          </h2>
          <p className="text-sm text-blue-900">
            Tienes {evaluation.free_answers_available} respuestas guardadas.{" "}
            {COMPLETA.importarDetalle}
          </p>
          <button
            type="button"
            onClick={() => void importEssential()}
            disabled={importing}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {importing ? "Trayendo…" : COMPLETA.importarBoton}
          </button>
        </section>
      )}
      {importMessage && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {importMessage}
        </p>
      )}

      {stage === "generales" && (
        <>
          <div className="rounded-lg border border-gray-200 bg-white p-4" aria-live="polite">
            <p className="text-sm text-gray-700">
              <strong>
                {progress.general.answered} de {progress.general.total}
              </strong>{" "}
              obligaciones generales respondidas
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              Avance: {avancePorcentaje(progress.general.answered, progress.general.total)}
            </p>
            <p className="mt-1 text-xs text-gray-500">{AVISO_INDICE}</p>
          </div>

          <MapaSecciones
            etapa="generales"
            sections={cat.sections}
            flagLabel={flagLabel}
            isActive={isApplicableConditional}
            generalTotal={progress.general.total}
            open
          />

          {renderQuestions((q) => q.nature === "obligacion_legal")}

          <div>
            <button
              type="button"
              onClick={() => onSection("supuestos")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
            >
              Continuar a la Etapa 2: definición de supuestos
            </button>
          </div>
        </>
      )}

      {stage2 && (
        <>
          <div
            className="space-y-2 rounded-lg border border-gray-200 bg-white p-4"
            aria-live="polite"
          >
            <p className="text-sm text-gray-700">
              <strong>
                {defined} de {progress.scope_total_flags}
              </strong>{" "}
              supuestos definidos ({progress.scope_pending_flags} pendientes)
            </p>
            <p className="text-sm text-gray-700">
              Preguntas condicionadas: {progress.conditional.total} aplicables,{" "}
              {progress.conditional.pending_questions} pendientes de determinar y{" "}
              {progress.conditional.not_applicable_questions} no aplicables.
            </p>
            <p className="text-xs text-gray-500">{COMPLETA.supuestosAyuda}</p>
            <p className="text-xs text-gray-500">{COMPLETA.etapa3Aviso}</p>
          </div>
          <ul className="space-y-3">
            {catalog.flags.map((flag) => {
              const draft = drafts[flag.code] ?? { status: "pendiente", rationale: "", source: "" };
              const saved_ = evaluation.scope.find((s) => s.flag_code === flag.code);
              const savedStatus: ScopeStatus = saved_?.status ?? "pendiente";
              const decided = savedStatus !== "pendiente";
              const changing = decided && draft.status !== savedStatus;
              const showForm = draft.status === "no_aplicable" || changing;
              const unsaved = draft.status !== savedStatus && showForm;
              const count = questionsByFlag.get(flag.code) ?? 0;
              const isBusy = !!busy[flag.code];
              return (
                <li
                  key={flag.code}
                  className="space-y-2 rounded-lg border border-gray-200 bg-white p-3"
                  data-testid={`supuesto-${flag.code}`}
                >
                  <fieldset className="space-y-2">
                    <legend className="px-1 text-sm font-medium text-gray-900">{flag.label}</legend>
                    <p className="text-xs text-gray-500">
                      Afecta a {count} {count === 1 ? "pregunta" : "preguntas"}.
                    </p>
                    <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={flag.label}>
                      {SCOPES.map((option) => (
                        <label key={option.value} className="flex items-center gap-1 text-sm">
                          <input
                            type="radio"
                            name={`sup-${flag.code}`}
                            value={option.value}
                            checked={draft.status === option.value}
                            disabled={isBusy || readOnly}
                            onChange={() => {
                              const backToSaved = option.value === savedStatus;
                              setDrafts((d) => ({
                                ...d,
                                [flag.code]: {
                                  status: option.value,
                                  rationale: backToSaved ? (saved_?.rationale ?? "") : "",
                                  source: backToSaved ? (saved_?.source ?? "") : "",
                                },
                              }));
                              if (backToSaved) return;
                              if (option.value !== "no_aplicable" && !decided)
                                void saveScope(flag.code, {
                                  status: option.value,
                                  rationale: null,
                                  source: null,
                                });
                            }}
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {showForm && (
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-600">
                        {changing ? COMPLETA.motivoCambio : "Motivo (obligatorio)"}
                        <textarea
                          value={draft.rationale}
                          maxLength={1000}
                          rows={2}
                          disabled={isBusy || readOnly}
                          onChange={(event) =>
                            setDrafts((d) => ({
                              ...d,
                              [flag.code]: { ...draft, rationale: event.target.value },
                            }))
                          }
                          className={`${inputClass} font-normal`}
                        />
                      </label>
                      {!readOnly && (
                        <button
                          type="button"
                          disabled={
                            isBusy ||
                            !draft.rationale.trim() ||
                            (!unsaved && draft.rationale.trim() === (saved_?.rationale ?? ""))
                          }
                          onClick={() =>
                            void saveScope(flag.code, {
                              status: draft.status,
                              rationale: draft.rationale.trim(),
                              source: null,
                            })
                          }
                          className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                        >
                          Guardar decisión
                        </button>
                      )}
                      {unsaved && (
                        <p role="status" className="text-xs text-amber-800">
                          {changing ? COMPLETA.sinGuardarCambio : COMPLETA.sinGuardarNoAplicable}
                        </p>
                      )}
                    </div>
                  )}
                  {saved[flag.code] && !isBusy && !unsaved && (
                    <p className="text-xs text-green-700">Guardado</p>
                  )}
                  {errors[flag.code] && (
                    <p role="alert" className="text-xs text-red-700">
                      {errors[flag.code]}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div>
            <button
              type="button"
              onClick={() => onSection("condicionadas")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
            >
              Continuar a la Etapa 3: obligaciones condicionadas
            </button>
          </div>
        </>
      )}

      {stage === "condicionadas" && (
        <>
          <div
            className="space-y-2 rounded-lg border border-gray-200 bg-white p-4"
            aria-live="polite"
          >
            <p className="text-sm text-gray-700">
              <strong>
                {progress.conditional.answered} de {progress.conditional.total}
              </strong>{" "}
              preguntas condicionadas aplicables respondidas
            </p>
            <p className="text-lg font-semibold text-gray-900">
              Avance: {avancePorcentaje(progress.conditional.answered, progress.conditional.total)}
            </p>
            <p className="text-sm text-gray-700">
              {progress.conditional.pending_questions} pendientes de determinar (no se cuentan como
              cumplidas ni como no aplicables) y {progress.conditional.not_applicable_questions} no
              aplicables.
            </p>
            {progress.conditional.pending_questions > 0 && (
              <button
                type="button"
                onClick={() => onSection("supuestos")}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
              >
                Definir supuestos pendientes en la Etapa 2
              </button>
            )}
            <p className="text-xs text-gray-500">{AVISO_INDICE}</p>
          </div>
          <MapaSecciones
            etapa="condicionadas"
            sections={cat.sections}
            flagLabel={flagLabel}
            isActive={isApplicableConditional}
            generalTotal={progress.general.total}
            open={false}
          />
          {progress.conditional.total === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-600">
              {COMPLETA.sinCondicionadas}
            </p>
          ) : (
            renderQuestions(isApplicableConditional, (q) => flagLabel.get(q.applies_if))
          )}
          <div>
            <button
              type="button"
              onClick={() => onSection("complementarias")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
            >
              Continuar a la Etapa 4: complementarias
            </button>
          </div>
        </>
      )}

      {stage === "complementarias" && (
        <>
          <div
            className="space-y-2 rounded-lg border border-gray-200 bg-white p-4"
            aria-live="polite"
          >
            <p className="text-sm text-gray-700">
              <strong>
                {progress.complementary.answered} de {progress.complementary.total}
              </strong>{" "}
              preguntas complementarias respondidas
            </p>
            <p className="text-lg font-semibold text-gray-900">
              Avance:{" "}
              {avancePorcentaje(progress.complementary.answered, progress.complementary.total)}
            </p>
            <p className="text-xs text-gray-500">{COMPLETA.complementariasAyuda}</p>
          </div>
          <MapaSecciones
            etapa="complementarias"
            sections={cat.sections}
            flagLabel={flagLabel}
            isActive={isApplicableConditional}
            generalTotal={progress.general.total}
            open={false}
          />
          {renderQuestions(isComplementary)}
          <div>
            <button
              type="button"
              onClick={() => onSection("resultados")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
            >
              Ver resultados de avance
            </button>
          </div>
        </>
      )}

      {stage === "resultados" && (
        <>
          <ResultadosAvance progress={progress} onSection={onSection} />
          <div>
            <button
              type="button"
              onClick={() => onSection("plan")}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Ver brechas y plan
            </button>
          </div>
        </>
      )}

      {stage === "plan" && (
        <>
          <PlanResultados
            api={api}
            readOnly={readOnly}
            organizationName={organizationName ?? null}
            sectionTitles={Object.fromEntries(cat.sections.map((s) => [s.id, s.title]))}
            onSection={onSection}
          />
          <p className="text-sm text-gray-700">
            {COMPLETA.versionesEnlace}{" "}
            <button
              type="button"
              onClick={() => onSection("versiones")}
              className="font-medium text-blue-800 underline"
            >
              {COMPLETA.versionesTitulo}
            </button>
            .
          </p>
        </>
      )}

      {stage === "versiones" && (
        <VersionesRegistradas
          api={api}
          readOnly={readOnly}
          needsDeclaration={needsDeclaration}
          organizationName={organizationName ?? null}
          onManageFunctions={onManageFunctions}
        />
      )}
    </div>
  );
}

function ResultadosAvance({
  progress,
  onSection,
}: {
  progress: CompleteEvaluation["progress"];
  onSection: (section: string) => void;
}) {
  const rows = [
    {
      id: "generales",
      label: COMPLETA.etapa1,
      answered: progress.general.answered,
      total: progress.general.total,
      detail: `Sí ${progress.general.yes} · Parcial ${progress.general.partial} · No ${progress.general.no} · No aplica ${progress.general.na}`,
    },
    {
      id: "condicionadas",
      label: COMPLETA.etapa3,
      answered: progress.conditional.answered,
      total: progress.conditional.total,
      detail: `Sí ${progress.conditional.yes} · Parcial ${progress.conditional.partial} · No ${progress.conditional.no} · No aplica ${progress.conditional.na}`,
    },
    {
      id: "complementarias",
      label: COMPLETA.etapa4,
      answered: progress.complementary.answered,
      total: progress.complementary.total,
      detail: COMPLETA.complementariasResumen,
    },
  ];
  const answered = rows.reduce((sum, r) => sum + r.answered, 0);
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  return (
    <div className="space-y-4" data-testid="resultados-avance">
      <div className="rounded-lg border border-gray-200 bg-white p-4" aria-live="polite">
        <p className="text-sm text-gray-700">
          <strong>
            {answered} de {total}
          </strong>{" "}
          preguntas que hoy aplican, respondidas
        </p>
        <p className="mt-1 text-lg font-semibold text-gray-900">
          Avance total: {avancePorcentaje(answered, total)}
        </p>
        {progress.scope_pending_flags > 0 && (
          <p className="mt-1 text-sm text-amber-800">
            Quedan {progress.scope_pending_flags} supuestos pendientes de definir y{" "}
            {progress.conditional.pending_questions} preguntas condicionadas sin determinar: el
            avance puede cambiar cuando los definas.
          </p>
        )}
        <p className="mt-1 text-xs text-gray-500">{COMPLETA.resultadosAviso}</p>
        <p className="mt-1 text-xs text-gray-500">{AVISO_INDICE}</p>
      </div>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li
            key={row.id}
            className="space-y-1 rounded-lg border border-gray-200 bg-white p-3"
            data-testid={`resultado-${row.id}`}
          >
            <p className="text-sm font-medium text-gray-900">{row.label}</p>
            <p className="text-sm text-gray-700">
              {row.answered} de {row.total} respondidas ·{" "}
              {avancePorcentaje(row.answered, row.total)}
            </p>
            <p className="text-xs text-gray-500">{row.detail}</p>
            <button
              type="button"
              onClick={() => onSection(row.id)}
              className="rounded-lg border border-gray-300 px-3 py-1 text-sm text-gray-700"
            >
              Ir a esta etapa
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
