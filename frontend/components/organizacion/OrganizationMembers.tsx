"use client";
import { useCallback, useEffect, useState } from "react";
import {
  api,
  ApiError,
  type MembershipEventOut,
  type OrganizationMemberOut,
} from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { roleNames } from "@/components/navigation/SessionIdentity";

// Personas de la organización y su rol. El Propietario gestiona a todas las personas menos a sí
// mismo; el Administrador gestiona solo Editores y Lectores. Revisar y decidir son facultades
// distintas del rol y se otorgan por expediente; aquí solo se explica.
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
    const code = (e.detail as { code?: string } | undefined)?.code;
    if (code && errorMessages[code]) return errorMessages[code];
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
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    id: string;
    ok: boolean;
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    const token = await sessionToken();
    const [list, history] = await Promise.all([
      api.organizations.members(token, organizationId),
      api.organizations.memberEvents(token, organizationId).catch(() => []),
    ]);
    setPeople(Array.isArray(list) ? list : []);
    setEvents(Array.isArray(history) ? history : []);
  }, [organizationId]);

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
    try {
      const token = await sessionToken();
      const text = await run(token);
      await load();
      setConfirming(null);
      setFeedback({ id: person.profile_id, ok: true, text });
    } catch (e) {
      setFeedback({ id: person.profile_id, ok: false, text: problem(e) });
    } finally {
      setBusy(null);
    }
  }

  const nameOf = (p: OrganizationMemberOut) => p.full_name || p.email;

  return (
    <section aria-label="Personas y funciones" className="mt-8 space-y-3">
      <h3 className="text-lg font-bold">Personas y funciones</h3>
      {!canView ? (
        <p className="text-sm">
          La lista de personas la ven solo quienes administran la organización.
        </p>
      ) : error ? (
        <p role="alert" className="text-sm">
          {error}
        </p>
      ) : !people ? (
        <p className="text-sm">Cargando personas…</p>
      ) : (
        <>
          <p className="text-sm">
            El rol define qué puede hacer cada persona. Revisar y decidir son facultades aparte: las
            otorga una persona administradora sobre cada documento, y el rol por sí solo no las
            incluye.
            {currentRole === "admin" &&
              " Como Administrador puedes cambiar el rol de Editores y Lectores; los demás roles los gestiona el Propietario."}
          </p>
          <ul className="divide-y rounded border" data-testid="members-list">
            {people.map((p) => {
              const self = p.profile_id === currentProfileId;
              const manageable = !self && canManage(currentRole, p.role);
              const working = busy === p.profile_id;
              const shown = feedback?.id === p.profile_id ? feedback : null;
              return (
                <li key={p.profile_id} className="space-y-2 p-3" data-member={p.profile_id}>
                  <p className="font-medium">
                    {nameOf(p)}
                    {self && " (tú)"}
                  </p>
                  {p.full_name && <p className="text-sm">{p.email}</p>}
                  <p className="text-sm">
                    <span className="font-medium">
                      {roleNames[p.role] ?? "Rol no identificado"}
                    </span>
                    {roleHelp[p.role] ? ` · ${roleHelp[p.role]}` : ""}
                  </p>
                  {manageable && (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-sm">
                        <span className="mr-2">Cambiar rol de {nameOf(p)}</span>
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
                              return `${nameOf(p)} ahora es ${roleNames[role] ?? role}.`;
                            });
                          }}
                        >
                          {["owner", "admin", "editor", "viewer"]
                            .filter((r) => r === p.role || assignable(currentRole).includes(r))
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
                      {confirming === p.profile_id ? (
                        <>
                          <button
                            type="button"
                            className="rounded border border-red-700 px-3 py-1 text-sm font-medium text-red-800"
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
                            Confirmar: quitar a {nameOf(p)}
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
                          className="rounded border px-3 py-1 text-sm"
                          disabled={working}
                          onClick={() => {
                            setFeedback(null);
                            setConfirming(p.profile_id);
                          }}
                        >
                          Quitar a {nameOf(p)}
                        </button>
                      )}
                    </div>
                  )}
                  {confirming === p.profile_id && (
                    <p className="text-sm">
                      Quitar a una persona le retira el acceso a la organización. Su cuenta y lo que
                      ya registró se conservan, y la facultad de revisar o decidir que tenga quedará
                      inactiva.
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
                </li>
              );
            })}
          </ul>
          {feedback && !people.some((p) => p.profile_id === feedback.id) && (
            <p
              role="status"
              data-testid="member-ok"
              className="rounded bg-green-50 p-2 text-sm text-green-900"
            >
              {feedback.text}
            </p>
          )}
          <details className="rounded border p-3" data-testid="member-history">
            <summary className="cursor-pointer text-sm font-medium">
              Historial de cambios de personas
            </summary>
            {events && events.length > 0 ? (
              <ul className="mt-2 space-y-1 text-sm">
                {events.map((ev) => (
                  <li key={ev.id}>
                    {when(ev.created_at)} · {ev.actor_email}{" "}
                    {ev.action === "removed"
                      ? `quitó a ${ev.target_email} (era ${roleNames[ev.role_before] ?? ev.role_before}).`
                      : `cambió a ${ev.target_email} de ${roleNames[ev.role_before] ?? ev.role_before} a ${roleNames[ev.role_after ?? ""] ?? ev.role_after}.`}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm">Aún no hay cambios de roles ni bajas.</p>
            )}
          </details>
        </>
      )}
    </section>
  );
}
