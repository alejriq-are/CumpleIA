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
  ratReviewOutcomes as outcomes,
  ratVersionPath,
  type RatReview,
  type RatReviewOutcome,
  type RatReviewRequest,
  type RatReviewState,
} from "@/lib/rat/version-review";

const input = "block w-full min-w-0 rounded border p-2";
const text = (form: FormData, field: string) => String(form.get(field) ?? "").trim();

// Revisión de una versión registrada del RAT: historial, y registro de una nueva revisión por
// quien tenga una función de revisión vigente para esta actividad.
export function RatVersionReviews({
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
  const [state, setState] = useState<RatReviewState | null>(null);
  const [dirty, setDirty] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [blocked, setBlocked] = useState("");
  const [outcome, setOutcome] = useState<RatReviewOutcome>("requiere_cambios");
  const [observations, setObservations] = useState<string[]>([]);
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const operation = useBaseOperation();
  const { busy, run, setNotice } = operation;

  function clear() {
    form.current?.reset();
    setOutcome("requiere_cambios");
    setObservations([]);
    setDirty(false);
  }
  const request = useBaseRequest<RatReviewRequest, RatReview>(
    scope,
    (s) => ({
      post: ratVersionPath(s, versionId) + "/reviews",
      receipt: ratVersionPath(s, versionId) + "/review-requests/",
    }),
    (value, body) => {
      if (
        value?.version_id !== versionId ||
        value.request_id !== body.request_id ||
        value.outcome !== body.outcome ||
        value.authority_id !== body.authority_id ||
        value.previous_id !== body.expected_previous_id ||
        value.reason !== body.reason ||
        value.reference !== body.reference
      ) {
        throw new Error("Respuesta incompatible. Consulta el resultado de la solicitud.");
      }
      setState(
        (current) =>
          current && {
            ...current,
            reviews: [...current.reviews.filter((r) => r.id !== value.id), value],
          }
      );
      clear();
      setNeedsRefresh(true);
      notifyJourneyChanged(versionId);
      setNotice("Revisión del RAT registrada.");
    },
    () => setNeedsRefresh(true)
  );
  useBasePending(busy || dirty || !!request.pending, onPending);

  async function read() {
    const s = await scope();
    const value = await apiFetch<RatReviewState>(ratVersionPath(s, versionId) + "/review-state", {
      ...s,
      cache: "no-store",
    });
    if (
      !belongsTo(value, s, versionId) ||
      !Array.isArray(value.reviews) ||
      !value.reviews.every((r) => belongsTo(r, s, versionId) && Object.hasOwn(outcomes, r.outcome))
    ) {
      throw new Error("Respuesta de revisión incompatible. Vuelve a consultar.");
    }
    setState(value);
    setNeedsRefresh(false);
  }
  useEffect(() => {
    void run(read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionId]);

  return (
    <section aria-label="Revisión del RAT" className="space-y-3 rounded border p-3">
      <h4 className="font-semibold">Revisión de la versión {versionNumber}</h4>
      <button
        type="button"
        className={button}
        disabled={busy || !!request.pending}
        onClick={() => void run(read)}
      >
        Actualizar revisiones y funciones
      </button>
      <OperationFeedback error={operation.error} notice={operation.notice} />
      {needsRefresh && (
        <p>
          Vuelve a consultar el historial y las funciones antes de registrar otra actuación: pulsa
          «Actualizar revisiones y funciones». El botón de registro se activa al actualizar.
        </p>
      )}
      {state && (
        <>
          {state.reviews.length === 0 && <p>Esta versión todavía no tiene revisiones.</p>}
          <ol className="space-y-2">
            {state.reviews.map((r) => (
              <li key={r.id} className="space-y-1 break-words rounded border p-2">
                <p className="font-semibold">
                  {r.sequence}. {outcomes[r.outcome]}
                </p>
                <p>
                  {r.reason} · Respaldo: {r.reference}
                </p>
                <p>
                  Persona revisora:{" "}
                  <PersonName organizationId={r.organization_id} id={r.created_by} /> · Fecha:{" "}
                  {formatDateTime(r.created_at)}
                </p>
                {r.observations.length > 0 && (
                  <ul aria-label="Observaciones de seguimiento" className="list-disc pl-5">
                    {r.observations.map((item, index) => (
                      <li key={index}>
                        {item.description} · Responsable: {item.responsible} · Plazo: {item.due_on}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          {state.blocked_reason && <p>{state.blocked_reason}</p>}
          {(state.can_review || dirty) && (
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
                    "Antes de registrar, pulsa «Actualizar revisiones y funciones» para actualizar la lista."
                  );
                  return;
                }
                if (!state.can_review || !state.authority_id) {
                  setBlocked(
                    "No tienes una función vigente de revisión para esta actividad. Pide que te la otorguen en Mi organización → «Facultades sobre los documentos»."
                  );
                  return;
                }
                const data = new FormData(event.currentTarget);
                const body: RatReviewRequest = {
                  request_id: crypto.randomUUID(),
                  data_kind: "ficticios",
                  authority_id: state.authority_id,
                  expected_previous_id: state.reviews.at(-1)?.id ?? null,
                  outcome,
                  reason: text(data, "reason"),
                  reference: text(data, "reference"),
                  observations: observations.map((id) => ({
                    description: text(data, `description-${id}`),
                    responsible: text(data, `responsible-${id}`),
                    due_on: text(data, `due-${id}`),
                  })),
                };
                if (!body.reason || !body.reference) {
                  setBlocked("Completa el fundamento y la referencia de respaldo de la revisión.");
                  return;
                }
                if (!(fictionShared ? fictionDeclared : data.has("fictitious"))) {
                  setBlocked(
                    fictionShared
                      ? "Marca la declaración de datos ficticios del recuadro de la sesión."
                      : "Marca «Declaro datos ficticios para esta revisión»."
                  );
                  return;
                }
                setBlocked("");
                void run(() => request.send(body));
              }}
            >
              <fieldset disabled={busy || !!request.pending} className="min-w-0 space-y-2">
                <label className="block">
                  Resultado de la revisión
                  <select
                    className={input}
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as RatReviewOutcome)}
                  >
                    {Object.entries(outcomes).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  Fundamento de la revisión
                  <textarea name="reason" className={input} maxLength={4000} required />
                </label>
                <label className="block">
                  Referencia de respaldo de la revisión
                  <input name="reference" className={input} maxLength={1000} required />
                </label>
                <fieldset className="min-w-0 space-y-2 rounded border p-2">
                  <legend>Observaciones de seguimiento</legend>
                  <p>Indica pendientes con responsable y plazo.</p>
                  {observations.map((id, index) => (
                    <div key={id} className="space-y-1">
                      <label className="block">
                        Observación {index + 1}
                        <textarea
                          name={`description-${id}`}
                          className={input}
                          maxLength={4000}
                          required
                        />
                      </label>
                      <label className="block">
                        Responsable
                        <input
                          name={`responsible-${id}`}
                          className={input}
                          maxLength={300}
                          required
                        />
                      </label>
                      <label className="block">
                        Plazo
                        <input name={`due-${id}`} type="date" required />
                      </label>
                      <button
                        type="button"
                        className={button}
                        onClick={() =>
                          setObservations((items) => items.filter((item) => item !== id))
                        }
                      >
                        Quitar observación {index + 1}
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={button}
                    disabled={observations.length >= 50}
                    onClick={() => {
                      setObservations((items) => [...items, crypto.randomUUID()]);
                      setDirty(true);
                    }}
                  >
                    Añadir observación
                  </button>
                </fieldset>
                {!fictionShared && (
                  <label className="block">
                    <input name="fictitious" type="checkbox" required /> Declaro datos ficticios
                    para esta revisión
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
                  disabled={busy || !!request.pending || needsRefresh || !state.can_review}
                >
                  {state.reviews.length
                    ? "Registrar reconsideración del RAT"
                    : "Registrar revisión del RAT"}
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
          Descartar campos de revisión sin registrar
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
