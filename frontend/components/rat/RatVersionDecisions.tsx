"use client";
import { useEffect, useId, useRef, useState } from "react";
import { FacultiesLink } from "@/components/licitud/FacultiesLink";
import {
  OperationFeedback,
  RequestRecovery,
  useBaseOperation,
  useBasePending,
  useBaseRequest,
} from "@/components/licitud/BaseFundamentoOperation";
import { documentNavigationButtonClass as button } from "@/components/licitud/document-focus";
import {
  FooterAction,
  footerButtonClass as footerButton,
} from "@/components/navigation/FooterActions";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";
import { PersonName } from "@/components/organizacion/PersonName";
import { apiFetch } from "@/lib/api/client";
import type { VersionScope } from "@/lib/api/eipd-versions";
import { formatDateTime } from "@/lib/licitud/format-date";
import { notifyJourneyChanged } from "@/lib/licitud/version-journey";
import {
  belongsTo,
  ratDecisionOutcomes as outcomes,
  ratVersionPath,
  type RatDecision,
  type RatDecisionOutcome,
  type RatDecisionRequest,
  type RatDecisionState,
} from "@/lib/rat/version-review";

const input = "block w-full min-w-0 rounded border p-2";
const text = (form: FormData, field: string) => String(form.get(field) ?? "").trim();

// Decisión de la organización sobre una versión registrada del RAT. Se decide sobre esa versión
// exacta, con una función de decisión expresa; no certifica cumplimiento legal.
export function RatVersionDecisions({
  versionId,
  versionNumber,
  scope,
  onPending,
}: {
  versionId: string;
  versionNumber: number;
  scope: () => Promise<VersionScope>;
  onPending: (value: boolean) => void;
}) {
  const [fictionDeclared, , fictionShared] = useFictionDeclaration();
  const [state, setState] = useState<RatDecisionState | null>(null);
  const [dirty, setDirty] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [blocked, setBlocked] = useState("");
  const [outcome, setOutcome] = useState<RatDecisionOutcome>("requiere_cambios");
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const operation = useBaseOperation();
  const { busy, run, setNotice } = operation;

  function clear() {
    form.current?.reset();
    setOutcome("requiere_cambios");
    setDirty(false);
  }
  const request = useBaseRequest<RatDecisionRequest, RatDecision>(
    scope,
    (s) => ({
      post: ratVersionPath(s, versionId) + "/decisions",
      receipt: ratVersionPath(s, versionId) + "/decision-requests/",
    }),
    (value, body) => {
      if (
        value?.version_id !== versionId ||
        value.request_id !== body.request_id ||
        value.outcome !== body.outcome ||
        value.authority_id !== body.expected_authority_id ||
        value.previous_id !== body.expected_decision_id ||
        value.review_id !== body.expected_review_id ||
        value.reason !== body.reason ||
        value.reference !== body.reference
      ) {
        throw new Error("Respuesta incompatible. Consulta el resultado de la solicitud.");
      }
      setState(
        (current) =>
          current && {
            ...current,
            decisions: [...current.decisions.filter((d) => d.id !== value.id), value],
          }
      );
      clear();
      setNeedsRefresh(true);
      notifyJourneyChanged(versionId);
      setNotice("Decisión sobre el RAT registrada.");
    },
    () => setNeedsRefresh(true)
  );
  useBasePending(busy || dirty || !!request.pending, onPending);

  async function read() {
    const s = await scope();
    const value = await apiFetch<RatDecisionState>(
      ratVersionPath(s, versionId) + "/decision-state",
      { ...s, cache: "no-store" }
    );
    if (
      !belongsTo(value, s, versionId) ||
      !Array.isArray(value.decisions) ||
      !value.decisions.every(
        (d) => belongsTo(d, s, versionId) && Object.hasOwn(outcomes, d.outcome)
      )
    ) {
      throw new Error("Respuesta de decisión incompatible. Vuelve a consultar.");
    }
    setState(value);
    setNeedsRefresh(false);
  }
  useEffect(() => {
    void run(read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionId]);

  return (
    <section aria-label="Decisión sobre el RAT" className="space-y-3 rounded border p-3">
      <h4 className="font-semibold">Decisión sobre la versión {versionNumber}</h4>
      <p>
        La organización decide sobre esta versión exacta. «Acepta» exige una revisión Favorable
        vigente. Esta decisión no certifica cumplimiento legal.
      </p>
      <button
        type="button"
        className={button}
        disabled={busy || !!request.pending}
        onClick={() => void run(read)}
      >
        Actualizar decisiones y funciones
      </button>
      <OperationFeedback error={operation.error} notice={operation.notice} />
      {needsRefresh && (
        <p>
          Vuelve a consultar el historial y las funciones antes de registrar otra actuación: pulsa
          «Actualizar decisiones y funciones». El botón de registro se activa al actualizar.
        </p>
      )}
      {state && (
        <>
          {state.decisions.length === 0 && <p>Esta versión todavía no tiene decisiones.</p>}
          <ol className="space-y-2">
            {state.decisions.map((d) => (
              <li key={d.id} className="space-y-1 break-words rounded border p-2">
                <p className="font-semibold">
                  {d.sequence}. {outcomes[d.outcome]}
                </p>
                <p>
                  {d.reason} · Respaldo: {d.reference}
                </p>
                <p>
                  Persona que decide:{" "}
                  <PersonName organizationId={d.organization_id} id={d.created_by} /> · Fecha:{" "}
                  {formatDateTime(d.created_at)}
                </p>
              </li>
            ))}
          </ol>
          {state.blocked_reason && <p>{state.blocked_reason}</p>}
          {!state.blocked_reason && state.acceptance_blocked_reason && (
            <p>{state.acceptance_blocked_reason}</p>
          )}
          {(state.can_decide || dirty) && (
            <form
              id={formId}
              ref={form}
              className="space-y-2"
              onChange={() => {
                setDirty(true);
                setBlocked("");
              }}
              onSubmit={(event) => {
                event.preventDefault();
                if (busy || request.pending) return;
                if (needsRefresh) {
                  setBlocked(
                    "Antes de registrar, pulsa «Actualizar decisiones y funciones» para actualizar la lista."
                  );
                  return;
                }
                if (!state.can_decide || !state.authority_id) {
                  setBlocked(
                    "No tienes una función vigente de decisión para esta actividad. Pide que te la otorguen en Mi organización → «Facultades sobre los documentos»."
                  );
                  return;
                }
                if (outcome === "acepta" && !state.can_accept) {
                  setBlocked(
                    state.acceptance_blocked_reason ??
                      "Esta versión aún no puede aceptarse: falta una revisión Favorable vigente."
                  );
                  return;
                }
                const data = new FormData(event.currentTarget);
                const body: RatDecisionRequest = {
                  request_id: crypto.randomUUID(),
                  data_kind: "ficticios",
                  expected_authority_id: state.authority_id,
                  expected_review_id: state.latest_review_id,
                  expected_decision_id: state.decisions.at(-1)?.id ?? null,
                  outcome,
                  reason: text(data, "reason"),
                  reference: text(data, "reference"),
                };
                if (!body.reason || !body.reference) {
                  setBlocked("Completa el fundamento y la referencia de respaldo de la decisión.");
                  return;
                }
                if (!(fictionShared ? fictionDeclared : data.has("fictitious"))) {
                  setBlocked(
                    fictionShared
                      ? "Marca la declaración de datos ficticios del recuadro de la sesión."
                      : "Marca «Declaro datos ficticios para esta decisión»."
                  );
                  return;
                }
                setBlocked("");
                void run(() => request.send(body));
              }}
            >
              <fieldset disabled={busy || !!request.pending} className="min-w-0 space-y-2">
                <label className="block">
                  Resultado de la decisión
                  <select
                    className={input}
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as RatDecisionOutcome)}
                  >
                    {Object.entries(outcomes).map(([value, label]) => (
                      <option
                        key={value}
                        value={value}
                        disabled={value === "acepta" && !state.can_accept}
                      >
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  Fundamento de la decisión
                  <textarea name="reason" className={input} maxLength={4000} required />
                </label>
                <label className="block">
                  Referencia de respaldo de la decisión
                  <input name="reference" className={input} maxLength={1000} required />
                </label>
                {!fictionShared && (
                  <label className="block">
                    <input name="fictitious" type="checkbox" required /> Declaro datos ficticios
                    para esta decisión
                  </label>
                )}
                {blocked && (
                  <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-2">
                    {blocked}
                  </p>
                )}
                <FooterAction
                  formId={formId}
                  className={button}
                  barClassName={footerButton}
                  disabled={
                    busy ||
                    !!request.pending ||
                    needsRefresh ||
                    !state.can_decide ||
                    (outcome === "acepta" && !state.can_accept)
                  }
                >
                  {state.decisions.length
                    ? "Registrar nueva decisión sobre el RAT"
                    : "Registrar decisión sobre el RAT"}
                </FooterAction>
              </fieldset>
            </form>
          )}
          {state.may_manage && (
            <FacultiesLink
              organizationId={state.organization_id}
              treatmentId={state.treatment_id}
            />
          )}
        </>
      )}
      {dirty && !request.pending && (
        <button type="button" className={button} disabled={busy} onClick={clear}>
          Descartar campos de decisión sin registrar
        </button>
      )}
      {request.pending && (
        <RequestRecovery
          busy={busy}
          missing={request.missing}
          recover={() => void run(request.recover)}
          retry={() => {
            if (request.pending) void run(() => request.send(request.pending!));
          }}
        />
      )}
    </section>
  );
}
