"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { avancePorcentaje } from "@/lib/autoevaluacion/avance";
import type {
  AnswerValue,
  CommercialDataIn,
  CommercialDataOut,
  CommercialDataResponse,
  CompanySize,
  EssentialCatalog,
  EssentialEvaluation,
} from "@/lib/api/autoevaluacion-esencial";
import {
  AVISO_INDICE,
  INVITACION_SUSCRIPCION,
  ROTULO_COMERCIAL,
  ROTULO_LECTURA,
  TEXTO_LEGAL_PENDIENTE,
} from "@/lib/autoevaluacion/textos";

export type EsencialApi = {
  getCommercial: () => Promise<CommercialDataResponse>;
  putCommercial: (body: CommercialDataIn) => Promise<CommercialDataResponse>;
  getCatalog: () => Promise<EssentialCatalog>;
  getEvaluation: () => Promise<EssentialEvaluation>;
  putAnswer: (
    questionId: string,
    body: { answer: AnswerValue; note: string | null }
  ) => Promise<EssentialEvaluation>;
};

const SIZES: { value: CompanySize; label: string }[] = [
  { value: "micro", label: "Micro" },
  { value: "pequeña", label: "Pequeña" },
  { value: "mediana", label: "Mediana" },
  { value: "grande", label: "Grande" },
];

const ANSWERS: { value: AnswerValue; label: string }[] = [
  { value: "yes", label: "Sí" },
  { value: "partial", label: "Parcial" },
  { value: "no", label: "No" },
  { value: "na", label: "No aplica" },
];

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

function failureMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo completar la acción. Inténtalo de nuevo.";
}

// Errores de validación del servidor (422): `[{ loc: ["body", "rut"], msg: "Value error, …" }]`.
function serverFieldErrors(detail: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!Array.isArray(detail)) return out;
  for (const item of detail as { loc?: unknown[]; msg?: unknown }[]) {
    const field = Array.isArray(item?.loc) ? String(item.loc[item.loc.length - 1]) : "";
    const message = typeof item?.msg === "string" ? item.msg.replace(/^Value error, /, "") : "";
    if (field && message) out[field] = message;
  }
  return out;
}

type FormState = {
  phone: string;
  company_name: string;
  rut: string;
  industry: string;
  size: CompanySize | "";
  readNotice: boolean;
  commercial: boolean;
};

function CompanyForm({
  initial,
  changedNotice,
  editing,
  onSubmit,
  onCancel,
}: {
  initial: CommercialDataOut | null;
  changedNotice: boolean;
  editing: boolean;
  onSubmit: (body: CommercialDataIn) => Promise<Record<string, string> | null>;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<FormState>({
    phone: initial?.phone ?? "",
    company_name: initial?.company_name ?? "",
    rut: initial?.rut ?? "",
    industry: initial?.industry ?? "",
    size: initial?.size ?? "",
    readNotice: false,
    commercial: initial?.commercial_opt_in ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    const phone = form.phone.replace(/[\s\-()]/g, "");
    const digits = phone.startsWith("+") ? phone.slice(1) : phone;
    if (!/^\d{8,15}$/.test(digits))
      found.phone = "Escribe un celular de 8 a 15 dígitos, con + opcional.";
    if (!form.company_name.trim()) found.company_name = "Escribe el nombre de la empresa.";
    if (!form.rut.trim()) found.rut = "Escribe el RUT de la empresa.";
    if (!form.industry.trim()) found.industry = "Escribe el rubro de la empresa.";
    if (!form.size) found.size = "Selecciona el tamaño de la empresa.";
    if (!form.readNotice) found.readNotice = "Para continuar, marca que leíste el texto.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    const failed = await onSubmit({
      phone: form.phone,
      company_name: form.company_name,
      rut: form.rut,
      industry: form.industry,
      size: form.size as CompanySize,
      accepts_notice: true,
      commercial_opt_in: form.commercial,
    });
    setSaving(false);
    if (failed) setErrors(failed);
  }

  const field = (
    id: keyof FormState & string,
    label: string,
    options: { type?: string; hint?: string; maxLength?: number; autoComplete?: string } = {}
  ) => (
    <div>
      <label htmlFor={`esencial-${id}`} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={`esencial-${id}`}
        type={options.type ?? "text"}
        value={form[id] as string}
        onChange={(event) => set(id, event.target.value as never)}
        maxLength={options.maxLength ?? 200}
        autoComplete={options.autoComplete}
        aria-invalid={errors[id] ? true : undefined}
        className={inputClass}
      />
      {options.hint && <p className="mt-1 text-xs text-gray-500">{options.hint}</p>}
      {errors[id] && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className="max-w-xl space-y-4"
      aria-labelledby="esencial-paso1"
    >
      <div>
        <h1 id="esencial-paso1" className="text-2xl font-bold text-gray-900">
          {editing
            ? "Datos de tu empresa"
            : "Autoevaluación esencial · Paso 1: datos de tu empresa"}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Con estos datos preparamos tu autoevaluación gratuita de las 38 obligaciones generales de
          la Ley N.º 21.719.
        </p>
      </div>
      {changedNotice && (
        <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
          El texto de las condiciones cambió. Léelo y acéptalo de nuevo para continuar.
        </p>
      )}
      {field("phone", "Celular", { type: "tel", autoComplete: "tel", maxLength: 30 })}
      {field("company_name", "Nombre de la empresa")}
      {field("rut", "RUT de la empresa", { hint: "Por ejemplo, 76.123.456-7.", maxLength: 20 })}
      {field("industry", "Rubro", { maxLength: 120 })}
      <div>
        <label htmlFor="esencial-size" className="block text-sm font-medium text-gray-700">
          Tamaño de la empresa
        </label>
        <select
          id="esencial-size"
          value={form.size}
          onChange={(event) => set("size", event.target.value as CompanySize | "")}
          aria-invalid={errors.size ? true : undefined}
          className={inputClass}
        >
          <option value="">Selecciona…</option>
          {SIZES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {errors.size && (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {errors.size}
          </p>
        )}
      </div>

      <section
        aria-label={TEXTO_LEGAL_PENDIENTE.titulo}
        className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm"
      >
        <h2 className="font-semibold text-gray-900">{TEXTO_LEGAL_PENDIENTE.titulo}</h2>
        <p className="font-medium text-amber-800">{TEXTO_LEGAL_PENDIENTE.estado}</p>
        <p className="text-gray-700">{TEXTO_LEGAL_PENDIENTE.cuerpo}</p>
      </section>
      <div>
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input
            type="checkbox"
            checked={form.readNotice}
            onChange={(event) => set("readNotice", event.target.checked)}
            className="mt-1"
          />
          {ROTULO_LECTURA}
        </label>
        {errors.readNotice && (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {errors.readNotice}
          </p>
        )}
      </div>
      <div>
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input
            type="checkbox"
            checked={form.commercial}
            onChange={(event) => set("commercial", event.target.checked)}
            className="mt-1"
          />
          {ROTULO_COMERCIAL}
        </label>
        <p className="ml-6 text-xs text-gray-500">
          Es opcional: puedes usar la autoevaluación sin marcarla.
        </p>
      </div>
      {errors._general && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors._general}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {saving ? "Guardando…" : editing ? "Guardar cambios" : "Guardar y comenzar"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

export function EsencialWorkspace({ api }: { api: EsencialApi }) {
  const [phase, setPhase] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [commercial, setCommercial] = useState<CommercialDataResponse | null>(null);
  const [catalog, setCatalog] = useState<EssentialCatalog | null>(null);
  const [evaluation, setEvaluation] = useState<EssentialEvaluation | null>(null);
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [questionErrors, setQuestionErrors] = useState<Record<string, string>>({});

  const loadQuestions = useCallback(async () => {
    const [cat, evalu] = await Promise.all([api.getCatalog(), api.getEvaluation()]);
    setCatalog(cat);
    setEvaluation(evalu);
    setNotes(Object.fromEntries(evalu.answers.map((a) => [a.question_id, a.note ?? ""])));
  }, [api]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await api.getCommercial();
        if (!alive) return;
        setCommercial(response);
        if (response.data && response.data.notice_version === response.current_notice_version) {
          await loadQuestions();
        }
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
  }, [api, loadQuestions]);

  async function saveCommercial(body: CommercialDataIn): Promise<Record<string, string> | null> {
    try {
      const response = await api.putCommercial(body);
      setCommercial(response);
      await loadQuestions();
      setEditing(false);
      return null;
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        const fields = serverFieldErrors(e.detail);
        if (Object.keys(fields).length > 0) return fields;
      }
      return { _general: failureMessage(e) };
    }
  }

  async function saveAnswer(questionId: string, answer: AnswerValue, note: string) {
    setSaving((s) => ({ ...s, [questionId]: true }));
    setSaved((s) => ({ ...s, [questionId]: false }));
    setQuestionErrors((s) => ({ ...s, [questionId]: "" }));
    try {
      const result = await api.putAnswer(questionId, { answer, note: note.trim() || null });
      setEvaluation(result);
      setSaved((s) => ({ ...s, [questionId]: true }));
    } catch (e) {
      setQuestionErrors((s) => ({ ...s, [questionId]: failureMessage(e) }));
    } finally {
      setSaving((s) => ({ ...s, [questionId]: false }));
    }
  }

  if (phase === "loading") return <p className="text-sm text-gray-500">Cargando…</p>;
  if (phase === "error")
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {loadError}
      </p>
    );

  const current = commercial as CommercialDataResponse;
  const noticeChanged =
    !!current.data && current.data.notice_version !== current.current_notice_version;
  if (!current.data || noticeChanged || editing) {
    return (
      <CompanyForm
        initial={current.data}
        changedNotice={noticeChanged}
        editing={!!current.data && !noticeChanged}
        onSubmit={saveCommercial}
        onCancel={editing ? () => setEditing(false) : undefined}
      />
    );
  }
  if (!catalog || !evaluation) return <p className="text-sm text-gray-500">Cargando…</p>;

  const index = evaluation.index;
  const answers = new Map(evaluation.answers.map((a) => [a.question_id, a]));
  const complete = index.total > 0 && index.answered === index.total;

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold text-gray-900">Autoevaluación esencial</h1>
        <p className="text-sm text-gray-600">
          {catalog.legal_caveat} Responde cada obligación; se guarda al instante.
        </p>
        <div className="rounded-lg border border-gray-200 bg-white p-4" aria-live="polite">
          <p className="text-sm text-gray-700">
            <strong>
              {index.answered} de {index.total}
            </strong>{" "}
            respondidas
          </p>
          <p className="mt-1 text-lg font-semibold text-gray-900">
            Avance: {avancePorcentaje(index.answered, index.total)}
          </p>
          <p className="mt-1 text-xs text-gray-500">{AVISO_INDICE}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
        >
          Editar datos de la empresa
        </button>
      </header>

      <details
        className="rounded-lg border border-gray-200 bg-white p-4"
        open
        data-testid="mapa-secciones-esencial"
      >
        <summary className="cursor-pointer text-sm font-medium text-blue-800">
          Mapa de secciones ({catalog.sections.length})
        </summary>
        <div className="mt-3 space-y-3">
          <p className="text-sm text-gray-700">
            Esta autoevaluación gratuita reúne las {index.total} obligaciones generales, las que
            aplican a todas las organizaciones. Los números identifican cada pregunta dentro del
            catálogo completo y no son correlativos: por eso pueden faltar números. En la versión
            con suscripción se activan además preguntas que no son de ámbito general y que dependen
            del escenario de tratamiento de datos de cada organización.
          </p>
          <ul className="space-y-1 text-sm text-gray-800">
            {catalog.sections.map((section) => (
              <li key={section.id} data-testid={`mapa-esencial-${section.id}`}>
                <span className="font-semibold">
                  {section.id} · {section.title}:
                </span>{" "}
                {section.questions.length === 1
                  ? "1 pregunta general"
                  : `${section.questions.length} preguntas generales`}
                .
              </li>
            ))}
          </ul>
        </div>
      </details>

      {catalog.sections.map((section) => (
        <section key={section.id} aria-labelledby={`sec-${section.id}`} className="space-y-3">
          <div>
            <h2 id={`sec-${section.id}`} className="text-lg font-semibold text-gray-900">
              {section.id} · {section.title}
            </h2>
            <p className="text-xs text-gray-500">Artículos: {section.articles}</p>
          </div>
          {section.questions.map((question) => {
            const answer = answers.get(question.id);
            const busy = !!saving[question.id];
            return (
              <fieldset
                key={question.id}
                className="space-y-2 rounded-lg border border-gray-200 bg-white p-3"
                data-testid={`pregunta-${question.id}`}
              >
                <legend className="px-1 text-sm font-medium text-gray-900">
                  <span className="font-mono font-semibold text-gray-700">{question.id}</span> ·{" "}
                  {question.text}
                </legend>
                <p className="text-xs text-gray-500">{question.article}</p>
                {question.help && (
                  <details className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    <summary className="cursor-pointer font-medium text-blue-800">
                      ¿Qué significa?
                    </summary>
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
                <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={question.text}>
                  {ANSWERS.map((option) => (
                    <label key={option.value} className="flex items-center gap-1 text-sm">
                      <input
                        type="radio"
                        name={`resp-${question.id}`}
                        value={option.value}
                        checked={answer?.answer === option.value}
                        disabled={busy}
                        onChange={() =>
                          void saveAnswer(question.id, option.value, notes[question.id] ?? "")
                        }
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <label className="block text-xs font-medium text-gray-600">
                  Nota (opcional)
                  <textarea
                    value={notes[question.id] ?? ""}
                    maxLength={1000}
                    rows={2}
                    disabled={!answer || busy}
                    onChange={(event) =>
                      setNotes((n) => ({ ...n, [question.id]: event.target.value }))
                    }
                    onBlur={() => {
                      const text = (notes[question.id] ?? "").trim();
                      if (answer && text !== (answer.note ?? "")) {
                        void saveAnswer(question.id, answer.answer, text);
                      }
                    }}
                    className={`${inputClass} font-normal`}
                  />
                </label>
                {saved[question.id] && !busy && <p className="text-xs text-green-700">Guardado</p>}
                {questionErrors[question.id] && (
                  <p role="alert" className="text-xs text-red-700">
                    {questionErrors[question.id]}
                  </p>
                )}
              </fieldset>
            );
          })}
        </section>
      ))}

      {complete && (
        <section
          aria-labelledby="esencial-resultado"
          className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-4"
        >
          <h2 id="esencial-resultado" className="text-lg font-semibold text-blue-900">
            Completaste las {index.total} obligaciones
          </h2>
          <p className="text-sm text-blue-900">
            Tu avance es {avancePorcentaje(index.answered, index.total)}.
          </p>
          <p className="text-xs text-blue-800">{AVISO_INDICE}</p>
          <p className="text-sm text-blue-900">{INVITACION_SUSCRIPCION}</p>
        </section>
      )}
    </div>
  );
}
