"use client";

import { useCallback, useEffect, useState } from "react";
import type { AnswerValue } from "@/lib/api/autoevaluacion-esencial";
import type {
  CompleteCatalog,
  CompleteEvaluation,
  CompleteQuestion,
  ImportResult,
  ScopeIn,
  ScopeStatus,
} from "@/lib/api/autoevaluacion-completa";
import { AVISO_INDICE, COMPLETA } from "@/lib/autoevaluacion/textos";

export type CompletaApi = {
  getCatalog: () => Promise<CompleteCatalog>;
  getEvaluation: () => Promise<CompleteEvaluation>;
  putScope: (flagCode: string, body: ScopeIn) => Promise<CompleteEvaluation>;
  putAnswer: (
    questionId: string,
    body: { answer: AnswerValue; note: string | null }
  ) => Promise<CompleteEvaluation>;
  importEssential: () => Promise<ImportResult>;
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

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100";

function percent(value: number) {
  return `${value.toFixed(1).replace(".", ",")} %`;
}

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

function QuestionCard({
  question,
  catalog,
  answer,
  note,
  busy,
  saved,
  error,
  readOnly,
  onAnswer,
  onNoteChange,
  onNoteBlur,
}: {
  question: CompleteQuestion;
  catalog: CompleteCatalog;
  answer: AnswerValue | undefined;
  note: string;
  busy: boolean;
  saved: boolean;
  error: string;
  readOnly: boolean;
  onAnswer: (value: AnswerValue) => void;
  onNoteChange: (value: string) => void;
  onNoteBlur: () => void;
}) {
  return (
    <fieldset
      className="space-y-2 rounded-lg border border-gray-200 bg-white p-3"
      data-testid={`pregunta-${question.id}`}
    >
      <legend className="px-1 text-sm font-medium text-gray-900">{question.text}</legend>
      <p className="text-xs text-gray-500">{question.article}</p>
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
      <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={question.text}>
        {ANSWERS.map((option) => (
          <label key={option.value} className="flex items-center gap-1 text-sm">
            <input
              type="radio"
              name={`resp-${question.id}`}
              value={option.value}
              checked={answer === option.value}
              disabled={busy || readOnly}
              onChange={() => onAnswer(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <label className="block text-xs font-medium text-gray-600">
        Nota (opcional)
        <textarea
          value={note}
          maxLength={1000}
          rows={2}
          disabled={!answer || busy || readOnly}
          onChange={(event) => onNoteChange(event.target.value)}
          onBlur={onNoteBlur}
          className={`${inputClass} font-normal`}
        />
      </label>
      {saved && !busy && <p className="text-xs text-green-700">Guardado</p>}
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
  readOnly,
  onSection,
}: {
  api: CompletaApi;
  section: string;
  readOnly: boolean;
  onSection: (section: string) => void;
}) {
  const [phase, setPhase] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState("");
  const [catalog, setCatalog] = useState<CompleteCatalog | null>(null);
  const [evaluation, setEvaluation] = useState<CompleteEvaluation | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, ScopeDraft>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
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

  async function saveAnswer(questionId: string, answer: AnswerValue, note: string) {
    mark(questionId, { busy: true, saved: false, error: "" });
    try {
      setEvaluation(await api.putAnswer(questionId, { answer, note: note.trim() || null }));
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
  const stage2 = section === "supuestos";
  const questionsByFlag = new Map<string, number>();
  for (const s of catalog.sections)
    for (const q of s.questions)
      questionsByFlag.set(q.applies_if, (questionsByFlag.get(q.applies_if) ?? 0) + 1);
  const defined = progress.scope_total_flags - progress.scope_pending_flags;

  const tabs = (
    <nav aria-label="Etapas de la autoevaluación" className="flex flex-wrap gap-2">
      {[
        { id: "generales", label: COMPLETA.etapa1 },
        { id: "supuestos", label: COMPLETA.etapa2 },
      ].map((tab) => {
        const active = tab.id === (stage2 ? "supuestos" : "generales");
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
        {readOnly && (
          <p role="status" className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
            {COMPLETA.lectura}
          </p>
        )}
        {tabs}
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

      {!stage2 && (
        <>
          <div className="rounded-lg border border-gray-200 bg-white p-4" aria-live="polite">
            <p className="text-sm text-gray-700">
              <strong>
                {progress.general.answered} de {progress.general.total}
              </strong>{" "}
              obligaciones generales respondidas
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {progress.general.value === null
                ? "Aún no hay índice: responde al menos una pregunta con Sí, Parcial o No."
                : `Índice orientativo: ${percent(progress.general.value)}${
                    progress.general.provisional ? " (provisional)" : ""
                  }`}
            </p>
            <p className="mt-1 text-xs text-gray-500">{AVISO_INDICE}</p>
          </div>

          {catalog.sections.map((sec) => {
            const questions = sec.questions.filter((q) => q.nature === "obligacion_legal");
            if (questions.length === 0) return null;
            return (
              <section key={sec.id} aria-labelledby={`sec-${sec.id}`} className="space-y-3">
                <div>
                  <h2 id={`sec-${sec.id}`} className="text-lg font-semibold text-gray-900">
                    {sec.title}
                  </h2>
                  <p className="text-xs text-gray-500">Artículos: {sec.articles}</p>
                </div>
                {questions.map((question) => {
                  const answer = answers.get(question.id);
                  return (
                    <QuestionCard
                      key={question.id}
                      question={question}
                      catalog={catalog}
                      answer={answer?.answer}
                      note={notes[question.id] ?? ""}
                      busy={!!busy[question.id]}
                      saved={!!saved[question.id]}
                      error={errors[question.id] ?? ""}
                      readOnly={readOnly}
                      onAnswer={(value) =>
                        void saveAnswer(question.id, value, notes[question.id] ?? "")
                      }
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
          })}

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
            <p className="text-xs text-gray-500">{COMPLETA.etapa3Pronto}</p>
          </div>
          <ul className="space-y-3">
            {catalog.flags.map((flag) => {
              const draft = drafts[flag.code] ?? { status: "pendiente", rationale: "", source: "" };
              const saved_ = evaluation.scope.find((s) => s.flag_code === flag.code);
              const unsaved = draft.status === "no_aplicable" && saved_?.status !== "no_aplicable";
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
                              setDrafts((d) => ({
                                ...d,
                                [flag.code]: { ...draft, status: option.value },
                              }));
                              if (option.value !== "no_aplicable")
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
                  {draft.status === "no_aplicable" && (
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-600">
                        Motivo (obligatorio)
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
                      <label className="block text-xs font-medium text-gray-600">
                        Respaldo (obligatorio): documento, registro o responsable que lo sustenta
                        <input
                          type="text"
                          value={draft.source}
                          maxLength={500}
                          disabled={isBusy || readOnly}
                          onChange={(event) =>
                            setDrafts((d) => ({
                              ...d,
                              [flag.code]: { ...draft, source: event.target.value },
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
                            !draft.source.trim() ||
                            (!unsaved &&
                              draft.rationale.trim() === (saved_?.rationale ?? "") &&
                              draft.source.trim() === (saved_?.source ?? ""))
                          }
                          onClick={() =>
                            void saveScope(flag.code, {
                              status: "no_aplicable",
                              rationale: draft.rationale.trim(),
                              source: draft.source.trim(),
                            })
                          }
                          className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                        >
                          Guardar decisión
                        </button>
                      )}
                      {unsaved && (
                        <p role="status" className="text-xs text-amber-800">
                          Sin guardar: «No aplicable» exige motivo y respaldo.
                        </p>
                      )}
                    </div>
                  )}
                  {saved[flag.code] && !isBusy && (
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
        </>
      )}
    </div>
  );
}
