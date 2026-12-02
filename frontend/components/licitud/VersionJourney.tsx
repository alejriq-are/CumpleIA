"use client";
import { useEffect, useState } from "react";
import type { VersionScope } from "@/lib/api/eipd-versions";
import {
  journeySteps,
  loadJourney,
  type JourneyData,
  type JourneyKind,
  type JourneyStep,
} from "@/lib/licitud/version-journey";
import { focusDocumentSection } from "./document-focus";

// «Recorrido de la versión»: muestra en qué paso va la versión abierta y lleva a cada
// bloque. Es solo lectura y no sustituye los formularios de revisión y decisión.
const tone: Record<JourneyStep["state"], string> = {
  done: "border-green-300 bg-green-50",
  missing: "border-amber-300 bg-amber-50",
  waiting: "border-slate-300 bg-white",
  unknown: "border-slate-300 bg-white",
  locked: "border-slate-300 bg-slate-100 text-slate-700",
};
export function VersionJourney({
  kind,
  versionId,
  registeredAt,
  scope,
  targets,
}: {
  kind: JourneyKind;
  versionId: string;
  registeredAt: string;
  scope: () => Promise<VersionScope>;
  // Identificadores de los bloques de la versión a los que lleva cada paso.
  targets: Partial<Record<JourneyStep["key"], string>>;
}) {
  const [data, setData] = useState<JourneyData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    setData(null);
    setFailed(false);
    void (async () => {
      try {
        const value = await loadJourney(kind, versionId, await scope());
        if (alive) setData(value);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
    // `scope` cambia de identidad en cada render; la versión es lo que fija la lectura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, versionId]);
  const steps = journeySteps(
    kind,
    registeredAt,
    failed ? { reviews: null, decisions: null } : data
  );
  return (
    <nav aria-label="Recorrido de la versión" data-testid="version-journey">
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => {
          const target = targets[step.key];
          const body = (
            <>
              <span className="block font-semibold">
                {i + 1}. {step.label}
              </span>
              <span className="block text-sm">{step.text}</span>
            </>
          );
          return (
            <li key={step.key} className={`rounded border ${tone[step.state]}`}>
              {target ? (
                <button
                  type="button"
                  className="block min-h-11 w-full rounded p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  onClick={() => focusDocumentSection(document.getElementById(target))}
                >
                  {body}
                </button>
              ) : (
                <div className="p-3">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
