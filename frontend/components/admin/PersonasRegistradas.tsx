"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  GrantBody,
  HabilitacionHistorial,
  PersonaRegistrada,
  PersonasFilters,
  PersonasPage,
  PersonasQuery,
} from "@/lib/api/admin-personas";

const PAGE_SIZE = 50;

type Dialog = { kind: "grant" | "revoke"; person: PersonaRegistrada } | null;

export type PersonasRegistradasProps = {
  loadPeople: (query: PersonasQuery) => Promise<PersonasPage>;
  grant: (profileId: string, body: GrantBody) => Promise<unknown>;
  revoke: (grantId: string) => Promise<unknown>;
  loadHistory: (profileId: string) => Promise<{ items: HabilitacionHistorial[] }>;
};

function displayName(p: PersonaRegistrada) {
  return p.full_name?.trim() || p.email;
}

// Fecha calendario en Chile (no en UTC): una acción de las 21:00 en Santiago es de ese día.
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

function percent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1).replace(".", ",")} %`;
}

// Al abrir, la lista muestra a quienes aún no tienen organización: son las que hay que atender.
export const DEFAULT_PERSONAS_FILTERS: PersonasFilters = {
  habilitacion: "",
  organizacion: "sin",
  tamano: "",
  rubro: "",
  autoevaluacion: "",
  contacto_comercial: "",
  desde: "",
  hasta: "",
  orden: "recientes",
};

const EMPTY_FILTERS: PersonasFilters = { ...DEFAULT_PERSONAS_FILTERS, organizacion: "" };

const filterInput = "rounded border border-gray-300 px-2 py-1.5 text-sm font-normal text-gray-900";

const GRANT_LABEL = {
  vigente: "Vigente",
  consumida: "Consumida",
  revocada: "Revocada",
} as const;

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo completar la acción. Inténtalo de nuevo.";
}

const EVENT_LABEL: Record<string, string> = {
  vigente: "Habilitación otorgada",
  revocada: "Habilitación revocada",
  consumida: "Se creó la organización",
};

// Fecha y hora en Chile, para leer el historial sin convertir desde UTC.
const SANTIAGO_DATETIME = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function dateTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : SANTIAGO_DATETIME.format(date);
}

function actorName(name: string | null, email: string | null) {
  return name?.trim() || email || "el sistema";
}

export function PersonasRegistradas({
  loadPeople,
  grant,
  revoke,
  loadHistory,
}: PersonasRegistradasProps) {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [searchTick, setSearchTick] = useState(0);
  const [filtersDraft, setFiltersDraft] = useState<PersonasFilters>(DEFAULT_PERSONAS_FILTERS);
  const [filters, setFilters] = useState<PersonasFilters>(DEFAULT_PERSONAS_FILTERS);
  const [page, setPage] = useState<PersonasPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [history, setHistory] = useState<{
    person: PersonaRegistrada;
    items: HabilitacionHistorial[] | null;
    error: string | null;
  } | null>(null);

  async function openHistory(person: PersonaRegistrada) {
    setHistory({ person, items: null, error: null });
    try {
      const result = await loadHistory(person.id);
      setHistory((current) =>
        current?.person.id === person.id ? { person, items: result.items, error: null } : current
      );
    } catch (e) {
      setHistory((current) =>
        current?.person.id === person.id ? { person, items: null, error: errorMessage(e) } : current
      );
    }
  }

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPage(await loadPeople({ ...filters, q: query, limit: PAGE_SIZE, offset }));
    } catch (e) {
      setPage(null);
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [loadPeople, query, filters, offset]);

  useEffect(() => {
    void reload();
  }, [reload, searchTick]);

  function open(kind: "grant" | "revoke", person: PersonaRegistrada) {
    setDialog({ kind, person });
    setReference("");
    setNotes("");
    setDialogError(null);
  }

  function close() {
    if (!submitting) setDialog(null);
  }

  async function confirm() {
    if (!dialog || submitting) return;
    setSubmitting(true);
    setDialogError(null);
    try {
      if (dialog.kind === "grant") {
        const body: GrantBody = { payment_reference: reference.trim() };
        if (notes.trim()) body.notes = notes.trim();
        await grant(dialog.person.id, body);
        setNotice(`Habilitación otorgada a ${displayName(dialog.person)}.`);
      } else {
        await revoke(dialog.person.grant_id as string);
        setNotice(`Habilitación revocada a ${displayName(dialog.person)}.`);
      }
      setDialog(null);
      await reload();
    } catch (e) {
      setDialogError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  const total = page?.total ?? 0;
  const items = page?.items ?? [];
  const referenceValid = reference.trim().length >= 3 && reference.trim().length <= 200;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Personas registradas</h1>
        <p className="mt-1 text-sm text-gray-500">
          Quienes tienen cuenta en CumpleIA. Después de validar el pago, habilita a la persona para
          que pueda crear su organización.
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
          Buscar por correo, nombre o empresa
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={100}
            className="w-72 rounded border border-gray-300 px-3 py-2 text-sm font-normal"
          />
        </label>
        {(
          [
            [
              "habilitacion",
              "Habilitación",
              [
                ["", "Todas"],
                ["sin_habilitar", "Sin habilitar"],
                ["vigente", "Vigente"],
                ["consumida", "Consumida"],
                ["revocada", "Revocada"],
              ],
            ],
            [
              "organizacion",
              "Organización",
              [
                ["", "Todas"],
                ["sin", "Sin organización"],
                ["con", "Con organización"],
              ],
            ],
            [
              "tamano",
              "Tamaño",
              [
                ["", "Todos"],
                ["micro", "Micro"],
                ["pequeña", "Pequeña"],
                ["mediana", "Mediana"],
                ["grande", "Grande"],
              ],
            ],
            [
              "autoevaluacion",
              "Autoevaluación",
              [
                ["", "Todas"],
                ["sin_empezar", "Sin empezar"],
                ["en_curso", "En curso"],
                ["completa", "Completa"],
              ],
            ],
            [
              "contacto_comercial",
              "Contacto comercial",
              [
                ["", "Todos"],
                ["si", "Acepta"],
                ["no", "No acepta"],
              ],
            ],
            [
              "orden",
              "Orden",
              [
                ["recientes", "Más recientes"],
                ["mayor_indice", "Mayor índice"],
              ],
            ],
          ] as [keyof PersonasFilters, string, [string, string][]][]
        ).map(([key, label, options]) => (
          <label key={key} className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            {label}
            <select
              value={filtersDraft[key] ?? ""}
              onChange={(event) =>
                setFiltersDraft((current) => ({ ...current, [key]: event.target.value }))
              }
              className={filterInput}
            >
              {options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Rubro
          <input
            value={filtersDraft.rubro ?? ""}
            onChange={(event) => setFiltersDraft((c) => ({ ...c, rubro: event.target.value }))}
            maxLength={100}
            className={`${filterInput} w-40`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Registro desde
          <input
            type="date"
            value={filtersDraft.desde ?? ""}
            onChange={(event) => setFiltersDraft((c) => ({ ...c, desde: event.target.value }))}
            className={filterInput}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Registro hasta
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
            setFiltersDraft(EMPTY_FILTERS);
            setFilters(EMPTY_FILTERS);
            setOffset(0);
            setSearchTick((n) => n + 1);
          }}
          className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700"
        >
          Quitar filtros
        </button>
      </form>

      {notice && (
        <p role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm">
          {error}
        </p>
      )}
      {loading && <p className="text-sm text-gray-500">Cargando…</p>}

      {!loading && !error && items.length === 0 && (
        <p className="text-sm text-gray-600">No hay personas que coincidan.</p>
      )}

      {items.length > 0 && (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Persona</th>
                <th className="px-3 py-2">Empresa</th>
                <th className="px-3 py-2">Celular</th>
                <th className="px-3 py-2">Registro</th>
                <th className="px-3 py-2">Autoevaluación</th>
                <th className="px-3 py-2">Contacto comercial</th>
                <th className="px-3 py-2">Habilitación</th>
                <th className="px-3 py-2">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((p) => (
                <tr key={p.id} className="align-top" data-testid={`persona-${p.email}`}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-gray-900">{displayName(p)}</p>
                    {p.full_name && <p className="text-gray-500">{p.email}</p>}
                  </td>
                  <td className="px-3 py-2">
                    {p.company_name ? (
                      <>
                        <p>{p.company_name}</p>
                        <p className="text-gray-500">
                          {[p.rut, p.industry, p.size].filter(Boolean).join(" · ")}
                        </p>
                      </>
                    ) : (
                      <span className="text-gray-400">Sin datos</span>
                    )}
                  </td>
                  <td className="px-3 py-2">{p.phone ?? "—"}</td>
                  <td className="px-3 py-2">{dateOnly(p.created_at)}</td>
                  <td className="px-3 py-2">
                    {p.total_questions === null
                      ? `${p.answered} respondidas`
                      : `${p.answered} de ${p.total_questions}`}
                    {p.index_value !== null && (
                      <p className="text-gray-500">
                        Índice {percent(p.index_value)}
                        {p.index_provisional ? " (provisional)" : ""}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {p.commercial_opt_in === null ? "—" : p.commercial_opt_in ? "Sí" : "No"}
                  </td>
                  <td className="px-3 py-2">
                    {p.grant_status ? (
                      <>
                        <p>{GRANT_LABEL[p.grant_status]}</p>
                        <p className="text-gray-500">
                          {p.payment_reference} · {dateOnly(p.granted_at)}
                        </p>
                      </>
                    ) : (
                      "Sin habilitar"
                    )}
                  </td>
                  <td className="space-x-2 px-3 py-2">
                    {p.grant_status && (
                      <button
                        type="button"
                        onClick={() => void openHistory(p)}
                        className="rounded border border-gray-300 px-3 py-1 text-gray-700"
                      >
                        Historial
                      </button>
                    )}
                    {p.has_organization ? (
                      <span className="text-gray-500">Tiene organización</span>
                    ) : p.grant_status === "vigente" ? (
                      <button
                        type="button"
                        onClick={() => open("revoke", p)}
                        className="rounded border border-red-300 px-3 py-1 text-red-700"
                      >
                        Revocar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => open("grant", p)}
                        className="rounded bg-blue-700 px-3 py-1 text-white"
                      >
                        Habilitar
                      </button>
                    )}
                  </td>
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

      {history && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Historial de habilitaciones de ${displayName(history.person)}`}
            className="max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded bg-white p-6 shadow-lg"
          >
            <h2 className="text-lg font-semibold">
              Historial de habilitaciones de {displayName(history.person)}
            </h2>
            {history.error && (
              <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm">
                {history.error}
              </p>
            )}
            {!history.items && !history.error && <p className="text-sm text-gray-500">Cargando…</p>}
            {history.items?.length === 0 && (
              <p className="text-sm text-gray-600">Esta persona no tiene habilitaciones.</p>
            )}
            {history.items?.map((g) => (
              <section
                key={g.id}
                aria-label={`Habilitación ${g.payment_reference}`}
                className="space-y-2 rounded border border-gray-200 p-3 text-sm"
              >
                <p className="font-medium text-gray-900">
                  {GRANT_LABEL[g.status]} · {g.payment_reference}
                </p>
                {g.notes && <p className="text-gray-700">Notas: {g.notes}</p>}
                {g.organization_name && (
                  <p className="text-gray-700">Organización creada: {g.organization_name}</p>
                )}
                <ol className="space-y-1 border-l-2 border-gray-200 pl-3">
                  {g.events.map((e, index) => (
                    <li key={`${e.created_at}-${index}`}>
                      <span className="font-medium">{EVENT_LABEL[e.to_status] ?? e.to_status}</span>
                      {e.to_status !== "consumida" && (
                        <> por {actorName(e.actor_name, e.actor_email)}</>
                      )}
                      <span className="block text-xs text-gray-500">{dateTime(e.created_at)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHistory(null)}
                className="rounded border border-gray-300 px-4 py-2 text-sm"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              dialog.kind === "grant"
                ? `Habilitar a ${displayName(dialog.person)}`
                : `Revocar habilitación de ${displayName(dialog.person)}`
            }
            className="w-full max-w-md space-y-4 rounded bg-white p-6 shadow-lg"
          >
            {dialog.kind === "grant" ? (
              <>
                <h2 className="text-lg font-semibold">Habilitar a {displayName(dialog.person)}</h2>
                <p className="text-sm text-gray-700">
                  Vas a habilitar a {displayName(dialog.person)} ({dialog.person.email}) para crear
                  una organización. Hazlo solo después de validar el pago.
                </p>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Referencia del pago
                  <input
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    maxLength={200}
                    className="rounded border border-gray-300 px-3 py-2 font-normal"
                  />
                  <span className="text-xs font-normal text-gray-500">
                    Obligatoria: por ejemplo, número de transferencia o comprobante.
                  </span>
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Notas internas (opcional)
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="rounded border border-gray-300 px-3 py-2 font-normal"
                  />
                </label>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold">
                  Revocar habilitación de {displayName(dialog.person)}
                </h2>
                <p className="text-sm text-gray-700">
                  La persona dejará de poder crear una organización con esta habilitación
                  (referencia {dialog.person.payment_reference}). Puedes volver a habilitarla
                  después.
                </p>
              </>
            )}
            {dialogError && (
              <p role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-sm">
                {dialogError}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                disabled={submitting}
                className="rounded border border-gray-300 px-4 py-2 text-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={submitting || (dialog.kind === "grant" && !referenceValid)}
                className="rounded bg-blue-700 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {submitting
                  ? "Guardando…"
                  : dialog.kind === "grant"
                    ? "Confirmar habilitación"
                    : "Confirmar revocación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
