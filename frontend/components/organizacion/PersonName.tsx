"use client";
import { useEffect, useState } from "react";
import { api, type MemberDirectoryOut, type OrganizationMemberOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { memberName } from "./useOrganizationMembers";

// Una sola consulta de personas por organización (se comparte entre todas las filas). Usa el
// directorio, que ven todos los roles (nombre, cargo y área; sin correo), no la lista de quien
// administra personas: así un Editor o un Lector también ven nombres y no identificadores.
const cache = new Map<string, Promise<OrganizationMemberOut[] | null>>();
function load(organizationId: string) {
  let found = cache.get(organizationId);
  if (!found) {
    found = sessionToken()
      .then((token) => api.organizations.memberDirectory(token, organizationId))
      .then((list: MemberDirectoryOut[]) =>
        Array.isArray(list)
          ? list.map((d): OrganizationMemberOut => ({
              profile_id: d.profile_id,
              email: "",
              full_name: d.full_name,
              role: d.role as OrganizationMemberOut["role"],
              job_title: d.job_title,
              area: d.area,
              created_at: "",
            }))
          : null
      )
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
 * Nombre de una persona de la organización. El identificador interno nunca se muestra: si la
 * persona ya no pertenece a la organización, o la lista no se pudo consultar, se dice así.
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
  if (members === undefined) return <>Cargando…</>;
  const person = members?.find((m) => m.profile_id === id);
  if (person) return <>{memberName(person)}</>;
  return (
    <>{members ? "Persona que ya no pertenece a la organización" : "Persona no identificada"}</>
  );
}
