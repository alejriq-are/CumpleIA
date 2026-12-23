"use client";

// Historial de cambios de una actividad de tratamiento: lo que se modificó, quién y cuándo, el
// más reciente arriba. Solo lectura; lo escribe el sistema automáticamente al guardar el RAT.
import { useEffect, useState } from "react";
import { PersonName } from "@/components/organizacion/PersonName";
import { api, type TreatmentEventOut } from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";

export const fieldLabels: Record<string, string> = {
  name: "Nombre",
  description: "Descripción",
  organization_role: "Rol de la organización",
  business_area: "Área",
  systems_declaration: "Declaración sobre sistemas",
  vendors_declaration: "Declaración sobre proveedores",
  international_transfers_declaration: "Declaración sobre transferencias internacionales",
  start_date: "Fecha de inicio",
  last_reviewed_at: "Última revisión",
  next_review_at: "Próxima revisión",
  data_flow_description: "Flujo de los datos",
  retention_rule: "Plazo de conservación",
  deletion_method: "Método de eliminación",
  has_automated_decisions: "Decisiones automatizadas",
  automated_decision_description: "Descripción de las decisiones automatizadas",
};
export const statusLabels: Record<string, string> = {
  borrador: "Registro en preparación",
  activo: "Activo",
  archivado: "Archivado",
};
const listLabels: Record<string, string> = {
  finalidades_modificadas: "Finalidades",
  categorias_datos_modificadas: "Categorías de datos",
  titulares_datos_modificados: "Titulares",
  fuentes_datos_modificadas: "Fuentes",
  sistemas_modificados: "Sistemas",
  proveedores_modificados: "Proveedores",
  transferencias_modificadas: "Transferencias internacionales",
};

export function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "sin dato";
  if (value === true) return "Sí";
  if (value === false) return "No";
  return String(value);
}
export function itemLabel(item: Record<string, unknown>): string {
  for (const key of [
    "nombre",
    "purpose",
    "category_name",
    "description",
    "recipient_name",
    "destination_country",
    "source_type",
  ]) {
    const value = item[key];
    if (typeof value === "string" && value) return value;
  }
  return "elemento";
}
function itemKey(item: Record<string, unknown>) {
  return JSON.stringify(item);
}
function listChange(details: Record<string, unknown>) {
  const before = (Array.isArray(details.antes) ? details.antes : []) as Record<string, unknown>[];
  const after = (Array.isArray(details.despues) ? details.despues : []) as Record<
    string,
    unknown
  >[];
  const was = new Set(before.map(itemKey));
  const is = new Set(after.map(itemKey));
  const added = after.filter((item) => !was.has(itemKey(item))).map(itemLabel);
  const removed = before.filter((item) => !is.has(itemKey(item))).map(itemLabel);
  return { added, removed };
}

function Description({ event }: { event: TreatmentEventOut }) {
  const d = event.details;
  if (event.action === "creada") return <>Se creó la actividad «{show(d.nombre)}».</>;
  if (event.action === "version_registrada")
    return (
      <>
        Se registró la versión {show(d.version)} del RAT. Motivo: {show(d.motivo)}
      </>
    );
  if (event.action === "estado_cambiado")
    return (
      <>
        Cambió el estado: {statusLabels[String(d.antes)] ?? show(d.antes)} →{" "}
        {statusLabels[String(d.despues)] ?? show(d.despues)}.
      </>
    );
  if (event.action === "campos_modificados") {
    const campos = (d.campos ?? {}) as Record<string, { antes: unknown; despues: unknown }>;
    return (
      <ul className="list-disc pl-5">
        {Object.entries(campos).map(([field, change]) => (
          <li key={field}>
            <strong>{fieldLabels[field] ?? field}</strong>: {show(change.antes)} →{" "}
            {show(change.despues)}
          </li>
        ))}
      </ul>
    );
  }
  const label = listLabels[event.action];
  if (label) {
    const { added, removed } = listChange(d);
    return (
      <div>
        <strong>{label}</strong>
        {added.length > 0 && <p>Se agregó: {added.join("; ")}.</p>}
        {removed.length > 0 && <p>Se quitó: {removed.join("; ")}.</p>}
        {added.length === 0 && removed.length === 0 && <p>Se modificó el contenido.</p>}
      </div>
    );
  }
  return <>{event.action}</>;
}

const when = new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" });

export function TreatmentHistorySection({
  organizationId,
  treatmentId,
  refreshKey,
  active,
}: {
  organizationId: string;
  treatmentId: string;
  refreshKey: string;
  active: boolean;
}) {
  const [events, setEvents] = useState<TreatmentEventOut[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!active) return;
    let current = true;
    setError(false);
    void sessionToken()
      .then((token) => api.rat.treatmentEvents(token, organizationId, treatmentId))
      .then((list) => current && setEvents(list))
      .catch(() => current && setError(true));
    return () => {
      current = false;
    };
  }, [active, organizationId, treatmentId, refreshKey]);
  return (
    <section aria-label="Historial de cambios de la actividad" className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">Historial de cambios</h2>
      <p className="text-sm text-gray-600">
        Se registra automáticamente cada vez que se guarda un cambio en esta actividad. No se puede
        editar ni borrar.
      </p>
      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-800">
          No se pudo cargar el historial. Intenta de nuevo.
        </p>
      )}
      {!error && events === null && <p role="status">Cargando historial…</p>}
      {events && events.length === 0 && <p>Aún no hay cambios registrados.</p>}
      {events && events.length > 0 && (
        <ol className="space-y-3">
          {events.map((event) => (
            <li key={event.id} className="rounded border border-gray-200 bg-white p-3">
              <p className="text-sm text-gray-600">
                {when.format(new Date(event.created_at))} ·{" "}
                <PersonName organizationId={organizationId} id={event.actor_profile_id} />
              </p>
              <div className="mt-1 text-sm text-gray-900">
                <Description event={event} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
