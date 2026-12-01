"use client";
import { useEffect, useState } from "react";
import { documentIdentity } from "@/lib/licitud/document-identity";
import type { DocumentKey, StatusScope } from "@/lib/licitud/document-status";
import {
  loadCurrentVersion,
  scanLimit,
  type CurrentVersionState,
} from "@/lib/licitud/current-version";

// Estado actual de un documento: «Última aceptada» y «En curso». No oculta nada: el historial
// completo sigue debajo, en la lista de versiones de cada documento.
export function CurrentVersionCard({
  document,
  scope,
  reloadKey,
}: {
  document: DocumentKey;
  scope: () => Promise<StatusScope>;
  reloadKey: string;
}) {
  const [state, setState] = useState<CurrentVersionState | null>(null);
  useEffect(() => {
    let live = true;
    setState(null);
    (async () => {
      const found = await loadCurrentVersion(await scope(), document);
      if (live) setState(found);
    })().catch(() => live && setState({ key: document, state: "error", total: 0 }));
    return () => {
      live = false;
    };
    // scope se recrea en cada render; solo importa cuándo cambia el documento o lo guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document, reloadKey]);
  const id = documentIdentity[document];
  const box = `rounded border border-l-8 bg-white p-3 ${id.stripe}`;
  if (!state) return <p data-testid="current-versions">Consultando el estado actual…</p>;
  if (state.state === "error")
    return (
      <p data-testid="current-versions" role="alert">
        No se pudo consultar el estado actual. La lista de versiones sigue disponible.
      </p>
    );
  if (state.state === "none")
    return (
      <p data-testid="current-versions">Todavía no hay versiones registradas de este documento.</p>
    );
  return (
    <section
      aria-label="Estado actual del documento"
      data-testid="current-versions"
      className="space-y-2"
    >
      <h3 className="font-semibold">Estado actual</h3>
      <div className="grid gap-3 md:grid-cols-2">
        <div className={box} data-testid="current-accepted">
          <p className="font-medium">Última aceptada</p>
          {document === "infancia" ? (
            <p className="text-sm">
              El estado de aceptación de infancia se consulta en cada versión, con sus revisiones y
              decisiones.
            </p>
          ) : state.accepted ? (
            <>
              <p className="text-sm">
                Versión {state.accepted.version}
                {state.accepted.date && ` · aceptada el ${state.accepted.date}`}
                {state.accepted.reference && ` · acta ${state.accepted.reference}`}
              </p>
              <p className="text-sm">
                {state.accepted.match === "ok" &&
                  "Sin diferencias detectadas con el material actual."}
                {state.accepted.match === "revisar" &&
                  `Requiere nueva revisión: ${state.accepted.why}.`}
                {state.accepted.match === "sin_dato" &&
                  "La correspondencia con el material actual se comprueba al consultar la versión."}
              </p>
            </>
          ) : (
            <p className="text-sm">
              {state.capped
                ? `Ninguna entre las últimas ${scanLimit} versiones; el historial las muestra todas.`
                : "Ninguna versión aceptada todavía."}
            </p>
          )}
        </div>
        <div className={box} data-testid="current-latest">
          <p className="font-medium">{state.acceptedIsLatest ? "Última registrada" : "En curso"}</p>
          {state.latest && (
            <p className="text-sm">
              Versión {state.latest.version}
              {state.latest.date && ` · registrada el ${state.latest.date}`}
              {state.latest.text && ` · ${state.latest.text}`}
              {state.acceptedIsLatest && " · es la versión aceptada"}
            </p>
          )}
        </div>
      </div>
      <p className="text-sm">
        {state.total === 1 ? "1 versión registrada." : `${state.total} versiones registradas.`}{" "}
        Todas se conservan y se consultan en el historial. Aceptar no activa la EIPD.
      </p>
    </section>
  );
}
