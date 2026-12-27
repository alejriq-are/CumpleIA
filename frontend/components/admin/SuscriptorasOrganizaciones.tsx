"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  OrganizacionesPage,
  OrganizacionesQuery,
  OrganizacionSuscriptora,
} from "@/lib/api/admin-personas";

const PAGE_SIZE = 50;

export type SuscriptorasOrganizacionesProps = {
  loadOrganizations: (query: OrganizacionesQuery) => Promise<OrganizacionesPage>;
};

// Fecha calendario en Chile (no en UTC).
const SANTIAGO_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dateOnly(iso: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso.slice(0, 10) : SANTIAGO_DAY.format(date);
}

const STATUS_LABEL = {
  active: "Activa",
  grace: "En gracia",
  suspended: "Suspendida",
  cancelled: "Cancelada",
} as const;

const COMMITMENT_LABEL = {
  monthly: "Mensual",
  annual_commitment_monthly_billing: "Anual con cobro mensual",
} as const;

type Filters = Pick<OrganizacionesQuery, "estado" | "compromiso" | "tamano" | "desde" | "hasta">;
const EMPTY: Filters = { estado: "", compromiso: "", tamano: "", desde: "", hasta: "" };

const filterInput = "rounded border border-gray-300 px-2 py-1.5 text-sm font-normal text-gray-900";

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo cargar la lista. Inténtalo de nuevo.";
}

function Owner({ org }: { org: OrganizacionSuscriptora }) {
  if (!org.owner_email) return <span className="text-gray-400">Sin propietaria</span>;
  return (
    <>
      <p>{org.owner_name?.trim() || org.owner_email}</p>
      {org.owner_name?.trim() && <p className="text-gray-500">{org.owner_email}</p>}
    </>
  );
}

export function SuscriptorasOrganizaciones({ loadOrganizations }: SuscriptorasOrganizacionesProps) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [filtersDraft, setFiltersDraft] = useState<Filters>(EMPTY);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [offset, setOffset] = useState(0);
  const [searchTick, setSearchTick] = useState(0);
  const [page, setPage] = useState<OrganizacionesPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPage(await loadOrganizations({ ...filters, q: query, limit: PAGE_SIZE, offset }));
    } catch (e) {
      setPage(null);
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [loadOrganizations, query, filters, offset]);

  useEffect(() => {
    void reload();
  }, [reload, searchTick]);

  const total = page?.total ?? 0;
  const items = page?.items ?? [];

  const select = (
    key: "estado" | "compromiso" | "tamano",
    label: string,
    options: [string, string][]
  ) => (
    <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
      {label}
      <select
        value={filtersDraft[key] ?? ""}
        onChange={(event) => setFiltersDraft((c) => ({ ...c, [key]: event.target.value }))}
        className={filterInput}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Suscriptoras</h1>
        <p className="mt-1 text-sm text-gray-500">
          Todas las organizaciones, incluidas las de prueba y demostración. Es una vista de solo
          lectura.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setQuery(draft);
          setFilters(filtersDraft);
          setSearchTick((n) => n + 1);
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Buscar por organización, RUT o propietaria
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={100}
            className="w-72 rounded border border-gray-300 px-3 py-2 text-sm font-normal"
          />
        </label>
        {select("estado", "Estado", [
          ["", "Todos"],
          ["active", "Activa"],
          ["grace", "En gracia"],
          ["suspended", "Suspendida"],
          ["cancelled", "Cancelada"],
        ])}
        {select("compromiso", "Compromiso", [
          ["", "Todos"],
          ["monthly", "Mensual"],
          ["annual_commitment_monthly_billing", "Anual con cobro mensual"],
        ])}
        {select("tamano", "Tamaño", [
          ["", "Todos"],
          ["micro", "Micro"],
          ["pequeña", "Pequeña"],
          ["mediana", "Mediana"],
          ["grande", "Grande"],
        ])}
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Alta desde
          <input
            type="date"
            value={filtersDraft.desde ?? ""}
            onChange={(event) => setFiltersDraft((c) => ({ ...c, desde: event.target.value }))}
            className={filterInput}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Alta hasta
          <input
            type="date"
            value={filtersDraft.hasta ?? ""}
            onChange={(event) => setFiltersDraft((c) => ({ ...c, hasta: event.target.value }))}
            className={filterInput}
          />
        </label>
        <button type="submit" className="rounded bg-blue-700 px-4 py-2 text-sm text-white">
          Buscar
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft("");
            setQuery("");
            setFiltersDraft(EMPTY);
            setFilters(EMPTY);
            setOffset(0);
            setSearchTick((n) => n + 1);
          }}
          className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700"
        >
          Quitar filtros
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm">
          {error}
        </p>
      )}
      {loading && <p className="text-sm text-gray-500">Cargando…</p>}
      {!loading && !error && items.length === 0 && (
        <p className="text-sm text-gray-600">No hay organizaciones que coincidan.</p>
      )}

      {items.length > 0 && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Organización</th>
                <th className="px-3 py-2">Rubro y tamaño</th>
                <th className="px-3 py-2">Propietaria</th>
                <th className="px-3 py-2">Suscripción</th>
                <th className="px-3 py-2">Compromiso</th>
                <th className="px-3 py-2">Fecha de alta</th>
                <th className="px-3 py-2">Personas</th>
                <th className="px-3 py-2">Referencia del pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((o) => (
                <tr key={o.id} className="align-top" data-testid={`organizacion-${o.name}`}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-gray-900">{o.name}</p>
                    <p className="text-gray-500">{o.rut ?? "Sin RUT"}</p>
                  </td>
                  <td className="px-3 py-2">
                    {[o.industry, o.size].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Owner org={o} />
                  </td>
                  <td className="px-3 py-2">
                    {o.subscription_status
                      ? STATUS_LABEL[o.subscription_status]
                      : "Sin suscripción"}
                    {o.subscription_status === "grace" && o.grace_until && (
                      <p className="text-gray-500">Hasta {dateOnly(o.grace_until)}</p>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {o.commitment_type ? COMMITMENT_LABEL[o.commitment_type] : "—"}
                  </td>
                  <td className="px-3 py-2">{dateOnly(o.created_at)}</td>
                  <td className="px-3 py-2">{o.people_count}</td>
                  <td className="px-3 py-2">{o.payment_reference ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > 0 && (
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <span>
            Mostrando {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} de {total}
          </span>
          <button
            type="button"
            disabled={offset === 0 || loading}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            className="rounded border border-gray-300 px-3 py-1 disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={offset + PAGE_SIZE >= total || loading}
            onClick={() => setOffset(offset + PAGE_SIZE)}
            className="rounded border border-gray-300 px-3 py-1 disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
