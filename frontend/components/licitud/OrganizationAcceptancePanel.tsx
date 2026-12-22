"use client";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";
import {
  FooterAction,
  footerButtonClass as footerButton,
} from "@/components/navigation/FooterActions";
import {
  documentDisclosureClass,
  documentNavigationButtonClass,
  focusDocumentSection,
} from "./document-focus";
import { DocumentCapabilities, type DocumentCapability } from "./DocumentCapabilities";
import { documentLabels } from "@/lib/licitud/document-labels";
import { useState, useEffect, useId, useRef } from "react";
import { ApiError } from "@/lib/api/client";
import type {
  Acceptance,
  Authority,
  AuthorityState,
  Designation,
} from "@/lib/api/organization-acceptance";
type Snapshot = { state: AuthorityState; events: Acceptance[] };
type Props = {
  documentIdentity?: string;
  readOnly: boolean;
  guided?: boolean;
  // Si se informa (recorrido guiado), las funciones se administran en el Resumen del expediente.
  onManageFunctions?: () => void;
  load: () => Promise<Snapshot>;
  designate: (actor: string, p: Designation) => Promise<Authority>;
  record: (
    actor: string,
    p: {
      authority_id: string;
      decision: Acceptance["decision"];
      rationale: string;
      evidence_reference: string;
    }
  ) => Promise<Acceptance>;
};
const labels = {
  acepta: "Acepta el documento",
  rechaza: "Rechaza el documento",
  requiere_cambios: "Requiere cambios",
};
export function OrganizationAcceptancePanel({
  readOnly,
  documentIdentity,
  load,
  designate,
  record,
  guided = false,
  onManageFunctions,
}: Props) {
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const decisionHeading = useRef<HTMLHeadingElement>(null);
  const choiceHelpId = useId();
  const facultyFormId = useId();
  const decisionFormId = useId();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [target, setTarget] = useState("");
  const [action, setAction] = useState<Designation["action"]>("otorgar"),
    [role, setRole] = useState<Designation["organization_role"]>("responsable");
  const [party, setParty] = useState(""),
    [faculty, setFaculty] = useState(""),
    [evidence, setEvidence] = useState("");
  const [choice, setChoice] = useState<Acceptance["decision"] | "">(guided ? "" : "acepta"),
    [rationale, setRationale] = useState(""),
    [acta, setActa] = useState("");
  const [fictitious, setFictitious, fictionShared] = useFictionDeclaration(),
    [busy, setBusy] = useState(false),
    [uncertain, setUncertain] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [facultyOpen, setFacultyOpen] = useState(false);
  const running = useRef(false),
    epoch = useRef(0),
    alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    const seq = ++epoch.current;
    setBusy(true);
    setSnapshot(null);
    setError("");
    load()
      .then((v) => {
        if (alive.current && seq === epoch.current) {
          setSnapshot(v);
          setTarget((t) => t || v.state.actor_id);
        }
      })
      .catch(() => {
        if (alive.current && seq === epoch.current) setError("No se pudo consultar la aceptación.");
      })
      .finally(() => {
        if (alive.current && seq === epoch.current) setBusy(false);
      });
    return () => {
      alive.current = false;
    };
  }, [load]);
  const latest = (actor: string) =>
    snapshot?.state.authorities
      .filter((v) => v.actor_id === actor)
      .sort((a, b) => b.revision - a.revision)[0];
  const own = snapshot ? latest(snapshot.state.actor_id) : undefined;
  async function refresh() {
    if (running.current || busy) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      const v = await load();
      if (alive.current) setSnapshot(v);
    } catch {
      if (alive.current) {
        setSnapshot(null);
        setError("Consulta no disponible; registro bloqueado.");
      }
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function write(kind: "faculty" | "decision") {
    if (running.current || busy || uncertain || readOnly || !fictitious || !snapshot) return;
    if (kind === "faculty" && !snapshot.state.may_designate) return;
    if (kind === "decision" && own?.action !== "otorgar") return;
    running.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (kind === "faculty") {
        const saved = await designate(snapshot.state.actor_id, {
          actor_id: target.trim(),
          expected_revision: latest(target.trim())?.revision ?? 0,
          action,
          organization_role: role,
          responsible_party_reference: party.trim() || null,
          faculty_reference: faculty.trim(),
          evidence_reference: evidence.trim(),
        });
        if (alive.current) {
          setSnapshot(
            (s) =>
              s && {
                state: { ...s.state, authorities: [...s.state.authorities, saved] },
                events: s.events.map((v) =>
                  v.actor_id === saved.actor_id ? { ...v, faculty_current: false } : v
                ),
              }
          );
          setMessage(
            "Facultad de prueba registrada. No es una verificación de representación real."
          );
          setFaculty("");
          setEvidence("");
        }
      } else if (own && choice) {
        const saved = await record(snapshot.state.actor_id, {
          authority_id: own.id,
          decision: choice,
          rationale: rationale.trim(),
          evidence_reference: acta.trim(),
        });
        if (alive.current) {
          setSnapshot((s) => s && { ...s, events: [...s.events, saved] });
          setRationale("");
          setActa("");
          setMessage("Decisión documental de prueba registrada. No confirma ni activa EIPD.");
        }
      }
    } catch (cause) {
      if (alive.current) {
        const unknown = !(cause instanceof ApiError) || cause.status >= 500 || cause.status === 408;
        setUncertain(unknown);
        setError(
          unknown
            ? "Resultado incierto: no repitas el registro; consulta el historial antes de recargar."
            : cause instanceof ApiError && cause.status === 409
              ? "Material o revisión de facultad cambió. Actualiza la consulta; conservamos el formulario."
              : "Registro rechazado. Revisa permisos, facultad y referencias; conservamos el formulario."
        );
      }
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }
  const disabled = readOnly || busy || uncertain || !fictitious;
  const decisionReason = busy
    ? "La consulta o el registro está en curso; espera el resultado."
    : !snapshot
      ? error
        ? "No se pudo consultar la facultad; actualiza la aceptación antes de decidir."
        : "Consulta la facultad y los antecedentes de esta versión."
      : readOnly
        ? "El rol o el estado de la evaluación permite solo consulta."
        : uncertain
          ? "Resultado incierto: no repitas el registro; consulta el historial."
          : own?.action === "revocar"
            ? "La facultad de esta persona está revocada. Las decisiones históricas siguen consultables."
            : !own
              ? "No hay una facultad otorgada a esta persona. Ser propietario o administrador no concede la facultad de decidir."
              : !fictitious
                ? "Falta declarar datos ficticios para la aceptación."
                : !choice || !rationale.trim() || !acta.trim()
                  ? "Selecciona una decisión y completa su fundamento y la referencia del acta ficticia."
                  : "Registra la decisión sobre esta versión exacta. El servidor valida la facultad y el material al registrar.";
  return (
    <section
      aria-label="Aceptación documental por organización"
      className="space-y-4 rounded border p-4"
    >
      <h3 ref={decisionHeading} tabIndex={-1} className="scroll-mt-80">
        Aceptación documental por organización
      </h3>
      <button
        type="button"
        className={documentNavigationButtonClass}
        onClick={() => focusDocumentSection(historyHeading.current)}
      >
        Ver decisiones registradas de esta versión
      </button>
      <p>
        Solo pruebas con datos ficticios. La organización decide mediante una persona facultada.
        Esta decisión no publica política global, no confirma ni activa EIPD.
      </p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {uncertain && (
        <p>Registro bloqueado tras resultado incierto; la consulta sigue disponible.</p>
      )}
      <button
        type="button"
        className={documentNavigationButtonClass}
        disabled={busy}
        onClick={() => void refresh()}
      >
        Actualizar aceptación de organización
      </button>
      <DocumentCapabilities
        object="Decisión sobre la versión de infancia consultada"
        actions={[
          {
            action: "Registrar decisión de la organización",
            state: !snapshot
              ? "pending"
              : !disabled &&
                  own?.action === "otorgar" &&
                  !!choice &&
                  !!rationale.trim() &&
                  !!acta.trim()
                ? "available"
                : "blocked",
            reason: decisionReason,
          },
          ...(onManageFunctions
            ? []
            : ([
                {
                  action: "Registrar facultad",
                  state: !snapshot
                    ? "pending"
                    : readOnly ||
                        busy ||
                        uncertain ||
                        !fictitious ||
                        !snapshot.state.may_designate ||
                        !target.trim() ||
                        !faculty.trim() ||
                        !evidence.trim() ||
                        (role === "encargado" && !party.trim())
                      ? "blocked"
                      : "available",
                  reason: !snapshot
                    ? "La capacidad de designar todavía no está comprobada."
                    : readOnly
                      ? "El rol o el estado de la evaluación permite solo consulta."
                      : busy || uncertain
                        ? "Espera un resultado confirmado antes de registrar."
                        : !snapshot.state.may_designate
                          ? "El servidor no informa permiso de administración de facultades para esta sesión."
                          : !fictitious
                            ? "Falta declarar datos ficticios."
                            : !target.trim() ||
                                !faculty.trim() ||
                                !evidence.trim() ||
                                (role === "encargado" && !party.trim())
                              ? "Completa la persona, las referencias de facultad y evidencia y, si actúa como encargado, el responsable mandante."
                              : "Permite registrar una designación explícita con sus referencias; no equivale a decidir ni autorizar el tratamiento.",
                },
              ] as DocumentCapability[])),
          {
            action: "Confirmar o activar EIPD",
            state: "soon",
            reason:
              "Acepta el documento es una decisión documental de prueba; no habilita confirmación ni activación.",
          },
        ]}
      />
      {snapshot && (
        <>
          {!onManageFunctions && (
            <p className="break-all">Persona de esta sesión de prueba: {snapshot.state.actor_id}</p>
          )}
          {!fictionShared && (
            <label>
              <input
                type="checkbox"
                checked={fictitious}
                disabled={readOnly || busy || uncertain}
                onChange={(e) => setFictitious(e.target.checked)}
              />{" "}
              Declaro datos ficticios para la aceptación
            </label>
          )}
          {guided && onManageFunctions && (
            <div className="space-y-2">
              <p>
                Quién puede decidir en nombre de la organización se administra en Mi organización →
                Facultades sobre los documentos, junto con las demás facultades. Allí se elige a la
                persona y se indica la calidad con que decide (Responsable o Encargado).
              </p>
              <button
                type="button"
                className={documentNavigationButtonClass}
                onClick={onManageFunctions}
              >
                Gestionar facultades de este expediente
              </button>
            </div>
          )}
          {guided && !onManageFunctions && (
            <button
              type="button"
              className={documentNavigationButtonClass}
              aria-expanded={facultyOpen}
              onClick={() => setFacultyOpen(!facultyOpen)}
            >
              Gestionar facultades de la organización
            </button>
          )}
          <div hidden={(guided && !facultyOpen) || !!onManageFunctions}>
            <form
              id={facultyFormId}
              onSubmit={(e) => {
                e.preventDefault();
                if (disabled || !snapshot.state.may_designate) return;
                void write("faculty");
              }}
            >
              <fieldset disabled={disabled || !snapshot.state.may_designate} className="space-y-3">
                <legend>Designación explícita de facultad</legend>
                <p>
                  Administración de la organización: registra la referencia que respalda la
                  designación. El rol owner/admin no equivale a una facultad para aceptar.
                </p>
                <label className="block">
                  Persona facultada (identificador de prueba)
                  <input
                    aria-label="Persona facultada (identificador de prueba)"
                    required
                    className="block w-full rounded border p-2"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  />
                </label>
                <label className="block">
                  Acción sobre la facultad
                  <select
                    aria-label="Acción sobre la facultad"
                    value={action}
                    onChange={(e) => setAction(e.target.value as Designation["action"])}
                  >
                    <option value="otorgar">Otorgar</option>
                    <option value="revocar">Revocar</option>
                  </select>
                </label>
                <label className="block">
                  Rol de la organización
                  <select
                    aria-label="Rol de la organización"
                    value={role}
                    onChange={(e) => setRole(e.target.value as Designation["organization_role"])}
                  >
                    <option value="responsable">Responsable</option>
                    <option value="encargado">Encargado</option>
                  </select>
                </label>
                <label className="block">
                  Responsable por cuya cuenta actúa
                  <input
                    aria-label="Responsable por cuya cuenta actúa"
                    required={role === "encargado"}
                    className="block w-full rounded border p-2"
                    value={party}
                    onChange={(e) => setParty(e.target.value)}
                  />
                </label>
                <label className="block">
                  Referencia de la facultad
                  <input
                    aria-label="Referencia de la facultad"
                    required
                    className="block w-full rounded border p-2"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                  />
                </label>
                <label className="block">
                  Evidencia de la facultad
                  <input
                    aria-label="Evidencia de la facultad"
                    required
                    className="block w-full rounded border p-2"
                    value={evidence}
                    onChange={(e) => setEvidence(e.target.value)}
                  />
                </label>
                <FooterAction
                  formId={facultyFormId}
                  barClassName={footerButton}
                  disabled={disabled || !snapshot.state.may_designate}
                >
                  Registrar facultad ficticia
                </FooterAction>
              </fieldset>
            </form>
          </div>
          <form
            id={decisionFormId}
            onSubmit={(e) => {
              e.preventDefault();
              if (disabled || own?.action !== "otorgar") return;
              void write("decision");
            }}
          >
            <fieldset disabled={disabled || own?.action !== "otorgar"} className="space-y-3">
              <legend>Decisión sobre el documento consultado</legend>
              <label className="block">
                {documentLabels.organizationDecision}
                <select
                  aria-label={documentLabels.organizationDecision}
                  value={choice}
                  required
                  aria-describedby={choiceHelpId}
                  onChange={(e) => setChoice(e.target.value as Acceptance["decision"])}
                >
                  {guided && <option value="">Selecciona una decisión</option>}
                  {Object.entries(labels).map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <p id={choiceHelpId} aria-live="polite" className="text-sm">
                {!choice
                  ? "Selecciona la posición que quieres registrar sobre este documento. Explica sus motivos y aporta la referencia del acta ficticia."
                  : choice === "requiere_cambios"
                    ? "Requiere cambios: la organización solicita ajustes antes de volver a considerar esta versión."
                    : choice === "rechaza"
                      ? "Rechaza el documento: deja constancia del desacuerdo de la organización con esta versión. No borra el historial."
                      : "Acepta el documento: registra exclusivamente una aceptación documental ficticia sobre esta resolución. No constituye aceptación jurídica real ni habilita EIPD."}
              </p>
              <label className="block">
                Fundamento de la decisión
                <textarea
                  aria-label="Fundamento de la decisión"
                  required
                  className="block w-full rounded border p-2"
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                />
              </label>
              <label className="block">
                Referencia del acta ficticia
                <input
                  aria-label="Referencia del acta ficticia"
                  required
                  className="block w-full rounded border p-2"
                  value={acta}
                  onChange={(e) => setActa(e.target.value)}
                />
              </label>
              <FooterAction
                formId={decisionFormId}
                barClassName={footerButton}
                disabled={disabled || own?.action !== "otorgar"}
              >
                Registrar decisión documental ficticia
              </FooterAction>
            </fieldset>
          </form>
          <h4 ref={historyHeading} tabIndex={-1} className="scroll-mt-80">
            Historial documental de esta versión
          </h4>
          {documentIdentity && (
            <p className="break-words">Documento de estas decisiones: {documentIdentity}</p>
          )}
          <p>
            Decisiones de la organización sobre el documento consultado. Son distintas de las
            revisiones documentales; esta lista no es una auditoría completa.
          </p>
          <button
            type="button"
            className={documentNavigationButtonClass}
            onClick={() => focusDocumentSection(decisionHeading.current)}
          >
            Volver a Decisión de la organización
          </button>
          <p>La coincidencia de material es orientativa y no es autorización jurídica.</p>
          {snapshot.events.length === 0 && <p>No hay decisiones de organización registradas.</p>}
          <ul>
            {snapshot.events.map((v) => (
              <li key={v.id} className="space-y-1 rounded border p-3">
                <p>Decisión de la organización: {labels[v.decision]}</p>
                <p>Fundamento de la decisión: {v.rationale}</p>
                <p>
                  Referencia del acta: <span>{v.evidence_reference}</span>
                </p>
                <p>
                  Material:{" "}
                  {v.material_status === "coincide"
                    ? "coincide"
                    : v.material_status === "obsoleto"
                      ? "obsoleto"
                      : "no disponible"}
                  . Facultad actual: {v.faculty_current ? "registrada" : "no disponible"}.
                </p>
                <p className="break-all">
                  Actor: {v.actor_id}. Fecha (UTC): {v.created_at}.
                </p>
                {v.material_status !== "coincide" && (
                  <p>
                    La asociación con el material actual{" "}
                    {v.material_status === "obsoleto" ? "cambió" : "no está disponible"}. Esta
                    decisión histórica se conserva; no acredita una decisión sobre el material
                    actual ni declara inválidas las demás versiones.
                  </p>
                )}
              </li>
            ))}
          </ul>
          <details>
            <summary className={documentDisclosureClass}>
              Historial de facultades del expediente
            </summary>
            <ul>
              {snapshot.state.authorities.map((v) => (
                <li key={v.id} className="break-all">
                  Revisión {v.revision}: {v.action}, {v.organization_role}, persona {v.actor_id}.{" "}
                  {v.faculty_reference}. {v.evidence_reference}.
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
