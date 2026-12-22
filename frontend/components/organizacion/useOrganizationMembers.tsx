"use client";
import { useEffect, useState } from "react";
import { api, type MemberDirectoryOut, type OrganizationMemberOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { MEMBERS_CHANGED } from "@/lib/organizacion/members-changed";
import { roleNames } from "@/components/navigation/SessionIdentity";

// Personas de la organización para elegirlas al otorgar facultades y para mostrar nombres en
// los historiales. Es una ayuda: si no se puede consultar (p. ej. por permisos), devuelve
// null y los formularios siguen funcionando con el identificador manual.
// Cuenta cuántas veces se avisó que la lista de personas cambió (ver members-changed.ts).
export function useMembersVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(MEMBERS_CHANGED, bump);
    return () => window.removeEventListener(MEMBERS_CHANGED, bump);
  }, []);
  return version;
}
export function useOrganizationMembers(organizationId: string, enabled: boolean) {
  const [members, setMembers] = useState<OrganizationMemberOut[] | null>(null);
  const version = useMembersVersion();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    sessionToken()
      .then((token) => api.organizations.members(token, organizationId))
      .then((list) => active && setMembers(Array.isArray(list) ? list : null))
      .catch(() => active && setMembers(null));
    return () => {
      active = false;
    };
  }, [organizationId, enabled, version]);
  return members;
}
export function memberName(m: OrganizationMemberOut) {
  return (
    m.full_name ||
    m.email ||
    `Persona sin nombre registrado (${roleNames[m.role] ?? "rol no identificado"})`
  );
}
// Personas para mostrar sus nombres. Quien administra usa la lista completa; el resto usa el
// directorio (nombre, cargo, área y rol; sin correo), para ver nombres y no identificadores.
// Solo sirve para rotular: los formularios siguen usando useOrganizationMembers.
export function useMemberLabels(organizationId: string, manager: boolean) {
  const full = useOrganizationMembers(organizationId, manager);
  const [directory, setDirectory] = useState<OrganizationMemberOut[] | null>(null);
  const version = useMembersVersion();
  useEffect(() => {
    if (manager) return;
    let active = true;
    sessionToken()
      .then((token) => api.organizations.memberDirectory(token, organizationId))
      .then(
        (list: MemberDirectoryOut[]) =>
          active &&
          setDirectory(
            Array.isArray(list)
              ? list.map((d) => ({
                  profile_id: d.profile_id,
                  email: "",
                  full_name: d.full_name,
                  role: d.role,
                  job_title: d.job_title,
                  area: d.area,
                  created_at: "",
                }))
              : null
          )
      )
      .catch(() => active && setDirectory(null));
    return () => {
      active = false;
    };
  }, [organizationId, manager, version]);
  return manager ? full : directory;
}
// Nombre (o correo si no hay nombre) si la persona es conocida; si no, solo el identificador,
// sin inventar nada.
export function personLabel(members: OrganizationMemberOut[] | null, id: string) {
  const m = members?.find((x) => x.profile_id === id);
  return m ? memberName(m) : id;
}
// Destinatario de una facultad. Con la lista de personas de la organización se elige por nombre
// y el identificador interno viaja sin mostrarse; solo si la lista no se puede consultar
// (p. ej. por permisos) se ofrece el identificador manual como alternativa.
export function RecipientField({
  members,
  value,
  onChange,
  name,
  pattern,
  inputClassName = "block w-full rounded border p-2",
}: {
  members: OrganizationMemberOut[] | null;
  value?: string;
  onChange?: (profileId: string) => void;
  name?: string;
  pattern?: string;
  inputClassName?: string;
}) {
  const controlled = value !== undefined;
  if (members?.length) {
    return (
      <label className="block">
        Elegir una persona de la organización
        <select
          name={name}
          required
          className={inputClassName}
          {...(controlled ? { value } : { defaultValue: "" })}
          onChange={(e) => onChange?.(e.target.value)}
        >
          <option value="">Elegir persona…</option>
          {members.map((m) => (
            <option key={m.profile_id} value={m.profile_id}>
              {memberName(m)} · {roleNames[m.role] ?? "Rol no identificado"}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <label className="block">
      Identificador de la persona destinataria
      <input
        name={name}
        required
        pattern={pattern}
        className={inputClassName}
        {...(controlled ? { value } : {})}
        onChange={(e) => onChange?.(e.target.value)}
      />
    </label>
  );
}
