"use client";
import { useEffect, useId, useState } from "react";
import { documentIdentity } from "@/lib/licitud/document-identity";
import type { DocumentKey, StatusScope } from "@/lib/licitud/document-status";
import { loadCurrentVersion, type CurrentVersionState } from "@/lib/licitud/current-version";

// «Ver última versión registrada»: panel de solo lectura que se abre desde un formulario. Muestra
// qué quedó registrado la última vez, sin editar nada. Para cambiar algo se edita el borrador y se
// registra una versión nueva; el detalle completo está en Versiones registradas.
export function LastVersionPanel({
  document,
  scope,
  reloadKey,
  onOpen,
}: {
  document: DocumentKey;
  scope: () => Promise<StatusScope>;
  reloadKey: string;
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<CurrentVersionState | null>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    let live = true;
    setState(null);
    (async () => {
      const found = await loadCurrentVersion(await scope(), document);
      if (live) setState(found);
    })().catch(() => live && setState({ key: document, state: "error", total: 0 }));
    return () => {
      live = false;
    };
    // scope se recrea en cada render; solo importa cuándo se abre, el documento o lo guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, document, reloadKey]);
  const id = documentIdentity[document];
  return (
    <section
      aria-label={`Última versión registrada de ${id.name}`}
      data-testid="last-version"
      className={`space-y-2 rounded border border-l-8 bg-white p-3 ${id.stripe}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className="rounded border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        onClick={() => setOpen(!open)}
      >
        {open ? "Ocultar última versión registrada" : "Ver última versión registrada"}
      </button>
      <div id={panelId} hidden={!open} className="space-y-2" aria-live="polite">
        {open && (
          <>
            <p className="text-sm">
              Solo lectura. Para cambiar algo, edita el borrador y registra una versión nueva.
            </p>
            {!state && <p>Consultando la última versión registrada…</p>}
            {state?.state === "error" && (
              <p role="alert">No se pudo consultar la última versión registrada.</p>
            )}
            {state?.state === "none" && (
              <p data-testid="last-version-none">
                Todavía no hay versiones registradas de {id.name}.
              </p>
            )}
            {state?.state === "ok" && state.latest && (
              <>
                <p className="font-medium" data-testid="last-version-latest">
                  {id.name} · versión {state.latest.version}
                  {state.latest.date && ` · registrada el ${state.latest.date}`}
                </p>
                <p className="text-sm">
                  {state.acceptedIsLatest
                    ? "Esta versión está aceptada por la organización."
                    : state.latest.text || "Sin más antecedentes."}
                </p>
                {state.accepted && !state.acceptedIsLatest && (
                  <p className="text-sm">
                    Última aceptada: versión {state.accepted.version}
                    {state.accepted.date && ` · el ${state.accepted.date}`}.
                  </p>
                )}
                <p className="text-sm">
                  {state.total === 1
                    ? "Hay 1 versión registrada."
                    : `Hay ${state.total} versiones registradas.`}
                </p>
              </>
            )}
            <button
              type="button"
              className="rounded border border-blue-800 bg-white px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              onClick={onOpen}
            >
              Abrir en Versiones registradas
            </button>
          </>
        )}
      </div>
    </section>
  );
}
