"use client";
import { useEffect, useState } from "react";
import { api, type OrganizationMemberOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { memberName } from "./useOrganizationMembers";

// Una sola consulta de personas por organización (se comparte entre todas las filas).
const cache = new Map<string, Promise<OrganizationMemberOut[] | null>>();
function load(organizationId: string) {
  let found = cache.get(organizationId);
  if (!found) {
    found = sessionToken()
      .then((token) => api.organizations.members(token, organizationId))
      .then((list) => (Array.isArray(list) ? list : null))
      .catch(() => null);
    cache.set(organizationId, found);
    // Si no se pudo consultar, que un intento posterior vuelva a probar.
    void found.then((list) => list === null && cache.delete(organizationId));
  }
  return found;
}
export function resetPersonNames() {
  cache.clear();
}
/**
 * Nombre (o correo) de una persona de la organización. El identificador interno no se muestra
 * si se conoce a la persona; si la lista no se puede consultar (p. ej. por permisos) se muestra
 * el identificador, sin inventar nada.
 */
export function PersonName({
  organizationId,
  id,
  empty = "No disponible",
}: {
  organizationId: string;
  id?: string | null;
  empty?: string;
}) {
  const [members, setMembers] = useState<OrganizationMemberOut[] | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    if (id) void load(organizationId).then((list) => active && setMembers(list));
    return () => {
      active = false;
    };
  }, [organizationId, id]);
  if (!id) return <>{empty}</>;
  const person = members?.find((m) => m.profile_id === id);
  if (person) return <>{memberName(person)}</>;
  return <span className="break-all">{id}</span>;
}
