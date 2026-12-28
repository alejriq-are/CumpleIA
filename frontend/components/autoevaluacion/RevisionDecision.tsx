"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Authority,
  AuthorityIn,
  CircuitBrief,
  DecisionEntry,
  DecisionOutcome,
  DecisionRegisterIn,
  DecisionState,
  FunctionKind,
  ReviewEntry,
  ReviewOutcome,
  ReviewRegisterIn,
  ReviewState,
} from "@/lib/api/autoevaluacion-completa";
import type { MemberDirectoryOut } from "@/lib/api/client";
import { COMPLETA } from "@/lib/autoevaluacion/textos";

export type CircuitApi = {
  authorities: (kind: FunctionKind) => Promise<Authority[]>;
  grantAuthority: (kind: FunctionKind, body: AuthorityIn) => Promise<Authority>;
  reviewState: (versionId: string) => Promise<ReviewState>;
  registerReview: (versionId: string, body: ReviewRegisterIn) => Promise<ReviewEntry>;
  decisionState: (versionId: string) => Promise<DecisionState>;
  registerDecision: (versionId: string, body: DecisionRegisterIn) => Promise<DecisionEntry>;
  listMembers: () => Promise<MemberDirectoryOut[]>;
};

export const OUTCOME_LABEL: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  desfavorable: "Desfavorable",
  acepta: "Acepta",
  rechaza: "Rechaza",
};

// Acción principal: azul lleno si se puede ejecutar; gris si no (el motivo se lee al lado).
const ACTION =
  "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 disabled:shadow-none";
const when = (iso: string) => new Date(iso).toLocaleDateString("es-CL");
const message = (e: unknown) =>
  e instanceof Error && e.message ? e.message : COMPLETA.versionesError;
const isConflict = (e: unknown) => (e as { status?: number } | null)?.status === 409;

function newRequestId(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === "function") return c.randomUUID();
  const bytes = c.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function CircuitBadges({
  review,
  decision,
}: {
  review?: CircuitBrief;
  decision?: CircuitBrief;
}) {
  const line = (label: string, empty: string, brief?: CircuitBrief) => (
    <span>
      {label}: <strong>{brief ? (OUTCOME_LABEL[brief.outcome] ?? brief.outcome) : empty}</strong>
      {brief ? ` (${when(brief.at)}${brief.by ? ` · ${brief.by}` : ""})` : ""}
    </span>
  );
  return (
    <p className="flex flex-wrap gap-x-4 text-xs text-gray-700" data-testid="estado-circuito">
      {line(COMPLETA.revisionEstado, COMPLETA.revisionSin, review)}
      {line(COMPLETA.decisionEstado, COMPLETA.decisionSin, decision)}
    </p>
  );
}

function History({ title, entries }: { title: string; entries: (ReviewEntry | DecisionEntry)[] }) {
  if (entries.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-gray-700">{title}</p>
      <ul className="space-y-1">
        {[...entries].reverse().map((e) => (
          <li key={e.id} className="rounded border border-gray-200 p-2 text-xs text-gray-700">
            <strong>{OUTCOME_LABEL[e.outcome] ?? e.outcome}</strong> · {when(e.created_at)}
            {e.created_by_name ? ` · ${e.created_by_name}` : ""}
            <br />
            Motivo: {e.reason} · Referencia: {e.reference}
          </li>
        ))}
      </ul>
    </div>
  );
}

type FormKind = "review" | "decision" | null;

export function RevisionDecisionPanel({
  api,
  versionId,
  readOnly,
  onChanged,
}: {
  api: CircuitApi;
  versionId: string;
  readOnly: boolean;
  onChanged: () => void;
}) {
  const [review, setReview] = useState<ReviewState | null>(null);
  const [decision, setDecision] = useState<DecisionState | null>(null);
  const [form, setForm] = useState<FormKind>(null);
  const [requestId, setRequestId] = useState("");
  const [outcome, setOutcome] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const load = useCallback(async () => {
    try {
      const [r, d] = await Promise.all([api.reviewState(versionId), api.decisionState(versionId)]);
      setReview(r);
      setDecision(d);
    } catch (e) {
      setError(message(e));
    }
  }, [api, versionId]);

  useEffect(() => {
    void load();
  }, [load]);

  function open(kind: Exclude<FormKind, null>) {
    setForm(kind);
    setRequestId(newRequestId());
    setOutcome(kind === "review" ? "favorable" : "acepta");
    setReason("");
    setReference("");
    setError("");
    setDone("");
  }

  const favorableBlocked =
    form === "review" && outcome === "favorable" && review?.favorable_blocked_reason;
  const acceptBlocked =
    form === "decision" && outcome === "acepta" && decision && !decision.can_accept
      ? decision.acceptance_blocked_reason
      : null;
  const blocked = favorableBlocked || acceptBlocked;

  async function confirm() {
    if (!form || !review || !decision) return;
    setBusy(true);
    setError("");
    try {
      if (form === "review") {
        await api.registerReview(versionId, {
          request_id: requestId,
          data_kind: "ficticios",
          authority_id: review.authority_id as string,
          expected_previous_id: review.reviews.length
            ? review.reviews[review.reviews.length - 1].id
            : null,
          outcome: outcome as ReviewOutcome,
          reason: reason.trim(),
          reference: reference.trim(),
        });
        setDone("Revisión registrada.");
      } else {
        await api.registerDecision(versionId, {
          request_id: requestId,
          data_kind: "ficticios",
          expected_authority_id: decision.authority_id as string,
          expected_review_id: decision.latest_review_id,
          expected_decision_id: decision.decisions.length
            ? decision.decisions[decision.decisions.length - 1].id
            : null,
          outcome: outcome as DecisionOutcome,
          reason: reason.trim(),
          reference: reference.trim(),
        });
        setDone("Decisión registrada.");
      }
      setForm(null);
      await load();
      onChanged();
    } catch (e) {
      if (isConflict(e)) {
        setError(COMPLETA.revisionCambio);
        setRequestId(newRequestId());
        await load();
      } else {
        setError(message(e));
      }
    } finally {
      setBusy(false);
    }
  }

  if (!review || !decision) {
    return error ? (
      <p role="alert" className="text-sm text-red-700">
        {error}
      </p>
    ) : (
      <p className="text-sm text-gray-500">Cargando…</p>
    );
  }
  const canWrite = !readOnly;
  return (
    <div className="space-y-3 rounded-lg bg-gray-50 p-3" data-testid="revision-decision">
      {review.reviews.length === 0 && decision.decisions.length === 0 && (
        <p className="text-xs text-gray-600">Todavía no hay revisiones ni decisiones.</p>
      )}
      <History title="Revisiones" entries={review.reviews} />
      <History title="Decisiones" entries={decision.decisions} />
      {canWrite && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!review.can_review || busy}
              onClick={() => open("review")}
              className={ACTION}
            >
              {COMPLETA.revisionRegistrar}
            </button>
            <button
              type="button"
              disabled={!decision.can_decide || busy}
              onClick={() => open("decision")}
              className={ACTION}
            >
              {COMPLETA.decisionRegistrar}
            </button>
          </div>
          {review.blocked_reason && (
            <p className="text-xs text-gray-600">Revisar: {review.blocked_reason}.</p>
          )}
          {decision.blocked_reason && (
            <p className="text-xs text-gray-600">Decidir: {decision.blocked_reason}.</p>
          )}
        </div>
      )}
      {form && (
        <div className="space-y-2 rounded-lg border border-blue-200 bg-white p-3 text-sm">
          <label className="block text-xs font-medium text-gray-600">
            {form === "review" ? COMPLETA.revisionResultado : COMPLETA.decisionResultado}
            <select
              value={outcome}
              disabled={busy}
              onChange={(event) => setOutcome(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            >
              {(form === "review"
                ? ["favorable", "requiere_cambios", "desfavorable"]
                : ["acepta", "requiere_cambios", "rechaza"]
              ).map((value) => (
                <option key={value} value={value}>
                  {OUTCOME_LABEL[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.revisionMotivo}
            <textarea
              value={reason}
              rows={2}
              maxLength={4000}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.revisionReferencia}
            <input
              value={reference}
              maxLength={1000}
              disabled={busy}
              onChange={(event) => setReference(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          {form === "decision" && <p className="text-xs text-gray-600">{COMPLETA.decisionAviso}</p>}
          {blocked && (
            <p role="status" className="text-xs text-amber-800">
              {blocked}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !!blocked || !reason.trim() || !reference.trim()}
              onClick={() => void confirm()}
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {form === "review" ? COMPLETA.revisionConfirmar : COMPLETA.decisionConfirmar}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setForm(null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
            >
              {COMPLETA.versionesCancelar}
            </button>
          </div>
        </div>
      )}
      {done && (
        <p role="status" className="text-sm text-green-700">
          {done}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

type Holder = { subject: string; name: string | null; last: Authority };

function holders(events: Authority[]): Holder[] {
  const map = new Map<string, Holder>();
  for (const e of events) {
    const current = map.get(e.subject_id);
    if (!current || e.sequence > current.last.sequence) {
      map.set(e.subject_id, { subject: e.subject_id, name: e.subject_id_name, last: e });
    }
  }
  return [...map.values()];
}

function holderState(h: Holder): string {
  if (h.last.action === "revoke") return "Revocada";
  if (h.last.expires_at && new Date(h.last.expires_at) <= new Date()) return "Vencida";
  return h.last.expires_at ? `Vigente hasta ${when(h.last.expires_at)}` : "Vigente";
}

function FunctionBlock({
  api,
  kind,
  members,
  canManage,
  readOnly,
  compact = false,
  onChanged,
}: {
  api: CircuitApi;
  kind: FunctionKind;
  members: MemberDirectoryOut[];
  canManage: boolean;
  readOnly: boolean;
  /** Oculta la lista de quienes tienen la función (la muestra la matriz de la pantalla). */
  compact?: boolean;
  onChanged?: () => void;
}) {
  const [events, setEvents] = useState<Authority[] | null>(null);
  const [subject, setSubject] = useState("");
  const [action, setAction] = useState<"grant" | "revoke">("grant");
  const [expires, setExpires] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [compat, setCompat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const title = kind === "revision" ? "Función de revisión" : "Función de decisión";

  const load = useCallback(async () => {
    try {
      setEvents(await api.authorities(kind));
    } catch (e) {
      setError(message(e));
    }
  }, [api, kind]);
  useEffect(() => {
    void load();
  }, [load]);

  const current = events ? holders(events) : [];
  const eligible = members.filter((m) => m.role !== "viewer");
  const sequence = events
    ? Math.max(0, ...events.filter((e) => e.subject_id === subject).map((e) => e.sequence))
    : 0;

  async function save() {
    setBusy(true);
    setError("");
    setDone("");
    try {
      await api.grantAuthority(kind, {
        subject_id: subject,
        action,
        expected_sequence: sequence,
        expires_at:
          action === "grant" && expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
        reason: reason.trim(),
        reference: reference.trim(),
        ...(kind === "decision" && action === "grant" && compat.trim()
          ? { compatibility_reason: compat.trim() }
          : {}),
      });
      setDone(action === "grant" ? "Función otorgada." : "Función revocada.");
      onChanged?.();
      setReason("");
      setReference("");
      setCompat("");
      setExpires("");
      await load();
    } catch (e) {
      setError(isConflict(e) ? COMPLETA.revisionCambio : message(e));
      if (isConflict(e)) await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2" data-testid={`funciones-${kind}`}>
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {compact ? null : events === null ? (
        <p className="text-xs text-gray-500">Cargando…</p>
      ) : current.length === 0 ? (
        <p className="text-xs text-gray-600">Nadie tiene esta función todavía.</p>
      ) : (
        <ul className="space-y-1">
          {current.map((h) => (
            <li key={h.subject} className="text-xs text-gray-700">
              {h.name ?? h.subject}: <strong>{holderState(h)}</strong>
              {h.last.compatibility_reason
                ? ` · Compatibilidad: ${h.last.compatibility_reason}`
                : ""}
            </li>
          ))}
        </ul>
      )}
      {canManage && !readOnly && (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3 text-sm">
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.funcionesPersona}
            <select
              value={subject}
              disabled={busy}
              onChange={(event) => setSubject(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            >
              <option value="">Elige una persona</option>
              {eligible.map((m) => (
                <option key={m.profile_id} value={m.profile_id}>
                  {m.full_name ?? m.profile_id}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.funcionesAccion}
            <select
              value={action}
              disabled={busy}
              onChange={(event) => setAction(event.target.value as "grant" | "revoke")}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            >
              <option value="grant">Otorgar</option>
              <option value="revoke">Revocar</option>
            </select>
          </label>
          {action === "grant" && (
            <label className="block text-xs font-medium text-gray-600">
              {COMPLETA.funcionesVence}
              <input
                type="date"
                value={expires}
                disabled={busy}
                onChange={(event) => setExpires(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
              />
            </label>
          )}
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.revisionMotivo}
            <textarea
              value={reason}
              rows={2}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block text-xs font-medium text-gray-600">
            {COMPLETA.revisionReferencia}
            <input
              value={reference}
              disabled={busy}
              onChange={(event) => setReference(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          {kind === "decision" && action === "grant" && (
            <label className="block text-xs font-medium text-gray-600">
              {COMPLETA.funcionesCompat}
              <textarea
                value={compat}
                rows={2}
                disabled={busy}
                onChange={(event) => setCompat(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal"
              />
            </label>
          )}
          <button
            type="button"
            disabled={busy || !subject || !reason.trim() || !reference.trim()}
            onClick={() => void save()}
            className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {COMPLETA.funcionesGuardar}
          </button>
        </div>
      )}
      {done && (
        <p role="status" className="text-xs text-green-700">
          {done}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

// Gestión de las funciones de revisión y de decisión de la autoevaluación.
// Se usa en «Mi organización › Facultades sobre los documentos»: matriz de quién tiene cada
// función, registro de cada acto y formulario para otorgar o revocar.
export function FuncionesEditor({
  api,
  canManage,
  readOnly,
}: {
  api: CircuitApi;
  canManage: boolean;
  readOnly: boolean;
}) {
  const [members, setMembers] = useState<MemberDirectoryOut[] | null>(null);
  const [events, setEvents] = useState<Record<FunctionKind, Authority[]> | null>(null);
  const [view, setView] = useState<"matriz" | "registro">("matriz");
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    try {
      const [revision, decision] = await Promise.all([
        api.authorities("revision"),
        api.authorities("decision"),
      ]);
      setEvents({ revision, decision });
    } catch (e) {
      setError(message(e));
    }
  }, [api]);

  useEffect(() => {
    let active = true;
    api
      .listMembers()
      .then((list) => active && setMembers(list))
      .catch((e) => active && setError(message(e)));
    void loadEvents();
    return () => {
      active = false;
    };
  }, [api, loadEvents]);

  const kinds: { kind: FunctionKind; label: string }[] = [
    { kind: "revision", label: "Revisión" },
    { kind: "decision", label: "Decisión" },
  ];
  const state = (kind: FunctionKind, subject: string) => {
    const h = holders(events?.[kind] ?? []).find((x) => x.subject === subject);
    return h ? holderState(h) : "—";
  };
  const people = new Map<string, string>();
  for (const { kind } of kinds)
    for (const h of holders(events?.[kind] ?? [])) people.set(h.subject, h.name ?? h.subject);
  const log = kinds
    .flatMap(({ kind, label }) => (events?.[kind] ?? []).map((e) => ({ e, label })))
    .sort((a, b) => b.e.created_at.localeCompare(a.e.created_at));

  return (
    <div className="space-y-4" data-testid="funciones-autoevaluacion">
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div role="group" aria-label="Vista de las facultades" className="flex gap-0">
        {(["matriz", "registro"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={`border px-4 py-1.5 text-sm first:rounded-l-lg last:rounded-r-lg ${
              view === v
                ? "border-blue-700 bg-blue-700 font-medium text-white"
                : "border-gray-300 bg-white text-gray-800"
            }`}
          >
            {v === "matriz" ? "Matriz" : "Registro"}
          </button>
        ))}
      </div>
      {events === null ? (
        <p className="text-sm text-gray-500">Cargando…</p>
      ) : view === "matriz" ? (
        people.size === 0 ? (
          <p className="text-sm text-gray-700" data-testid="funciones-vacio">
            Nadie tiene todavía facultades sobre la autoevaluación.
          </p>
        ) : (
          <table className="w-full text-left text-sm" data-testid="funciones-matriz">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2">Persona</th>
                <th className="p-2">Revisión</th>
                <th className="p-2">Decisión</th>
              </tr>
            </thead>
            <tbody>
              {[...people].map(([id, name]) => (
                <tr key={id} className="border-b">
                  <td className="p-2">{name}</td>
                  <td className="p-2">{state("revision", id)}</td>
                  <td className="p-2">{state("decision", id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : log.length === 0 ? (
        <p className="text-sm text-gray-700">Todavía no hay actos registrados.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="funciones-registro">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2">Fecha</th>
                <th className="p-2">Persona</th>
                <th className="p-2">Facultad</th>
                <th className="p-2">Acto</th>
                <th className="p-2">Vence</th>
                <th className="p-2">Referencia</th>
              </tr>
            </thead>
            <tbody>
              {log.map(({ e, label }) => (
                <tr key={`${label}:${e.id}`} className="border-b">
                  <td className="p-2">{new Date(e.created_at).toLocaleString("es-CL")}</td>
                  <td className="p-2">{e.subject_id_name ?? e.subject_id}</td>
                  <td className="p-2">{label}</td>
                  <td className="p-2">{e.action === "grant" ? "Otorgada" : "Revocada"}</td>
                  <td className="p-2">{e.expires_at ? when(e.expires_at) : "—"}</td>
                  <td className="p-2">{e.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-gray-600">
            Cada fila es un hecho registrado y no se edita: para cambiar algo se otorga o revoca de
            nuevo y queda otra fila.
          </p>
        </div>
      )}
      {members && canManage && (
        <details className="rounded-lg border border-gray-200 p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Otorgar o revocar facultades
          </summary>
          <div className="mt-3 space-y-4">
            {kinds.map(({ kind }) => (
              <FunctionBlock
                key={kind}
                api={api}
                kind={kind}
                members={members}
                canManage={canManage}
                readOnly={readOnly}
                compact
                onChanged={() => void loadEvents()}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

// En la pestaña «Versiones registradas» solo se consulta quién revisa y quién decide; las
// facultades se otorgan en «Mi organización».
export function FuncionesPanel({ api, onManage }: { api: CircuitApi; onManage?: () => void }) {
  const [opened, setOpened] = useState(false);
  const [members, setMembers] = useState<MemberDirectoryOut[]>([]);
  const [error, setError] = useState("");

  async function toggle() {
    if (opened) {
      setOpened(false);
      return;
    }
    setError("");
    try {
      setMembers(await api.listMembers());
      setOpened(true);
    } catch (e) {
      setError(message(e));
    }
  }

  return (
    <div className="space-y-2" data-testid="funciones-panel">
      <button
        type="button"
        onClick={() => void toggle()}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800"
        aria-expanded={opened}
      >
        {COMPLETA.funcionesTitulo}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
      {opened && (
        <div className="space-y-4 rounded-lg bg-gray-50 p-3">
          <FunctionBlock api={api} kind="revision" members={members} canManage={false} readOnly />
          <FunctionBlock api={api} kind="decision" members={members} canManage={false} readOnly />
          {onManage && (
            <p className="text-xs text-gray-700">
              <button
                type="button"
                onClick={onManage}
                className="font-medium text-blue-800 underline"
              >
                {COMPLETA.funcionesGestionar}
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
