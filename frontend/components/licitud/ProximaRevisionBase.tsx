"use client";

import { useEffect, useState } from "react";
import { licitudReviewsApi, type NextReview } from "@/lib/api/licitud-reviews";
import { sessionToken } from "@/lib/auth/session";

const dmy = (iso: string) => iso.slice(0, 10).split("-").reverse().join("-");

// Fecha en que la organización quiere volver a revisar la base de licitud de esta actividad y
// finalidad. Vale para la finalidad (no para una versión) y alimenta «Novedades y vencimientos».
// No cambia el expediente ni sus versiones.
export function ProximaRevisionBase({
  organizationId,
  treatmentId,
  assessmentId,
  readOnly,
}: {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  readOnly: boolean;
}) {
  const [current, setCurrent] = useState<NextReview | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setCurrent(null);
    setError("");
    setSaved("");
    (async () => {
      const found = await licitudReviewsApi.get(
        await sessionToken(),
        organizationId,
        treatmentId,
        assessmentId
      );
      if (!active) return;
      setCurrent(found);
      setValue(found.next_review_at ?? "");
    })().catch(
      (e) => active && setError(e instanceof Error ? e.message : "No se pudo consultar la fecha.")
    );
    return () => {
      active = false;
    };
  }, [organizationId, treatmentId, assessmentId]);

  async function save(next: string | null) {
    setBusy(true);
    setError("");
    setSaved("");
    try {
      const updated = await licitudReviewsApi.set(
        await sessionToken(),
        organizationId,
        treatmentId,
        assessmentId,
        next
      );
      setCurrent(updated);
      setValue(updated.next_review_at ?? "");
      setSaved(updated.next_review_at ? "Fecha guardada." : "Fecha eliminada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la fecha.");
    } finally {
      setBusy(false);
    }
  }

  const changed = (current?.next_review_at ?? "") !== value;
  return (
    <section
      aria-labelledby="proxima-revision-base"
      data-testid="proxima-revision-base"
      className="space-y-2 rounded border border-gray-200 bg-white p-4"
    >
      <h3 id="proxima-revision-base" className="font-semibold">
        Próxima revisión de la base de licitud
      </h3>
      <p className="text-sm text-gray-700">
        Fecha en que volverás a revisar la base de licitud de esta finalidad
        {current ? `: «${current.purpose_text}»` : ""}. Aparece en «Novedades y vencimientos» del
        Panel principal. No cambia el expediente ni sus versiones registradas.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {current === null && !error ? (
        <p role="status" className="text-sm">
          Consultando la fecha…
        </p>
      ) : (
        current && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="block font-medium text-gray-700">Próxima revisión</span>
              <input
                type="date"
                value={value}
                min="2020-01-01"
                max="2100-12-31"
                disabled={readOnly || busy}
                onChange={(e) => {
                  setValue(e.target.value);
                  setSaved("");
                }}
                className="mt-1 rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            {!readOnly && (
              <>
                <button
                  type="button"
                  disabled={busy || !changed || !value}
                  onClick={() => void save(value)}
                  className="rounded-lg border border-blue-800 px-3 py-2 text-sm font-medium text-blue-900 disabled:opacity-50"
                >
                  Guardar fecha
                </button>
                {current.next_review_at && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void save(null)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
                  >
                    Quitar fecha
                  </button>
                )}
              </>
            )}
          </div>
        )
      )}
      {current?.next_review_at && current.set_at && (
        <p className="text-xs text-gray-600" data-testid="proxima-revision-autoria">
          Fijada{current.set_by_name ? ` por ${current.set_by_name}` : ""} el {dmy(current.set_at)}.
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm text-green-800">
          {saved}
        </p>
      )}
    </section>
  );
}
