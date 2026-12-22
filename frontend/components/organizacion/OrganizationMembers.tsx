"use client";
import { useCallback, useEffect, useState } from "react";
import {
  api,
  ApiError,
  type InvitationCreated,
  type InvitationOut,
  type MemberDirectoryOut,
  type MemberFunctionOut,
  type MembershipEventOut,
  type OrganizationMemberOut,
} from "@/lib/api/client";
import {
  documentNames,
  functionNames,
  groupByAssessment,
  openExpedienteHref,
  qualityNames,
  registeredText,
  shownState,
  summarize,
  summaryText,
} from "@/lib/organizacion/member-functions";
import { invitationLink } from "@/lib/invitations/pending";
import { announceMembersChanged } from "@/lib/organizacion/members-changed";
import { sessionToken } from "@/lib/auth/session";
import { roleNames } from "@/components/navigation/SessionIdentity";

// Personas de la organización y su rol. El Propietario gestiona a todas las personas menos a sí
// mismo; el Administrador gestiona solo Editores y Lectores. Revisar y decidir son facultades
// distintas del rol y se otorgan por expediente; aquí solo se explican y se resumen (solo lectura).
const roleHelp: Record<string, string> = {
  owner: "Gestiona la organización y las personas; otorga facultades.",
  admin: "Gestiona la organización y las personas; otorga facultades.",
  editor: "Edita contenido y registra versiones de documentos.",
  viewer: "Solo consulta.",
};
const errorMessages: Record<string, string> = {
  autogestion_no_permitida: "No puedes cambiar ni quitar tu propio rol.",
  jerarquia_roles: "Un Administrador solo gestiona Editores y Lectores.",
  ultimo_propietario: "La organización debe conservar al menos un Propietario.",
  propiedad_no_transferible: "El rol de Propietario no se asigna desde aquí.",
  sin_facultad_miembros: "No tienes permiso para administrar personas.",
  miembro_no_encontrado: "La persona ya no pertenece a esta organización.",
};

function problem(e: unknown) {
  if (e instanceof ApiError) {
    const detail = e.detail as { code?: string; message?: string } | undefined;
    if (detail?.code && errorMessages[detail.code]) return errorMessages[detail.code];
    if (detail?.message) return detail.message;
    if (e.status === 403) return errorMessages.sin_facultad_miembros;
  }
  return "No se pudo completar el cambio. Intenta de nuevo.";
}

// Qué roles puede asignar quien administra. Nunca «owner»: la propiedad no se transfiere aquí.
function assignable(actorRole: string | undefined) {
  return actorRole === "owner" ? ["admin", "editor", "viewer"] : ["editor", "viewer"];
}
function canManage(actorRole: string | undefined, targetRole: string) {
  if (actorRole === "owner") return true;
  return actorRole === "admin" && (targetRole === "editor" || targetRole === "viewer");
}

function when(iso: string) {
  return new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
}

export function OrganizationMembers({
  organizationId,
  canView,
  currentProfileId,
  currentRole,
}: {
  organizationId: string;
  canView: boolean;
  currentProfileId?: string;
  currentRole?: string;
}) {
  const [people, setPeople] = useState<OrganizationMemberOut[] | null>(null);
  const [events, setEvents] = useState<MembershipEventOut[] | null>(null);
  // null: no se pudo consultar; no se afirma nada sobre las facultades de nadie.
  const [functions, setFunctions] = useState<MemberFunctionOut[] | null>(null);
  // Quien no administra ve solo el directorio (sin correo): nombre, rol, cargo y área.
  const [directory, setDirectory] = useState<MemberDirectoryOut[] | null>(null);
  const [editing, setEditing] = useState<{
    id: string;
    display_name: string;
    job_title: string;
    area: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myName, setMyName] = useState<string | null>(null);
  const [myNameSaved, setMyNameSaved] = useState<string | null>(null);
  const [myNameBusy, setMyNameBusy] = useState(false);
  const [myNameFeedback, setMyNameFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<InvitationOut[] | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [inviteJobTitle, setInviteJobTitle] = useState("");
  const [inviteArea, setInviteArea] = useState("");
  const [created, setCreated] = useState<InvitationCreated | null>(null);
  const [copied, setCopied] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedback, setFeedback] = useState<{
    id: string;
    ok: boolean;
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    const token = await sessionToken();
    const [list, history, invites, assigned] = await Promise.all([
      api.organizations.members(token, organizationId),
      api.organizations.memberEvents(token, organizationId).catch(() => []),
      api.organizations.invitations(token, organizationId).catch(() => []),
      api.organizations.memberFunctions(token, organizationId).catch(() => null),
    ]);
    setFunctions(Array.isArray(assigned) ? assigned : null);
    setPeople(Array.isArray(list) ? list : []);
    setEvents(Array.isArray(history) ? history : []);
    setInvitations(Array.isArray(invites) ? invites : []);
  }, [organizationId]);

  useEffect(() => {
    if (canView) return;
    let active = true;
    sessionToken()
      .then((token) => api.organizations.memberDirectory(token, organizationId))
      .then((list) => active && setDirectory(Array.isArray(list) ? list : []))
      .catch(() => active && setError("No se pudo consultar la lista de personas."));
    return () => {
      active = false;
    };
  }, [organizationId, canView]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    setPeople(null);
    setEvents(null);
    setError(null);
    load().catch(() => active && setError("No se pudo consultar la lista de personas."));
    return () => {
      active = false;
    };
  }, [load, canView]);

  async function act(person: OrganizationMemberOut, run: (token: string) => Promise<string>) {
    setBusy(person.profile_id);
    setFeedback(null);
    setInviteFeedback(null);
    try {
      const token = await sessionToken();
      const text = await run(token);
      await load();
      announceMembersChanged();
      setConfirming(null);
      setFeedback({ id: person.profile_id, ok: true, text });
    } catch (e) {
      setFeedback({ id: person.profile_id, ok: false, text: problem(e) });
    } finally {
      setBusy(null);
    }
  }

  const nameOf = (p: OrganizationMemberOut) => p.full_name || p.email;
  // Mi nombre (cuenta): lo edita cada persona; sirve para todas sus organizaciones.
  const mineRow = people?.find((p) => p.profile_id === currentProfileId);
  const mineDir = directory?.find((p) => p.profile_id === currentProfileId);
  const myCurrent = (mineRow?.full_name ?? mineDir?.full_name) || "";
  async function saveMyName(e: React.FormEvent) {
    e.preventDefault();
    const value = (myName ?? myCurrent).trim().replace(/\s+/g, " ");
    setMyNameBusy(true);
    setMyNameFeedback(null);
    try {
      const token = await sessionToken();
      await api.me.updateName(token, value || null);
      setMyNameSaved(value);
      if (canView) await load();
      else setDirectory(await api.organizations.memberDirectory(token, organizationId));
      announceMembersChanged();
      setMyName(null);
      setMyNameFeedback({ ok: true, text: "Tu nombre se guardó." });
    } catch (err) {
      setMyNameFeedback({ ok: false, text: problem(err) });
    } finally {
      setMyNameBusy(false);
    }
  }
  const myNameForm = currentProfileId && (
    <form onSubmit={saveMyName} className="space-y-1 rounded border p-3" data-testid="my-name">
      <label className="block text-sm font-medium">
        Mi nombre
        <input
          className="mt-1 block w-full max-w-md rounded border bg-white px-2 py-1.5 font-normal"
          maxLength={120}
          value={myName ?? myCurrent}
          onChange={(e) => setMyName(e.target.value)}
          placeholder="Nombre y apellido"
        />
      </label>
      <p className="text-xs text-slate-700">
        Es el nombre de tu cuenta y lo ven las demás personas de la organización.
      </p>
      <button
        type="submit"
        className="rounded border px-3 py-1 text-sm"
        disabled={myNameBusy || (myName ?? myCurrent).trim() === myCurrent}
      >
        Guardar mi nombre
      </button>
      {myNameFeedback && (
        <p
          role={myNameFeedback.ok ? "status" : "alert"}
          data-testid={myNameFeedback.ok ? "my-name-ok" : "my-name-error"}
          className="text-sm"
        >
          {myNameFeedback.text}
        </p>
      )}
      {myNameSaved !== null && myNameSaved !== myCurrent && myNameFeedback?.ok && (
        <p className="text-sm" data-testid="my-name-note">
          Tu organización te muestra como «{myCurrent || "sin nombre"}»; el nombre de tu cuenta
          quedó guardado.
        </p>
      )}
    </form>
  );

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setInviteBusy(true);
    setFeedback(null);
    setInviteFeedback(null);
    setCreated(null);
    setCopied(false);
    try {
      const token = await sessionToken();
      const made = await api.organizations.invite(token, organizationId, {
        email: inviteEmail,
        role: inviteRole,
        job_title: inviteJobTitle.trim() || null,
        area: inviteArea.trim() || null,
      });
      await load();
      setCreated(made);
      setInviteEmail("");
      setInviteJobTitle("");
      setInviteArea("");
    } catch (err) {
      setInviteFeedback({ ok: false, text: problem(err) });
    } finally {
      setInviteBusy(false);
    }
  }
  async function copyLink(code: string) {
    try {
      await navigator.clipboard.writeText(invitationLink(window.location.origin, code));
      setCopied(true);
    } catch {
      setInviteFeedback({
        ok: false,
        text: "No se pudo copiar. Selecciona el enlace y cópialo a mano.",
      });
    }
  }
  async function cancelInvitation(inv: InvitationOut) {
    setInviteBusy(true);
    setFeedback(null);
    setInviteFeedback(null);
    try {
      const token = await sessionToken();
      await api.organizations.cancelInvitation(token, organizationId, inv.id);
      await load();
      if (created?.id === inv.id) setCreated(null);
      setInviteFeedback({ ok: true, text: `Invitación a ${inv.email} cancelada.` });
    } catch (err) {
      setInviteFeedback({ ok: false, text: problem(err) });
    } finally {
      setInviteBusy(false);
    }
  }
  const pending = (invitations ?? []).filter((i) => i.state === "pending");
  const past = (invitations ?? []).filter((i) => i.state !== "pending");
  const invitableRoles =
    currentRole === "owner" ? ["admin", "editor", "viewer"] : ["editor", "viewer"];
  const stateNames: Record<string, string> = {
    expired: "Caducada",
    accepted: "Aceptada",
    cancelled: "Cancelada",
  };

  return (
    <section aria-label="Personas y roles" className="space-y-3">
      {!canView ? (
        error ? (
          <p role="alert" className="text-sm">
            {error}
          </p>
        ) : !directory ? (
          <p className="text-sm">Cargando personas…</p>
        ) : (
          <>
            {myNameForm}
            <p className="text-sm">
              Estas son las personas de la organización y su rol. El correo y la administración de
              personas los ve solo quien administra la organización.
            </p>
            <div className="overflow-x-auto">
              <table
                className="w-full min-w-[40rem] border-collapse text-left text-sm"
                data-testid="members-directory"
              >
                <caption className="sr-only">Personas de la organización</caption>
                <thead className="bg-slate-200">
                  <tr>
                    <th scope="col" className="p-2">
                      Nombre
                    </th>
                    <th scope="col" className="p-2">
                      Cargo
                    </th>
                    <th scope="col" className="p-2">
                      Área
                    </th>
                    <th scope="col" className="p-2">
                      Rol
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {directory.map((p) => (
                    <tr key={p.profile_id} className="border-t">
                      <th scope="row" className="p-2 font-medium">
                        {p.full_name || "Persona sin nombre registrado"}
                        {p.profile_id === currentProfileId && " (tú)"}
                      </th>
                      <td className="p-2">{p.job_title ?? "—"}</td>
                      <td className="p-2">{p.area ?? "—"}</td>
                      <td className="p-2">{roleNames[p.role] ?? "Rol no identificado"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      ) : error ? (
        <p role="alert" className="text-sm">
          {error}
        </p>
      ) : !people ? (
        <p className="text-sm">Cargando personas…</p>
      ) : (
        <>
          <p className="text-sm">
            El rol define qué puede hacer cada persona. Revisar y decidir son facultades aparte: se
            otorgan por expediente y documento en la pestaña «Facultades sobre los documentos», y el
            rol por sí solo no las incluye.
            {currentRole === "admin" &&
              " Como Administrador puedes cambiar el rol de Editores y Lectores; los demás roles los gestiona el Propietario."}
          </p>
          {functions === null && (
            <p className="text-sm" data-testid="functions-unavailable">
              No se pudieron consultar las facultades de cada persona en los expedientes.
            </p>
          )}
          {myNameForm}
          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[58rem] border-collapse text-left text-sm"
              data-testid="members-list"
            >
              <caption className="sr-only">
                Personas de la organización, con su rol, cargo y área
              </caption>
              <thead className="bg-slate-200">
                <tr>
                  <th scope="col" className="p-2">
                    Nombre
                  </th>
                  <th scope="col" className="p-2">
                    Correo
                  </th>
                  <th scope="col" className="min-w-[10rem] p-2">
                    Cargo
                  </th>
                  <th scope="col" className="min-w-[10rem] p-2">
                    Área
                  </th>
                  <th scope="col" className="p-2">
                    Rol
                  </th>
                  <th scope="col" className="min-w-[11rem] p-2">
                    Acciones
                  </th>
                </tr>
              </thead>
              {people.map((p) => {
                const self = p.profile_id === currentProfileId;
                const manageable = !self && canManage(currentRole, p.role);
                // Cargo y área: el Propietario edita los de cualquiera; el Administrador, los
                // suyos y los de Editores y Lectores.
                const detailsEditable = self ? true : canManage(currentRole, p.role);
                const working = busy === p.profile_id;
                const mine = functions?.filter((f) => f.profile_id === p.profile_id) ?? null;
                const mineNow = mine ? summarize(mine) : null;
                const shown = feedback?.id === p.profile_id ? feedback : null;
                const editingHere = editing?.id === p.profile_id ? editing : null;
                return (
                  <tbody
                    key={p.profile_id}
                    data-member={p.profile_id}
                    className="border-t align-top"
                  >
                    <tr>
                      <th scope="row" className="break-words p-2 font-medium">
                        {nameOf(p)}
                        {self && " (tú)"}
                        {editingHere && !self && (
                          <input
                            aria-label={`Nombre de ${nameOf(p)}`}
                            maxLength={120}
                            placeholder="Nombre en la organización"
                            className="mt-1 block w-full min-w-[9rem] rounded border bg-white px-2 py-1.5 font-normal"
                            value={editingHere.display_name}
                            onChange={(e) =>
                              setEditing({ ...editingHere, display_name: e.target.value })
                            }
                          />
                        )}
                      </th>
                      <td className="break-words p-2">{p.email}</td>
                      <td className="p-2">
                        {editingHere ? (
                          <input
                            aria-label={`Cargo de ${nameOf(p)}`}
                            maxLength={120}
                            className="w-full min-w-[9rem] rounded border bg-white px-2 py-1.5"
                            value={editingHere.job_title}
                            onChange={(e) =>
                              setEditing({ ...editingHere, job_title: e.target.value })
                            }
                          />
                        ) : (
                          (p.job_title ?? "—")
                        )}
                      </td>
                      <td className="p-2">
                        {editingHere ? (
                          <input
                            aria-label={`Área de ${nameOf(p)}`}
                            maxLength={120}
                            className="w-full min-w-[9rem] rounded border bg-white px-2 py-1.5"
                            value={editingHere.area}
                            onChange={(e) => setEditing({ ...editingHere, area: e.target.value })}
                          />
                        ) : (
                          (p.area ?? "—")
                        )}
                      </td>
                      <td className="p-2">
                        <p className="font-medium">{roleNames[p.role] ?? "Rol no identificado"}</p>
                        {roleHelp[p.role] && (
                          <p className="text-xs text-slate-700">{roleHelp[p.role]}</p>
                        )}
                        {manageable && (
                          <div className="mt-1">
                            <label className="text-sm">
                              <span className="sr-only">Cambiar rol de {nameOf(p)}</span>
                              <select
                                className="rounded border p-1"
                                value={p.role}
                                disabled={working}
                                aria-label={`Rol de ${nameOf(p)}`}
                                onChange={(e) => {
                                  const role = e.target.value;
                                  if (role === p.role) return;
                                  void act(p, async (token) => {
                                    await api.organizations.changeMemberRole(
                                      token,
                                      organizationId,
                                      p.profile_id,
                                      role
                                    );
                                    const base = `${nameOf(p)} ahora es ${roleNames[role] ?? role}.`;
                                    if (role !== "viewer") return base;
                                    if (!mineNow)
                                      return `${base} Si tenía facultades de revisar o decidir, quedan inactivas mientras sea Lector.`;
                                    return mineNow.current > 0
                                      ? `${base} Tenía ${summaryText(mineNow)}; quedan inactivas mientras sea Lector.`
                                      : base;
                                  });
                                }}
                              >
                                {["owner", "admin", "editor", "viewer"]
                                  .filter(
                                    (r) => r === p.role || assignable(currentRole).includes(r)
                                  )
                                  .map((r) => (
                                    <option
                                      key={r}
                                      value={r}
                                      disabled={!assignable(currentRole).includes(r)}
                                    >
                                      {roleNames[r] ?? r}
                                    </option>
                                  ))}
                              </select>
                            </label>
                          </div>
                        )}
                      </td>
                      <td className="min-w-[11rem] space-y-2 p-2">
                        {detailsEditable &&
                          (editingHere ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                className="rounded border border-blue-700 bg-blue-700 px-3 py-1 text-sm font-medium text-white"
                                disabled={working}
                                onClick={() =>
                                  void act(p, async (token) => {
                                    await api.organizations.updateMemberDetails(
                                      token,
                                      organizationId,
                                      p.profile_id,
                                      {
                                        job_title: editingHere.job_title.trim() || null,
                                        area: editingHere.area.trim() || null,
                                        // El nombre propio se cambia en «Mi nombre».
                                        ...(self
                                          ? {}
                                          : {
                                              display_name: editingHere.display_name.trim() || null,
                                            }),
                                      }
                                    );
                                    setEditing(null);
                                    return `Datos de ${nameOf(p)} guardados.`;
                                  })
                                }
                              >
                                Guardar cargo y área
                              </button>
                              <button
                                type="button"
                                className="rounded border px-3 py-1 text-sm"
                                onClick={() => setEditing(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Editar cargo y área de ${nameOf(p)}`}
                              className="whitespace-nowrap rounded border px-3 py-1 text-sm"
                              onClick={() => {
                                setFeedback(null);
                                setEditing({
                                  id: p.profile_id,
                                  display_name: p.display_name ?? "",
                                  job_title: p.job_title ?? "",
                                  area: p.area ?? "",
                                });
                              }}
                            >
                              Editar cargo y área
                            </button>
                          ))}
                        {manageable && (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {confirming === p.profile_id ? (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Confirmar: quitar a ${nameOf(p)}`}
                                  className="whitespace-nowrap rounded border border-red-700 px-3 py-1 text-sm font-medium text-red-800"
                                  disabled={working}
                                  onClick={() =>
                                    void act(p, async (token) => {
                                      await api.organizations.removeMember(
                                        token,
                                        organizationId,
                                        p.profile_id
                                      );
                                      return `${nameOf(p)} ya no pertenece a la organización.`;
                                    })
                                  }
                                >
                                  Confirmar: quitar
                                </button>
                                <button
                                  type="button"
                                  className="rounded border px-3 py-1 text-sm"
                                  onClick={() => setConfirming(null)}
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Quitar a ${nameOf(p)}`}
                                className="whitespace-nowrap rounded border px-3 py-1 text-sm"
                                disabled={working}
                                onClick={() => {
                                  setFeedback(null);
                                  setConfirming(p.profile_id);
                                }}
                              >
                                Quitar de la organización
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                    {(mine || confirming === p.profile_id || shown) && (
                      <tr>
                        <td colSpan={6} className="space-y-2 p-2 pt-0">
                          {mine && (
                            <details data-testid="member-functions">
                              <summary className="cursor-pointer text-sm">
                                Facultades en expedientes ·{" "}
                                {mineNow && mineNow.current > 0
                                  ? summaryText(mineNow)
                                  : mine.length > 0
                                    ? "sin facultades vigentes"
                                    : "ninguna"}
                              </summary>
                              {mine.length === 0 ? (
                                <p className="mt-1 text-sm">
                                  No tiene facultades de revisar ni de decidir en ningún expediente.
                                </p>
                              ) : (
                                <ol className="mt-1 list-decimal space-y-2 pl-5 text-sm">
                                  {groupByAssessment(mine).map((group) => (
                                    <li key={group[0].assessment_id}>
                                      <p>
                                        <span className="font-medium">
                                          {group[0].treatment_name}
                                        </span>
                                        {` · Evaluación n.º ${group[0].assessment_version} · `}
                                        <a
                                          className="underline"
                                          href={openExpedienteHref(group[0], organizationId)}
                                          aria-label={`Abrir expediente de ${group[0].treatment_name}, evaluación n.º ${group[0].assessment_version}`}
                                        >
                                          Abrir expediente
                                        </a>
                                      </p>
                                      <ol className="ml-4 list-decimal pl-4">
                                        {group.map((f) => (
                                          <li key={`${f.document}-${f.function}`}>
                                            {documentNames[f.document]} ·{" "}
                                            {functionNames[f.function]}: {shownState(f, p.role)}
                                            {f.document === "infancia" &&
                                              f.function === "decision" &&
                                              f.quality &&
                                              ` (calidad: ${qualityNames[f.quality]})`}
                                            {` · ${registeredText(f)}`}
                                          </li>
                                        ))}
                                      </ol>
                                    </li>
                                  ))}
                                </ol>
                              )}
                            </details>
                          )}
                          {confirming === p.profile_id && (
                            <p className="text-sm">
                              Quitar a una persona le retira el acceso a la organización. Su cuenta
                              y lo que ya registró se conservan, y las facultades de revisar o
                              decidir que tenga quedarán inactivas.
                              {mineNow && mineNow.current > 0 && (
                                <>
                                  {" "}
                                  <strong data-testid="remove-functions-count">
                                    Hoy tiene {summaryText(mineNow)}.
                                  </strong>
                                </>
                              )}
                            </p>
                          )}
                          {shown && (
                            <p
                              role={shown.ok ? "status" : "alert"}
                              data-testid={shown.ok ? "member-ok" : "member-error"}
                              className={`rounded p-2 text-sm ${
                                shown.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"
                              }`}
                            >
                              {shown.text}
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                );
              })}
            </table>
          </div>
          {feedback && !people.some((p) => p.profile_id === feedback.id) && (
            <p
              role="status"
              data-testid="member-ok"
              className="rounded bg-green-50 p-2 text-sm text-green-900"
            >
              {feedback.text}
            </p>
          )}
          <section aria-label="Invitar persona" className="space-y-2 rounded border p-3">
            <h4 className="font-semibold">Invitar persona</h4>
            <p className="text-sm">
              Escribe el correo y elige el rol; el cargo y el área son opcionales y se aplican a la
              persona cuando acepta. Se crea un enlace de un solo uso que vence en 7 días; envíaselo
              tú a la persona, porque la aplicación no envía correos. Debe ingresar con ese mismo
              correo.
            </p>
            <form onSubmit={(e) => void invite(e)} className="flex flex-wrap items-end gap-2">
              <label className="text-sm">
                <span className="block">Correo de la persona</span>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="rounded border p-1"
                />
              </label>
              <label className="text-sm">
                <span className="block">Rol</span>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="rounded border p-1"
                >
                  {invitableRoles.map((r) => (
                    <option key={r} value={r}>
                      {roleNames[r] ?? r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="block">Cargo (opcional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={inviteJobTitle}
                  onChange={(e) => setInviteJobTitle(e.target.value)}
                  className="min-w-[9rem] rounded border p-1"
                />
              </label>
              <label className="text-sm">
                <span className="block">Área (opcional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={inviteArea}
                  onChange={(e) => setInviteArea(e.target.value)}
                  className="min-w-[9rem] rounded border p-1"
                />
              </label>
              <button
                type="submit"
                disabled={inviteBusy}
                className="rounded border px-3 py-1 text-sm font-medium"
              >
                Crear invitación
              </button>
            </form>
            {created && (
              <div
                className="space-y-1 rounded bg-green-50 p-2 text-sm text-green-900"
                role="status"
                data-testid="invitation-created"
              >
                <p>
                  Invitación creada para {created.email} como{" "}
                  {roleNames[created.role] ?? created.role}. Vence el {when(created.expires_at)}{" "}
                  Este enlace se muestra una sola vez; cópialo ahora y envíaselo.
                </p>
                <p className="break-all font-mono" data-testid="invitation-link">
                  {invitationLink(window.location.origin, created.code)}
                </p>
                <button
                  type="button"
                  className="rounded border border-green-800 px-3 py-1 font-medium"
                  onClick={() => void copyLink(created.code)}
                >
                  Copiar enlace
                </button>
                {copied && <span className="ml-2">Enlace copiado.</span>}
              </div>
            )}
            {inviteFeedback && (
              <p
                role={inviteFeedback.ok ? "status" : "alert"}
                data-testid={inviteFeedback.ok ? "invite-ok" : "invite-error"}
                className={`rounded p-2 text-sm ${
                  inviteFeedback.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"
                }`}
              >
                {inviteFeedback.text}
              </p>
            )}
            <h4 className="pt-2 font-semibold">Invitaciones pendientes</h4>
            {pending.length === 0 ? (
              <p className="text-sm">No hay invitaciones pendientes.</p>
            ) : (
              <ul className="divide-y text-sm" data-testid="invitations-pending">
                {pending.map((inv) => (
                  <li key={inv.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span>
                      {inv.email} · {roleNames[inv.role] ?? inv.role}
                      {inv.job_title ? ` · Cargo: ${inv.job_title}` : ""}
                      {inv.area ? ` · Área: ${inv.area}` : ""} · invitó {inv.created_by_email} ·
                      vence el {when(inv.expires_at)}
                    </span>
                    {(currentRole === "owner" || inv.role !== "admin") && (
                      <button
                        type="button"
                        disabled={inviteBusy}
                        className="rounded border px-2 py-1"
                        onClick={() => void cancelInvitation(inv)}
                      >
                        Cancelar invitación a {inv.email}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {past.length > 0 && (
              <details data-testid="invitations-past">
                <summary className="cursor-pointer text-sm font-medium">
                  Invitaciones anteriores
                </summary>
                <ul className="mt-2 space-y-1 text-sm">
                  {past.map((inv) => (
                    <li key={inv.id}>
                      {inv.email} · {roleNames[inv.role] ?? inv.role} ·{" "}
                      {stateNames[inv.state] ?? inv.state} ·{" "}
                      {when(inv.resolved_at ?? inv.expires_at)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
          <details className="rounded border p-3" data-testid="member-history">
            <summary className="cursor-pointer text-sm font-medium">
              Historial de cambios de personas
            </summary>
            {events && events.length > 0 ? (
              <ul className="mt-2 space-y-1 text-sm">
                {events.map((ev) => (
                  <li key={ev.id}>
                    {when(ev.created_at)} · {eventPerson(ev.actor_name, ev.actor_email)}{" "}
                    {ev.action === "removed"
                      ? `quitó a ${eventPerson(ev.target_name, ev.target_email)} (era ${roleNames[ev.role_before] ?? ev.role_before}).`
                      : ev.action === "details_changed"
                        ? `cambió de ${eventPerson(ev.target_name, ev.target_email)}: ${detailChanges(ev)}.`
                        : `cambió a ${eventPerson(ev.target_name, ev.target_email)} de ${roleNames[ev.role_before] ?? ev.role_before} a ${roleNames[ev.role_after ?? ""] ?? ev.role_after}.`}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm">
                Aún no hay cambios de roles, de datos de personas ni bajas.
              </p>
            )}
          </details>
        </>
      )}
    </section>
  );
}

const detailLabels: Record<string, string> = {
  display_name: "Nombre",
  job_title: "Cargo",
  area: "Área",
};

// «Cargo: "Analista" → "Jefa"; Área: (vacío) → "TI"»
function detailChanges(ev: MembershipEventOut): string {
  const show = (v: string | null | undefined) => (v ? `«${v}»` : "(vacío)");
  return Object.entries(ev.details ?? {})
    .map(([k, v]) => `${detailLabels[k] ?? k}: ${show(v?.before)} → ${show(v?.after)}`)
    .join("; ");
}

// Nombre y, entre paréntesis, el correo; solo el correo si la persona no tiene nombre.
function eventPerson(name: string | null | undefined, email: string): string {
  return name ? `${name} (${email})` : email;
}
