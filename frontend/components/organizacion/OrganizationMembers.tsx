"use client";
import { useEffect, useState } from "react";
import { api, type OrganizationMemberOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { roleNames } from "@/components/navigation/SessionIdentity";

// Personas de la organización y su rol. Solo lectura: no invita ni cambia roles. Revisar y
// decidir son facultades distintas del rol y se otorgan por expediente; aquí solo se explica.
const roleHelp: Record<string, string> = {
  owner: "Gestiona la organización y las personas; otorga facultades.",
  admin: "Gestiona la organización y las personas; otorga facultades.",
  editor: "Edita contenido y registra versiones de documentos.",
  viewer: "Solo consulta.",
};
export function OrganizationMembers({
  organizationId,
  canView,
  currentProfileId,
}: {
  organizationId: string;
  canView: boolean;
  currentProfileId?: string;
}) {
  const [people, setPeople] = useState<OrganizationMemberOut[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!canView) return;
    let active = true;
    setPeople(null);
    setError(null);
    sessionToken()
      .then((token) => api.organizations.members(token, organizationId))
      .then((list) => active && setPeople(Array.isArray(list) ? list : []))
      .catch(() => active && setError("No se pudo consultar la lista de personas."));
    return () => {
      active = false;
    };
  }, [organizationId, canView]);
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
          </p>
          <ul className="divide-y rounded border" data-testid="members-list">
            {people.map((p) => (
              <li key={p.profile_id} className="space-y-1 p-3" data-member={p.profile_id}>
                <p className="font-medium">
                  {p.full_name || p.email}
                  {p.profile_id === currentProfileId && " (tú)"}
                </p>
                {p.full_name && <p className="text-sm">{p.email}</p>}
                <p className="text-sm">
                  <span className="font-medium">{roleNames[p.role] ?? "Rol no identificado"}</span>
                  {roleHelp[p.role] ? ` · ${roleHelp[p.role]}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
