"use client";
import type { ProfileOut } from "@/lib/api/client";

export type SessionPerson = Pick<ProfileOut, "id" | "email" | "full_name">;
export const roleNames: Record<string, string> = {
  owner: "Propietario",
  admin: "Administrador",
  editor: "Editor",
  viewer: "Lector",
};
/** Display only: permissions and review faculty continue to be checked by the server. */
export function SessionIdentity({
  person,
  role,
  compact = false,
}: {
  person?: SessionPerson | null;
  role?: string;
  compact?: boolean;
}) {
  return (
    <section
      aria-label="Usuario de esta sesión"
      className={`min-w-0 rounded border border-blue-200 bg-blue-50 ${compact ? "space-y-1 p-3" : "space-y-3 p-4"}`}
    >
      <h2 className={compact ? "text-base font-semibold" : "text-lg font-semibold"}>
        Usuario de esta sesión
      </h2>
      {!person ? (
        <p>No se ha podido consultar la identidad de esta sesión.</p>
      ) : (
        <>
          <dl className={compact ? "flex flex-wrap gap-x-6 gap-y-1" : "space-y-2"}>
            {person.full_name?.trim() && (
              <div>
                <dt className="text-sm font-normal text-slate-700">Nombre</dt>
                <dd className="break-words font-semibold">{person.full_name}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-normal text-slate-700">Correo de acceso</dt>
              <dd className="break-all font-semibold">{person.email}</dd>
            </div>
            <div>
              <dt className="text-sm font-normal text-slate-700">Rol en esta organización</dt>
              <dd className="font-semibold">
                {role ? (roleNames[role] ?? "Rol no identificado") : "Sin rol consultado"}
              </dd>
            </div>
          </dl>
          <details>
            <summary className="cursor-pointer py-2 font-semibold focus-visible:outline focus-visible:outline-2">
              Identificador de la persona
            </summary>
            <p className="break-all">{person.id}</p>
          </details>
        </>
      )}
    </section>
  );
}
