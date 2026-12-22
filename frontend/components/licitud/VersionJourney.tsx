"use client";
import { useEffect, useState, type KeyboardEvent } from "react";
import type { VersionScope } from "@/lib/api/eipd-versions";
import {
  journeyChangedEvent,
  journeySteps,
  loadJourney,
  type JourneyData,
  type RemoteJourneyKind,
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
// Presentación de la franja: la comparten EIPD, Base y fundamento e Infancia. `onStep`
// recibe el paso pulsado; sin él los pasos son solo texto.
export function JourneyStrip({
  steps,
  onStep,
  canStep = () => true,
  selected,
  panelId,
}: {
  steps: JourneyStep[];
  onStep?: (key: JourneyStep["key"]) => void;
  canStep?: (key: JourneyStep["key"]) => boolean;
  // Con `selected` las cajas son pestañas: la elegida se marca y controla su panel.
  selected?: JourneyStep["key"];
  panelId?: (key: JourneyStep["key"]) => string;
}) {
  const tabs = selected !== undefined;
  const enabled = steps.filter((step) => onStep && canStep(step.key)).map((step) => step.key);
  function move(event: KeyboardEvent, key: JourneyStep["key"]) {
    const at = enabled.indexOf(key);
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? enabled[(at + 1) % enabled.length]
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? enabled[(at - 1 + enabled.length) % enabled.length]
          : event.key === "Home"
            ? enabled[0]
            : event.key === "End"
              ? enabled[enabled.length - 1]
              : undefined;
    if (!next) return;
    event.preventDefault();
    onStep?.(next);
    document.getElementById(`journey-tab-${next}`)?.focus();
  }
  return (
    <nav aria-label="Recorrido de la versión" data-testid="version-journey">
      <ol
        role={tabs ? "tablist" : undefined}
        aria-label={tabs ? "Pasos de la versión" : undefined}
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        {steps.map((step, i) => {
          const body = (
            <>
              <span className="block font-semibold">
                {i + 1}. {step.label}
              </span>
              <span className="block text-sm">{step.text}</span>
            </>
          );
          return (
            <li
              key={step.key}
              role={tabs ? "presentation" : undefined}
              className={`rounded border ${tone[step.state]} ${
                tabs && selected === step.key ? "ring-2 ring-blue-700" : ""
              }`}
            >
              {onStep && canStep(step.key) ? (
                <button
                  type="button"
                  id={tabs ? `journey-tab-${step.key}` : undefined}
                  role={tabs ? "tab" : undefined}
                  aria-selected={tabs ? selected === step.key : undefined}
                  aria-controls={tabs && panelId ? panelId(step.key) : undefined}
                  tabIndex={tabs && selected !== step.key ? -1 : undefined}
                  onKeyDown={tabs ? (event) => move(event, step.key) : undefined}
                  className="block min-h-11 w-full rounded p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  onClick={() => onStep(step.key)}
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
export function VersionJourney({
  kind,
  versionId,
  registeredAt,
  scope,
  targets,
  selected,
  onSelect,
}: {
  kind: RemoteJourneyKind;
  versionId: string;
  registeredAt: string;
  scope: () => Promise<VersionScope>;
  // Identificadores de los bloques de la versión a los que lleva cada paso.
  targets: Partial<Record<JourneyStep["key"], string>>;
  // Modo pestañas: si se indica, pulsar un paso lo elige en vez de desplazar la página.
  selected?: JourneyStep["key"];
  onSelect?: (key: JourneyStep["key"]) => void;
}) {
  const [data, setData] = useState<JourneyData | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    setData(null);
    setFailed(false);
  }, [kind, versionId]);
  useEffect(() => {
    const listener = (event: Event) => {
      if ((event as CustomEvent<{ versionId?: string }>).detail?.versionId === versionId)
        setReload((n) => n + 1);
    };
    window.addEventListener(journeyChangedEvent, listener);
    return () => window.removeEventListener(journeyChangedEvent, listener);
  }, [versionId]);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const value = await loadJourney(kind, versionId, await scope());
        if (alive) {
          setData(value);
          setFailed(false);
        }
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
    // `scope` cambia de identidad en cada render; la versión y los avisos fijan la lectura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, versionId, reload]);
  const steps = journeySteps(
    kind,
    registeredAt,
    failed ? { reviews: null, decisions: null } : data
  );
  return (
    <JourneyStrip
      steps={steps}
      canStep={(key) => !!targets[key]}
      selected={selected}
      panelId={(key) => targets[key] ?? ""}
      onStep={(key) => {
        if (onSelect) return onSelect(key);
        const id = targets[key];
        if (id) focusDocumentSection(document.getElementById(id));
      }}
    />
  );
}
