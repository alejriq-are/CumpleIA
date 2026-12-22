"use client";
import { notifyJourneyChanged } from "@/lib/licitud/version-journey";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";
import { PersonName } from "@/components/organizacion/PersonName";
import { formatDateTime } from "@/lib/licitud/format-date";
import {
  RecipientField,
  personLabel,
  useMemberLabels,
  useOrganizationMembers,
} from "@/components/organizacion/useOrganizationMembers";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { RegisteredVersion, VersionScope } from "@/lib/api/eipd-versions";
import {
  FooterAction,
  footerButtonClass as footerButton,
} from "@/components/navigation/FooterActions";
import { documentNavigationButtonClass as button, focusDocumentSection } from "./document-focus";

type Review = {
  id: string;
  version_id: string;
  sequence: number;
  previous_id: string | null;
  outcome: "favorable" | "requiere_cambios" | "no_continuar";
  reason: string;
  reference: string;
  created_by: string;
  created_at: string;
  request_id: string;
  authority_id: string;
};
type Faculty = {
  id: string;
  subject_id: string;
  action: "grant" | "revoke";
  sequence: number;
  reason: string;
  reference: string;
  created_by: string;
  created_at: string;
  expires_at: string | null;
};
type State = {
  version_id: string;
  organization_id: string;
  treatment_id: string;
  assessment_id: string;
  reviews: Review[];
  authority_id: string | null;
  can_review: boolean;
  blocked_reason: string | null;
  can_favorable: boolean;
  may_manage: boolean;
  authorities: Faculty[];
  refreshRequired?: boolean;
};
type Request = {
  request_id: string;
  data_kind: "ficticios";
  authority_id: string;
  expected_previous_id: string | null;
  outcome: Review["outcome"];
  reason: string;
  reference: string;
};
const labels = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  no_continuar: "No continuar",
};

function focusFeedback(node: HTMLParagraphElement | null) {
  if (node) focusDocumentSection(node);
}

export function EipdVersionReviews({
  version,
  scope,
  onLock,
  showActionMenu = false,
  adjacentActions,
}: {
  version: RegisteredVersion;
  scope: () => Promise<VersionScope>;
  onLock: (value: boolean) => void;
  showActionMenu?: boolean;
  adjacentActions?: ReactNode;
}) {
  const reviewFormId = useId();
  const history = useRef<HTMLDetailsElement>(null);
  const administration = useRef<HTMLDetailsElement>(null);

  function openSection(section: HTMLDetailsElement | null) {
    if (!section) return;
    section.open = true;
    section.querySelector("summary")?.focus();
  }

  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Review["outcome"]>("requiere_cambios");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [fictitious, setFictitious, fictionShared] = useFictionDeclaration();
  const [pending, setPending] = useState<Request | null>(null);
  const [missing, setMissing] = useState(false);
  const [subject, setSubject] = useState("");
  const members = useOrganizationMembers(version.organization_id, !!state?.may_manage);
  const personNames = useMemberLabels(version.organization_id, !!state?.may_manage);
  const [facultyReason, setFacultyReason] = useState("");
  const [facultyReference, setFacultyReference] = useState("");
  const [expires, setExpires] = useState("");
  const [facultyAction, setFacultyAction] = useState<"grant" | "revoke">("grant");
  const dirty =
    !!reason.trim() || !!reference.trim() || !!facultyReason.trim() || !!facultyReference.trim();
  useEffect(() => {
    onLock(busy || !!pending || dirty);
  }, [busy, pending, dirty, onLock]);
  useEffect(() => {
    if (!dirty && !pending) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);
  const path = (s: VersionScope) =>
    `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}/eipd-versions/v1`;
  async function read() {
    const s = await scope();
    const v = await apiFetch<State>(path(s) + "/" + version.id + "/review-state", {
      ...s,
      cache: "no-store",
    });
    if (
      !v ||
      v.version_id !== version.id ||
      v.organization_id !== s.organizationId ||
      v.treatment_id !== s.treatmentId ||
      v.assessment_id !== s.assessmentId ||
      !Array.isArray(v.reviews) ||
      !Array.isArray(v.authorities) ||
      typeof v.can_review !== "boolean" ||
      typeof v.can_favorable !== "boolean" ||
      v.reviews.some((r) => r.version_id !== version.id || !(r.outcome in labels))
    ) {
      throw new Error("Respuesta de revisión incompatible. Consulta de nuevo.");
    }
    setState(v);
    if (state?.refreshRequired) {
      setError(
        "Historial actualizado. El intento anterior no se registró y tus campos se conservan. Revisa la revisión previa indicada antes de volver a enviar."
      );
    }
    return v;
  }
  async function action(fn: () => Promise<void>, clearNotice = true) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    if (clearNotice) setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo completar la actuación");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  async function accepted(v: Review, body: Request) {
    if (
      v.version_id !== version.id ||
      v.request_id !== body.request_id ||
      v.outcome !== body.outcome ||
      v.reason !== body.reason ||
      v.reference !== body.reference
    ) {
      throw new Error("Respuesta incompatible; conserva la solicitud y consulta su resultado.");
    }
    setPending(null);
    setMissing(false);
    setReason("");
    setReference("");
    setFictitious(false);
    setMessage("Revisión registrada. No activa ni acepta la EIPD.");
    notifyJourneyChanged(version.id);
    await read();
  }
  async function send(body: Request) {
    const s = await scope();
    try {
      const v = await apiFetch<Review>(path(s) + "/" + version.id + "/reviews", {
        ...s,
        method: "POST",
        body,
        cache: "no-store",
      });
      await accepted(v, body);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setPending(null);
        setState((current) => (current ? { ...current, refreshRequired: true } : current));
        throw new Error(
          `${e.message}. No se registró una nueva reconsideración. Tus campos se conservan: pulsa Ver revisiones y facultades antes de reintentar.`
        );
      }
      if (e instanceof ApiError && [403, 404, 422].includes(e.status)) {
        setPending(null);
        setState(null);
      }
      throw e;
    }
  }
  const consultButton = (
    <button
      type="button"
      className={button}
      disabled={busy || !!pending}
      onClick={() =>
        void action(async () => {
          await read();
        }, false)
      }
    >
      Ver revisiones y facultades
    </button>
  );
  return (
    <section aria-label="Revisión de la versión EIPD" className="space-y-3 rounded border p-3">
      {showActionMenu ? (
        <nav aria-label="Secciones de la versión EIPD" className="flex flex-wrap items-start gap-2">
          <details className="rounded border border-blue-300 bg-blue-50 p-2">
            <summary className="cursor-pointer font-semibold">Revisiones y facultades</summary>
            <div className="mt-2 flex flex-wrap gap-2">
              {consultButton}
              <button
                type="button"
                className={button}
                disabled={busy || !!pending}
                onClick={() => {
                  if (state) openSection(history.current);
                  else
                    void action(async () => {
                      await read();
                      requestAnimationFrame(() => openSection(history.current));
                    }, false);
                }}
              >
                Ver historial de facultades del expediente
              </button>
              {state?.may_manage && (
                <button
                  type="button"
                  className={button}
                  onClick={() => openSection(administration.current)}
                >
                  Administrar facultades del expediente
                </button>
              )}
            </div>
            {!state && (
              <p className="mt-2 text-sm">
                Consulta las facultades para ver las acciones disponibles para tu sesión.
              </p>
            )}
          </details>
          {adjacentActions}
        </nav>
      ) : null}
      <h5 className="font-semibold">Revisiones de la versión {version.version}</h5>
      <p>
        Referencia:{" "}
        {String(
          version.bundle.saved_assessment.eipd_resolution_assessment.document_reference ||
            "Sin referencia"
        )}
        . Cada conclusión corresponde exclusivamente a esta versión conservada.
      </p>
      {!showActionMenu && consultButton}
      {error && (
        <p
          key={error}
          ref={focusFeedback}
          role="alert"
          tabIndex={-1}
          className="rounded border border-red-300 bg-red-50 p-3 font-medium text-red-950"
        >
          {error}
        </p>
      )}
      {state && (
        <>
          <ol className="space-y-3">
            {state.reviews.map((r) => (
              <li key={r.id} className="rounded border p-3">
                <p>
                  {r.sequence}. {labels[r.outcome]}
                </p>
                <p className="whitespace-pre-wrap">{r.reason}</p>
                <p>Referencia: {r.reference}</p>
                <p>
                  Persona revisora:{" "}
                  <PersonName organizationId={version.organization_id} id={r.created_by} />
                </p>
                <p>Fecha: {formatDateTime(r.created_at)}</p>
              </li>
            ))}
          </ol>
          {!state.reviews.length && <p>Esta versión todavía no tiene revisiones.</p>}
          {state.blocked_reason && <p>{state.blocked_reason}</p>}
          {!state.can_favorable && (
            <p>
              Favorable está bloqueado: los requisitos documentales de esta versión conservada no
              están completos.
            </p>
          )}
          <p className="rounded border border-blue-200 bg-blue-50 p-3">
            Revisión previa consultada:{" "}
            {state.reviews.at(-1)?.sequence ?? "ninguna (primera revisión)"}.
            {state.refreshRequired && " El historial cambió. Consulta de nuevo antes de registrar."}
          </p>
          <form
            id={reviewFormId}
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (pending || working.current) return;
              if (state.refreshRequired || !state.can_review || !state.authority_id) {
                setError(
                  "Consulta las revisiones y la facultad vigente antes de registrar. Tus campos se conservan."
                );
                return;
              }
              void action(async () => {
                const body: Request = {
                  request_id: crypto.randomUUID(),
                  data_kind: "ficticios",
                  authority_id: state.authority_id!,
                  expected_previous_id: state.reviews.at(-1)?.id ?? null,
                  outcome,
                  reason: reason.trim(),
                  reference: reference.trim(),
                };
                setPending(body);
                await send(body);
              });
            }}
          >
            <label className="block">
              Resultado
              <select
                className="block rounded border p-2"
                value={outcome}
                disabled={busy || !!pending || !state.can_review}
                onChange={(e) => setOutcome(e.target.value as Review["outcome"])}
              >
                {Object.entries(labels).map(([v, label]) => (
                  <option key={v} value={v} disabled={v === "favorable" && !state.can_favorable}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Fundamento de la revisión
              <textarea
                className="block w-full rounded border p-2"
                maxLength={4000}
                value={reason}
                disabled={busy || !!pending}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <label className="block">
              Referencia de respaldo de la revisión
              <input
                className="block w-full rounded border p-2"
                maxLength={1000}
                value={reference}
                disabled={busy || !!pending}
                onChange={(e) => setReference(e.target.value)}
              />
            </label>
            {!fictionShared && (
              <label className="block">
                <input
                  type="checkbox"
                  checked={fictitious}
                  disabled={busy || !!pending}
                  onChange={(e) => setFictitious(e.target.checked)}
                />{" "}
                Declaro datos ficticios para esta revisión
              </label>
            )}
            <FooterAction
              formId={reviewFormId}
              className={button}
              barClassName={footerButton}
              disabled={
                busy ||
                !!state.refreshRequired ||
                !!pending ||
                !state.can_review ||
                !fictitious ||
                !reason.trim() ||
                !reference.trim() ||
                (outcome === "favorable" && !state.can_favorable)
              }
            >
              {state.reviews.length ? "Registrar reconsideración" : "Registrar revisión"}
            </FooterAction>
          </form>
          <details ref={history}>
            <summary>Historial de facultades del expediente</summary>
            {state.authorities.length === 0 && (
              <p>Todavía no hay actuaciones de facultad registradas.</p>
            )}
            <ul>
              {state.authorities.map((f) => (
                <li key={f.id} className="my-2 break-words">
                  {personLabel(personNames, f.subject_id)}:{" "}
                  {f.action === "grant" ? "Otorgamiento" : "Revocación"} ({f.sequence}). {f.reason}.
                  Referencia: {f.reference}. Por:{" "}
                  <PersonName organizationId={version.organization_id} id={f.created_by} />. Fecha:{" "}
                  {formatDateTime(f.created_at)}. Vencimiento: {f.expires_at ?? "Sin vencimiento"}.
                </li>
              ))}
            </ul>
          </details>
          {state.may_manage && (
            <details ref={administration}>
              <summary>Administrar facultad de revisión del expediente</summary>
              <p>
                La facultad permite revisar y no autoriza decisiones de la organización. No puedes
                otorgártela.
              </p>
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action(async () => {
                    const s = await scope();
                    const previous = state.authorities
                      .filter((f) => f.subject_id === subject.trim())
                      .at(-1);
                    await apiFetch(path(s) + "/review-authorities", {
                      ...s,
                      method: "POST",
                      body: {
                        subject_id: subject.trim(),
                        action: facultyAction,
                        expected_sequence: previous?.sequence ?? 0,
                        reason: facultyReason.trim(),
                        reference: facultyReference.trim(),
                        expires_at:
                          facultyAction === "grant" && expires
                            ? new Date(expires).toISOString()
                            : null,
                      },
                    });
                    setFacultyReason("");
                    setFacultyReference("");
                    setMessage("Actuación de facultad registrada.");
                    await read();
                  });
                }}
              >
                <fieldset disabled={busy || !!pending} className="min-w-0 space-y-2">
                  <RecipientField members={members} value={subject} onChange={setSubject} />
                  <label className="block">
                    Actuación
                    <select
                      value={facultyAction}
                      onChange={(e) => setFacultyAction(e.target.value as "grant" | "revoke")}
                    >
                      <option value="grant">Otorgar</option>
                      <option value="revoke">Revocar</option>
                    </select>
                  </label>
                  <label className="block">
                    Motivo de la facultad
                    <textarea
                      required
                      maxLength={4000}
                      className="block w-full rounded border p-2"
                      value={facultyReason}
                      onChange={(e) => setFacultyReason(e.target.value)}
                    />
                  </label>
                  <label className="block">
                    Referencia de respaldo de la facultad
                    <input
                      required
                      maxLength={1000}
                      className="block w-full rounded border p-2"
                      value={facultyReference}
                      onChange={(e) => setFacultyReference(e.target.value)}
                    />
                  </label>
                  <label className="block">
                    Vencimiento opcional (hora local)
                    <input
                      type="datetime-local"
                      disabled={facultyAction === "revoke"}
                      value={expires}
                      onChange={(e) => setExpires(e.target.value)}
                    />
                  </label>
                  <button
                    className={button}
                    disabled={
                      busy || !!pending || !facultyReason.trim() || !facultyReference.trim()
                    }
                  >
                    Registrar actuación de facultad
                  </button>
                </fieldset>
              </form>
            </details>
          )}
        </>
      )}
      {dirty && !pending && (
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={() => {
            setReason("");
            setReference("");
            setFictitious(false);
            setFacultyReason("");
            setFacultyReference("");
            setExpires("");
          }}
        >
          Descartar campos de revisión y facultad sin registrar
        </button>
      )}
      {pending && (
        <div className="space-y-2">
          <p>Resultado pendiente de comprobar. Mantén abierta esta versión y esta pestaña.</p>
          <button
            className={button}
            disabled={busy}
            onClick={() =>
              void action(async () => {
                const s = await scope();
                try {
                  const v = await apiFetch<Review>(
                    path(s) + "/" + version.id + "/review-requests/" + pending.request_id,
                    { ...s, cache: "no-store" }
                  );
                  await accepted(v, pending);
                } catch (e) {
                  if (e instanceof ApiError && e.status === 404) {
                    setMissing(true);
                    setMessage("Solicitud no encontrada; puedes reintentar la misma revisión.");
                  } else throw e;
                }
              })
            }
          >
            Consultar resultado de la revisión
          </button>
          {missing && (
            <button
              className={button}
              disabled={busy}
              onClick={() => void action(() => send(pending))}
            >
              Reintentar la misma revisión
            </button>
          )}
        </div>
      )}
      {(busy || message) && (
        <p role="status" aria-label="Estado de revisión EIPD">
          {busy ? "Consultando o registrando revisión…" : message}
        </p>
      )}
    </section>
  );
}
