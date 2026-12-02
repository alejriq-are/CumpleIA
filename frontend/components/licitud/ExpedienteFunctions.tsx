"use client";
import { useCallback, useEffect, useState } from "react";
import { sessionToken } from "@/lib/auth/session";
import {
  applyGrant,
  functionDocs,
  functionKinds,
  holding,
  loadFunctions,
  subjectsOf,
  type Cell,
  type FunctionHistory,
  type Grant,
  type Outcome,
} from "@/lib/licitud/expediente-functions";
import {
  RecipientField,
  personLabel,
  useOrganizationMembers,
} from "@/components/organizacion/useOrganizationMembers";

const cellText: Record<Cell, string> = {
  vigente: "Vigente",
  vence: "Vigente",
  revocada: "Revocada",
  vencida: "Vencida",
  sin: "—",
};
const empty: Grant = {
  subject: "",
  action: "grant",
  review: true,
  decision: false,
  reason: "",
  reference: "",
  expires: "",
  compatibility: "",
};

// Funciones de este expediente (evaluación): quién revisa y quién decide en EIPD y en Base y
// fundamento. Quien administra la organización puede otorgar o revocar en ambos documentos con
// una sola acción. Las facultades no pasan a la evaluación siguiente.
export function ExpedienteFunctions({
  organizationId,
  treatmentId,
  assessmentId,
  canManage,
  onChanged,
}: {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  canManage: boolean;
  onChanged?: () => void;
}) {
  const members = useOrganizationMembers(organizationId, canManage);
  const [history, setHistory] = useState<FunctionHistory | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Grant>(empty);
  const [busy, setBusy] = useState(false);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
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
      setError(e instanceof Error ? e.message : "No se pudieron consultar las funciones.");
    }
  }, [scope]);
  useEffect(() => {
    void read();
  }, [read]);
  const subjects = history ? subjectsOf(history) : [];
  const needsCompat = form.action === "grant" && form.decision;
  const ready =
    !!form.subject.trim() &&
    (form.review || form.decision) &&
    !!form.reason.trim() &&
    !!form.reference.trim();
  return (
    <section aria-label="Funciones de este expediente" className="space-y-3">
      <h3 className="font-semibold">Funciones de este expediente</h3>
      <p className="text-sm">
        Quién puede revisar y quién puede decidir en nombre de la organización, por documento. Se
        otorgan de forma expresa y valen solo para esta evaluación. Esta vista no acredita
        cumplimiento.
      </p>
      {error && <p role="alert">{error}</p>}
      {history && subjects.length === 0 && (
        <p data-testid="functions-empty">Todavía no hay funciones otorgadas en este expediente.</p>
      )}
      {history && subjects.length > 0 && (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[64rem] table-fixed text-left text-sm"
            data-testid="functions-matrix"
          >
            <caption className="sr-only">Funciones por persona y documento</caption>
            <thead>
              <tr>
                <th scope="col" className="w-64 pr-3">
                  Persona
                </th>
                {functionDocs.flatMap((d) =>
                  functionKinds.map((k) => (
                    <th scope="col" key={`${d.key}:${k.key}`} className="pr-3 align-bottom">
                      {d.name} · {k.name}
                    </th>
                  ))
                )}
                <th scope="col" className="pr-3 align-bottom">
                  Infancia y adolescencia · Revisión
                </th>
                <th scope="col" className="pr-3 align-bottom">
                  Infancia y adolescencia · Decisión
                </th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((id) => (
                <tr key={id} className="border-t">
                  <th scope="row" className="break-words font-normal">
                    {personLabel(members, id)}
                  </th>
                  {functionDocs.flatMap((d) =>
                    functionKinds.map((k) => {
                      const h = holding(history[`${d.key}:${k.key}`], id);
                      return (
                        <td key={`${d.key}:${k.key}`}>
                          {cellText[h.state]}
                          {h.expires && <span className="block text-xs">hasta {h.expires}</span>}
                        </td>
                      );
                    })
                  )}
                  <td>
                    {history["infancia:review"]
                      ? cellText[holding(history["infancia:review"], id).state]
                      : "No disponible"}
                  </td>
                  <td>
                    {history["infancia:decision"]
                      ? cellText[holding(history["infancia:decision"], id).state]
                      : "No disponible"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {history && subjects.length > 0 && (
        <p className="text-sm" data-testid="functions-legend">
          «—»: sin facultad. «Vigente»: la tiene hoy. «Revocada» o «Vencida»: la tuvo y ya no. «No
          disponible»: no se pudo consultar esa columna; no significa que falte la facultad.
        </p>
      )}
      <p className="text-sm" data-testid="functions-child-note">
        Infancia y adolescencia tiene su propio circuito: su revisión se otorga aquí, con los demás
        documentos, y su facultad de decisión se otorga en el panel de aceptación de cada versión de
        infancia.
      </p>
      {canManage ? (
        <details>
          <summary>Otorgar o revocar funciones</summary>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!history || busy) return;
              setBusy(true);
              setOutcomes([]);
              void (async () => {
                try {
                  const result = await applyGrant(await scope(), history, {
                    ...form,
                    subject: form.subject.trim().toLowerCase(),
                    reason: form.reason.trim(),
                    reference: form.reference.trim(),
                    compatibility: form.compatibility.trim(),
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
              La misma actuación se registra en EIPD, en Base y fundamento y, la revisión, en
              Infancia. No puedes otorgarte una función a ti mismo, y quien registra una versión no
              decide sobre ella.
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
              <div role="group" aria-label="Funciones">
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
              <button type="submit" disabled={busy || !history || !ready}>
                Registrar en los documentos
              </button>
            </fieldset>
          </form>
          {outcomes.length > 0 && (
            <ul role="status" data-testid="functions-outcomes" className="mt-2 text-sm">
              {outcomes.map((o) => (
                <li key={o.label}>
                  {o.label}: {o.ok ? "registrada" : `no se registró (${o.message})`}
                </li>
              ))}
            </ul>
          )}
        </details>
      ) : (
        <p className="text-sm">
          Solo la propietaria o un administrador de la organización puede otorgar o revocar
          funciones.
        </p>
      )}
    </section>
  );
}
