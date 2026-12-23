"use client";
import { useCallback, useEffect, useState } from "react";
import { api, type MembershipEventOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import {
  applyGrant,
  functionDocs,
  functionKinds,
  holding,
  grantDocs,
  loadFunctions,
  registryRows,
  standingOf,
  subjectsOf,
  type Cell,
  type Faculty,
  type FunctionHistory,
  type Grant,
  type GrantDoc,
  type Outcome,
  type Standing,
} from "@/lib/licitud/expediente-functions";
import { stamp as stampOf } from "@/lib/organizacion/member-functions";
import {
  RecipientField,
  personLabel,
  useMembersVersion,
  useMemberLabels,
  useOrganizationMembers,
} from "@/components/organizacion/useOrganizationMembers";

const cellText: Record<Cell, string> = {
  vigente: "Vigente",
  vence: "Vigente",
  revocada: "Revocada",
  vencida: "Vencida",
  sin: "—",
};
const chipClass: Record<Cell, string> = {
  vigente: "bg-green-100 text-green-900",
  vence: "bg-green-100 text-green-900",
  revocada: "bg-red-100 text-red-900",
  vencida: "bg-slate-200 text-slate-900",
  sin: "text-slate-700",
};
// Columnas de la matriz, en el orden de trabajo: RAT, Base y fundamento, EIPD, Infancia y
// adolescencia. El RAT se otorga por actividad; los demás, por evaluación.
const matrixDocs: { key: GrantDoc; name: string }[] = [
  { key: "rat", name: "RAT" },
  { key: "base", name: "Base y fundamento" },
  { key: "eipd", name: "EIPD" },
  { key: "infancia", name: "Infancia y adolescencia" },
];
const allDocs: GrantDoc[] = grantDocs.map((d) => d.key);
const empty: Grant = {
  docs: allDocs,
  subject: "",
  action: "grant",
  review: true,
  decision: false,
  reason: "",
  reference: "",
  expires: "",
  compatibility: "",
  quality: "responsable",
  party: "",
};

// Facultades de este expediente (evaluación): quién revisa y quién decide en EIPD, en Base y
// fundamento y en Infancia y adolescencia. Quien administra la organización puede otorgar o
// revocar en los tres documentos con una sola acción. Las facultades no pasan a la evaluación
// siguiente.
export function ExpedienteFunctions({
  organizationId,
  treatmentId,
  assessmentId,
  canManage,
  onChanged,
  mode = "manage",
  manageHref,
}: {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  canManage: boolean;
  onChanged?: () => void;
  // «summary»: solo lectura (por ejemplo en el Resumen de la evaluación), con un enlace al lugar
  // donde se administran. «manage»: matriz, registro y panel para otorgar o revocar.
  mode?: "manage" | "summary";
  manageHref?: string;
}) {
  const members = useOrganizationMembers(organizationId, canManage);
  const personNames = useMemberLabels(organizationId, canManage);
  // Las bajas permiten nombrar a quien ya no pertenece; si no se puede consultar, se usa el
  // identificador, como antes.
  const [events, setEvents] = useState<MembershipEventOut[] | null>(null);
  const membersVersion = useMembersVersion();
  useEffect(() => {
    if (!canManage) return;
    let active = true;
    sessionToken()
      .then((token) => api.organizations.memberEvents(token, organizationId))
      .then((list) => active && setEvents(Array.isArray(list) ? list : null))
      .catch(() => active && setEvents(null));
    return () => {
      active = false;
    };
  }, [organizationId, canManage, membersVersion]);
  const [history, setHistory] = useState<FunctionHistory | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Grant>(empty);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"matriz" | "registro">("matriz");
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  // A quién y qué actuación corresponde el resultado mostrado (el formulario se reinicia).
  const [outcomeFor, setOutcomeFor] = useState<{ subject: string; action: Grant["action"] } | null>(
    null
  );
  const scope = useCallback(
    async () => ({ token: await sessionToken(), organizationId, treatmentId, assessmentId }),
    [organizationId, treatmentId, assessmentId]
  );
  const read = useCallback(async () => {
    try {
      setHistory(await loadFunctions(await scope()));
      setError("");
    } catch (e) {
      setHistory(null);
      setError(e instanceof Error ? e.message : "No se pudieron consultar las facultades.");
    }
  }, [scope]);
  useEffect(() => {
    void read();
  }, [read]);
  const subjects = history ? subjectsOf(history) : [];
  // «Inactiva» solo sustituye a «Vigente»: la facultad se conserva y no se crea ningún registro.
  const shownText = (state: Cell, standing: Standing | null) =>
    standing && !standing.active && (state === "vigente" || state === "vence")
      ? "Inactiva"
      : cellText[state];
  const chip = (state: Cell, standing: Standing | null) => {
    const label = shownText(state, standing);
    if (state === "sin") return label;
    const inactive = label === "Inactiva";
    return (
      <span
        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
          inactive ? "bg-amber-100 text-amber-900" : chipClass[state]
        }`}
      >
        {label}
      </span>
    );
  };
  const inactiveNote = (state: Cell, standing: Standing | null) =>
    standing && !standing.active && (state === "vigente" || state === "vence") ? (
      <span className="block text-xs">{standing.reason}</span>
    ) : null;
  const registry = history ? registryRows(history) : [];
  const who = (id: string) => {
    const standing = standingOf(personNames, events, id);
    return standing?.removedEmail
      ? `${standing.removedEmail} · ya no pertenece`
      : personLabel(personNames, id);
  };
  const needsCompat = form.action === "grant" && form.decision;
  const ready =
    !!form.subject.trim() &&
    (form.review || form.decision) &&
    !!form.reason.trim() &&
    !!form.reference.trim() &&
    (form.docs ?? allDocs).length > 0 &&
    (!form.decision ||
      !(form.docs ?? allDocs).includes("infancia") ||
      form.quality !== "encargado" ||
      !!form.party.trim());
  return (
    <section aria-label="Facultades de este expediente" className="space-y-3">
      <h3 className="font-semibold">Facultades de este expediente</h3>
      <p className="text-sm">
        Quién puede revisar y quién puede decidir en nombre de la organización, por documento. Se
        otorgan de forma expresa y valen solo para esta evaluación; las del RAT valen para la
        actividad de tratamiento. Esta vista no acredita cumplimiento.
      </p>
      {error && <p role="alert">{error}</p>}
      {history && subjects.length > 0 && (
        <div
          role="group"
          aria-label="Vista"
          className="inline-flex overflow-hidden rounded border border-slate-400"
        >
          {(["matriz", "registro"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`px-4 py-2 text-sm ${
                view === v ? "bg-blue-900 font-semibold text-white" : "bg-white text-slate-900"
              }`}
            >
              {v === "matriz" ? "Matriz" : "Registro"}
            </button>
          ))}
        </div>
      )}
      {history && subjects.length === 0 && (
        <p data-testid="functions-empty">Todavía no hay facultades otorgadas en este expediente.</p>
      )}
      {history && subjects.length > 0 && view === "registro" && (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[56rem] border-collapse text-left text-sm"
            data-testid="functions-registry"
          >
            <caption className="sr-only">Registro de facultades otorgadas y revocadas</caption>
            <thead className="bg-slate-200">
              <tr>
                {[
                  "Fecha",
                  "Persona",
                  "Documento",
                  "Facultad",
                  "Acto",
                  "Referencia",
                  "Vigencia",
                ].map((h) => (
                  <th scope="col" key={h} className="border-b p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {registry.map((r) => (
                <tr key={r.key} className="border-t">
                  <td className="p-2">{r.at ? stampOf(r.at) : "—"}</td>
                  <th scope="row" className="break-words p-2 font-normal">
                    {who(r.subject)}
                  </th>
                  <td className="p-2">{r.document}</td>
                  <td className="p-2">{r.kind}</td>
                  <td className="p-2">{r.action === "grant" ? "Otorgada" : "Revocada"}</td>
                  <td className="break-words p-2">{r.reference || "—"}</td>
                  <td className="p-2">{r.expires ? `hasta ${stampOf(r.expires)}` : "sin plazo"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm">
            Cada fila es un hecho registrado y no se edita: para cambiar algo se otorga o revoca de
            nuevo y queda otra fila.
          </p>
        </div>
      )}
      {history && subjects.length > 0 && view === "matriz" && (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[40rem] table-fixed border-collapse text-left text-sm"
            data-testid="functions-matrix"
          >
            <caption className="sr-only">Facultades por persona y documento</caption>
            <thead className="bg-slate-200">
              <tr>
                <th scope="col" className="w-64 p-2">
                  Nombre
                </th>
                {matrixDocs.map((d) => (
                  <th scope="col" key={d.key} className="p-2 align-bottom">
                    {d.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subjects.map((id) => {
                const standing = standingOf(personNames, events, id);
                return (
                  <tr key={id} className="border-t align-top">
                    <th scope="row" className="break-words p-2 font-normal">
                      {who(id)}
                    </th>
                    {matrixDocs.map((d) => {
                      const items = functionKinds.map((k) => {
                        const list = history[`${d.key}:${k.key}`] as Faculty[] | null;
                        return { kind: k.name, h: list ? holding(list, id) : null };
                      });
                      const given = items.filter((i) => !i.h || i.h.state !== "sin");
                      return (
                        <td key={d.key} className="space-y-1 p-2" data-doc={d.key}>
                          {given.length === 0
                            ? "N/A"
                            : given.map((i) => (
                                <div key={i.kind}>
                                  {i.kind}:{" "}
                                  {i.h ? (
                                    <>
                                      {chip(i.h.state, standing)}
                                      {inactiveNote(i.h.state, standing)}
                                      {i.h.expires && (
                                        <span className="block text-xs">hasta {i.h.expires}</span>
                                      )}
                                    </>
                                  ) : (
                                    "No disponible"
                                  )}
                                </div>
                              ))}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {history && subjects.length > 0 && view === "matriz" && (
        <p className="text-sm" data-testid="functions-legend">
          «N/A»: sin facultad. «Vigente»: la tiene hoy. «Revocada» o «Vencida»: la tuvo y ya no.
          «Inactiva»: la facultad se conserva, pero la persona hoy no tiene un rol que permita
          usarla; vuelve a estar vigente si recupera un rol de Editor o superior. «No disponible»:
          no se pudo consultar esa columna; no significa que falte la facultad.
        </p>
      )}
      <p className="text-sm" data-testid="functions-child-note">
        En Infancia y adolescencia la decisión se registra en el módulo de aceptación de la
        organización, y por eso pide además la calidad con que se decide (Responsable o Encargado).
        Esa calidad no es el rol de acceso de la persona.
      </p>
      {mode === "summary" ? (
        canManage && manageHref ? (
          <p className="text-sm">
            <a href={manageHref} className="font-semibold text-blue-800 underline">
              Administrar roles y facultades
            </a>{" "}
            en Mi organización → Facultades sobre los documentos.
          </p>
        ) : (
          <p className="text-sm">
            Solo la propietaria o un administrador de la organización puede otorgar o revocar
            facultades.
          </p>
        )
      ) : canManage ? (
        <details>
          <summary>Otorgar o revocar facultades</summary>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!history || busy) return;
              setBusy(true);
              setOutcomes([]);
              setOutcomeFor({ subject: form.subject.trim().toLowerCase(), action: form.action });
              void (async () => {
                try {
                  const result = await applyGrant(await scope(), history, {
                    ...form,
                    subject: form.subject.trim().toLowerCase(),
                    reason: form.reason.trim(),
                    reference: form.reference.trim(),
                    compatibility: form.compatibility.trim(),
                    party: form.party.trim(),
                  });
                  setOutcomes(result);
                  if (result.every((r) => r.ok)) setForm({ ...empty });
                  await read();
                  if (result.some((r) => r.ok)) onChanged?.();
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <p className="text-sm">
              La misma actuación se registra en los documentos que marques (por omisión, los cuatro:
              EIPD, Base y fundamento, Infancia y adolescencia y RAT). No puedes otorgarte una
              facultad a ti mismo, y quien registra una versión no decide sobre ella.
            </p>
            <fieldset disabled={busy || !history} className="min-w-0 space-y-2">
              <RecipientField
                members={members}
                value={form.subject}
                onChange={(id) => setForm({ ...form, subject: id })}
              />
              <label className="block">
                Actuación
                <select
                  value={form.action}
                  onChange={(e) => setForm({ ...form, action: e.target.value as Grant["action"] })}
                >
                  <option value="grant">Otorgar</option>
                  <option value="revoke">Revocar</option>
                </select>
              </label>
              <div role="group" aria-label="Documentos" className="space-x-4">
                {grantDocs.map((d) => (
                  <label key={d.key}>
                    <input
                      type="checkbox"
                      checked={(form.docs ?? allDocs).includes(d.key)}
                      onChange={(e) => {
                        const now = form.docs ?? allDocs;
                        setForm({
                          ...form,
                          docs: e.target.checked
                            ? allDocs.filter((k) => k === d.key || now.includes(k))
                            : now.filter((k) => k !== d.key),
                        });
                      }}
                    />{" "}
                    {d.name}
                  </label>
                ))}
              </div>
              <div role="group" aria-label="Facultades">
                <label className="mr-4">
                  <input
                    type="checkbox"
                    checked={form.review}
                    onChange={(e) => setForm({ ...form, review: e.target.checked })}
                  />{" "}
                  Revisión
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.decision}
                    onChange={(e) => setForm({ ...form, decision: e.target.checked })}
                  />{" "}
                  Decisión
                </label>
              </div>
              <label className="block">
                Motivo
                <textarea
                  required
                  maxLength={4000}
                  className="block w-full rounded border p-2"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </label>
              <label className="block">
                Referencia de respaldo
                <input
                  required
                  maxLength={1000}
                  className="block w-full rounded border p-2"
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                />
              </label>
              <label className="block">
                Vencimiento opcional (hora local)
                <input
                  type="datetime-local"
                  disabled={form.action === "revoke"}
                  value={form.expires}
                  onChange={(e) => setForm({ ...form, expires: e.target.value })}
                />
              </label>
              {form.decision && (form.docs ?? allDocs).includes("infancia") && (
                <fieldset className="min-w-0 space-y-2 rounded border p-3">
                  <legend className="text-sm font-semibold">
                    Calidad con que decide en Infancia y adolescencia
                  </legend>
                  <p className="text-sm">
                    No es el rol de acceso de la persona: indica si decide como responsable o como
                    encargado del tratamiento. Esta decisión de Infancia se registra con datos
                    ficticios mientras el entorno sea de pruebas.
                  </p>
                  <label className="block">
                    Calidad con que decide
                    <select
                      value={form.quality}
                      onChange={(e) =>
                        setForm({ ...form, quality: e.target.value as Grant["quality"] })
                      }
                    >
                      <option value="responsable">Responsable</option>
                      <option value="encargado">Encargado</option>
                    </select>
                  </label>
                  {form.quality === "encargado" && (
                    <label className="block">
                      Responsable por cuya cuenta actúa
                      <input
                        required
                        maxLength={1000}
                        className="block w-full rounded border p-2"
                        value={form.party}
                        onChange={(e) => setForm({ ...form, party: e.target.value })}
                      />
                    </label>
                  )}
                  {form.action === "revoke" && (
                    <p className="text-sm">
                      Al revocar, indica la misma calidad con que se otorgó.
                    </p>
                  )}
                </fieldset>
              )}
              {needsCompat && (
                <label className="block">
                  Razón de compatibilidad (solo si la misma persona también revisa)
                  <textarea
                    maxLength={4000}
                    className="block w-full rounded border p-2"
                    value={form.compatibility}
                    onChange={(e) => setForm({ ...form, compatibility: e.target.value })}
                  />
                </label>
              )}
              <button
                type="submit"
                disabled={busy || !history || !ready}
                className="rounded border border-blue-700 bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-600"
              >
                Registrar en los documentos
              </button>
            </fieldset>
          </form>
          {outcomes.length > 0 && (
            <div role="status" className="mt-2 text-sm">
              {outcomeFor && (
                <p className="font-semibold" data-testid="functions-outcomes-for">
                  Resultado de {outcomeFor.action === "grant" ? "otorgar" : "revocar"} a{" "}
                  {personLabel(personNames, outcomeFor.subject)}:
                </p>
              )}
              <ul data-testid="functions-outcomes">
                {outcomes.map((o) => (
                  <li key={o.label}>
                    {o.label}: {o.ok ? "registrada" : `no se registró (${o.message})`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>
      ) : (
        <p className="text-sm">
          Solo la propietaria o un administrador de la organización puede otorgar o revocar
          facultades.
        </p>
      )}
    </section>
  );
}
