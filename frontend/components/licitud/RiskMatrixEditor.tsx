"use client";
import { useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import {
  levelLabels,
  ratingLevel,
  type ControlRating,
  type RiskRating,
} from "@/lib/api/assessment-support";
import {
  cellLabel,
  cellLevel,
  clearPoint,
  documentMeasures,
  hasPoint,
  probabilityLabels,
  impactLabels,
  probabilityToRow,
  reductionAdvice,
  rowToProbability,
  setPoint,
  stageLock,
  stages,
  type StageKey,
} from "@/lib/licitud/risk-matrix";
import { RatingSelects, TextField } from "./risk-fields";

const levelCell: Record<string, string> = {
  bajo: "bg-green-100 text-slate-900",
  medio: "bg-yellow-100 text-slate-900",
  alto: "bg-orange-200 text-slate-900",
  muy_alto: "bg-red-200 text-slate-900",
};
const levelChip: Record<string, string> = {
  bajo: "border-green-600 bg-green-50 text-green-950",
  medio: "border-amber-600 bg-amber-50 text-amber-950",
  alto: "border-orange-600 bg-orange-50 text-orange-950",
  muy_alto: "border-red-600 bg-red-50 text-red-950",
};
const stageMarker: Record<StageKey, string> = {
  inherent: "bg-blue-800 text-white",
  projected: "bg-purple-700 text-white",
  residual: "bg-slate-900 text-white",
};
const stageStroke: Record<StageKey, string> = {
  inherent: "#1e40af",
  projected: "#7e22ce",
  residual: "#0f172a",
};

type Props = {
  risks: RiskRating[];
  controls: ControlRating[];
  measures: unknown;
  descriptions: Record<string, string>;
  disabled: boolean;
  onRisk: (index: number, next: RiskRating) => void;
  onOpenControls: () => void;
};

/** Flechas punteadas entre las etapas valoradas del riesgo elegido (coordenadas 0–4). */
function Arrows({ risk }: { risk: RiskRating }) {
  const points = stages
    .filter((s) => hasPoint(risk[s.key]))
    .map((s) => ({
      key: s.key,
      x: (risk[s.key].impact as number) - 0.5,
      y: probabilityToRow(risk[s.key].probability as number) + 0.5,
    }));
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 4 4"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {points.slice(0, -1).map((from, i) => {
        const to = points[i + 1];
        const dx = to.x - from.x,
          dy = to.y - from.y,
          length = Math.hypot(dx, dy);
        if (length < 0.05) return null;
        const ux = dx / length,
          uy = dy / length,
          gap = Math.min(0.28, length / 3);
        const x1 = from.x + ux * gap,
          y1 = from.y + uy * gap,
          x2 = to.x - ux * gap,
          y2 = to.y - uy * gap;
        const head = 0.14,
          wing = 0.08;
        const bx = x2 - ux * head,
          by = y2 - uy * head;
        return (
          <g key={`${from.key}-${to.key}`} stroke={stageStroke[to.key]} fill={stageStroke[to.key]}>
            <line x1={x1} y1={y1} x2={bx} y2={by} strokeWidth={0.04} strokeDasharray="0.12 0.1" />
            <polygon
              points={`${x2},${y2} ${bx - uy * wing},${by + ux * wing} ${bx + uy * wing},${by - ux * wing}`}
              strokeWidth={0}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function RiskMatrixEditor(props: Props) {
  const { risks, controls, disabled } = props;
  const measures = documentMeasures(props.measures);
  const [selected, setSelected] = useState(0);
  const [stageKey, setStageKey] = useState<StageKey>("inherent");
  const [announcement, setAnnouncement] = useState("");
  const dragged = useRef<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const lockId = useId(),
    stageHelpId = useId();
  if (!risks.length) return null;
  const index = Math.min(selected, risks.length - 1);
  const risk = risks[index];
  const stage = stages.find((s) => s.key === stageKey)!;
  const rating = risk[stageKey];
  const lock = stageLock(stageKey, risk, measures, controls);
  const advice = reductionAdvice(risk, measures, controls);
  const residualReasons = stageLock(
    "residual",
    { ...risk, residual: clearPoint(risk.residual) },
    measures,
    controls
  ).reasons;
  const staleResidual = hasPoint(risk.residual) && residualReasons.length > 0;
  const level = ratingLevel(rating);

  function place(target: number, probability: number, impact: number, key: StageKey) {
    const item = risks[target];
    const state = stageLock(key, item, measures, controls);
    if (disabled || state.locked) return;
    props.onRisk(target, {
      ...item,
      [key]: setPoint(item[key], probability as 1 | 2 | 3 | 4, impact as 1 | 2 | 3 | 4),
    });
    setAnnouncement(
      `${item.risk_id}, ${stages.find((s) => s.key === key)!.short}: ${cellLabel(
        probability,
        impact,
        levelLabels[cellLevel(probability, impact)]
      )}.`
    );
  }
  function remove() {
    if (disabled) return;
    props.onRisk(index, { ...risk, [stageKey]: clearPoint(rating) });
    setAnnouncement(`${risk.risk_id}, ${stage.short}: valoración quitada.`);
  }
  function drop(event: DragEvent, probability: number, impact: number) {
    event.preventDefault();
    const target = dragged.current;
    dragged.current = null;
    if (target === null || disabled) return;
    setSelected(target);
    place(target, probability, impact, stageKey);
  }
  function arrows(event: KeyboardEvent<HTMLButtonElement>, row: number, col: number) {
    const delta: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = delta[event.key];
    if (!step) return;
    const nextRow = Math.min(3, Math.max(0, row + step[0])),
      nextCol = Math.min(3, Math.max(0, col + step[1]));
    event.preventDefault();
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-cell="${nextRow}-${nextCol}"]`)
      ?.focus();
  }

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
      <nav aria-label="Riesgos descritos" className="min-w-0 space-y-2">
        <h3 className="font-semibold">Riesgos descritos</h3>
        <p className="text-sm text-slate-700">
          Elige un riesgo y colócalo en la matriz con un clic en la celda o arrastrándolo.
        </p>
        <ul className="space-y-2">
          {risks.map((item, i) => (
            <li
              key={item.risk_id}
              draggable={!disabled}
              onDragStart={(event) => {
                dragged.current = i;
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", item.risk_id);
              }}
              onDragEnd={() => {
                dragged.current = null;
              }}
              className={`rounded border p-2 ${
                i === index ? "border-blue-800 bg-blue-50" : "border-slate-300 bg-white"
              }`}
            >
              <button
                type="button"
                aria-pressed={i === index}
                aria-label={`Elegir riesgo ${item.risk_id}`}
                className="block w-full text-left"
                onClick={() => setSelected(i)}
              >
                <span className="font-semibold">
                  {i + 1}. {item.risk_id}
                </span>
                {props.descriptions[item.risk_id] && (
                  <span className="mt-1 block text-sm text-slate-700">
                    {props.descriptions[item.risk_id].slice(0, 90)}
                  </span>
                )}
              </button>
              <span className="mt-2 flex flex-wrap items-center gap-1 text-sm">
                {stages.map((s, n) => {
                  const lvl = ratingLevel(item[s.key]);
                  return (
                    <span key={s.key} className="inline-flex items-center gap-1">
                      {n > 0 && <span aria-hidden="true">→</span>}
                      <span
                        className={`rounded border px-2 py-0.5 ${levelChip[lvl] ?? "border-slate-400 bg-slate-100 text-slate-900"}`}
                      >
                        {s.n}. {lvl === "sin_resolver" ? "Sin valorar" : levelLabels[lvl]}
                      </span>
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 space-y-3">
        <h3 className="rounded bg-blue-100 p-2 font-semibold">Riesgo {risk.risk_id}</h3>
        <TextField
          help="Describe el daño que podrían sufrir las personas si el riesgo ocurre. Es el texto que respalda el nivel de impacto que elijas en la matriz."
          label={`${risk.risk_id} — Impacto en las personas`}
          value={risk.harm}
          onChange={(harm) => props.onRisk(index, { ...risk, harm })}
        />
        <div role="group" aria-label="Etapa de la valoración" className="flex flex-wrap gap-2">
          {stages.map((s) => {
            const state = stageLock(s.key, risk, measures, controls);
            const active = s.key === stageKey;
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={active}
                aria-disabled={state.locked}
                aria-describedby={state.locked ? lockId : undefined}
                className={`rounded border px-3 py-2 text-left ${
                  active
                    ? "border-blue-800 bg-blue-800 text-white"
                    : state.locked
                      ? "border-slate-300 bg-slate-100 text-slate-700"
                      : "border-slate-400 bg-white text-slate-900"
                }`}
                onClick={() => setStageKey(s.key)}
              >
                {s.n}. {s.short}
                {state.locked ? " · Bloqueada" : ""}
              </button>
            );
          })}
        </div>
        <p id={stageHelpId} className="rounded bg-blue-50 p-3">
          {stage.help}
        </p>
        {lock.locked && (
          <div id={lockId} className="rounded border border-amber-400 bg-amber-50 p-3">
            <p className="font-semibold">
              Bloqueada: el residual actual verificado exige controles ya comprobados.
            </p>
            <ul className="list-disc pl-5">
              {lock.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            <button
              type="button"
              className="mt-2 rounded border border-slate-500 bg-white px-3 py-1"
              onClick={props.onOpenControls}
            >
              Abrir controles y verificación
            </button>
          </div>
        )}
        {stageKey === "residual" && staleResidual && !lock.locked && (
          <p role="note" className="rounded border border-amber-400 bg-amber-50 p-3">
            Esta valoración ya no cumple las condiciones del residual actual verificado:{" "}
            {residualReasons.join(" ")} El servidor la rechazará al guardar; quítala o completa los
            controles.
          </p>
        )}
        <div className="min-w-0">
          <div className="mx-auto flex max-w-md items-stretch gap-1">
            <div
              aria-hidden="true"
              className="grid w-14 shrink-0 grid-rows-4 gap-1 text-right text-xs text-slate-700 sm:w-16 sm:text-sm"
            >
              {[0, 1, 2, 3].map((row) => (
                <span key={row} className="flex items-center justify-end">
                  {probabilityLabels[rowToProbability(row) - 1]}
                </span>
              ))}
            </div>
            <div
              ref={gridRef}
              role="group"
              aria-label={`Matriz de valoración de ${risk.risk_id}, etapa ${stage.short}`}
              className="relative aspect-square min-w-0 flex-1"
            >
              <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-1">
                {[0, 1, 2, 3].map((row) =>
                  [0, 1, 2, 3].map((col) => {
                    const probability = rowToProbability(row),
                      impact = col + 1;
                    const lvl = cellLevel(probability, impact);
                    const chosen = rating.probability === probability && rating.impact === impact;
                    const here = stages.filter(
                      (s) =>
                        risk[s.key].probability === probability && risk[s.key].impact === impact
                    );
                    const others = risks
                      .map((item, i) => ({ item, i }))
                      .filter(
                        ({ i, item }) =>
                          i !== index &&
                          item[stageKey].probability === probability &&
                          item[stageKey].impact === impact
                      );
                    return (
                      <button
                        key={`${row}-${col}`}
                        type="button"
                        data-cell={`${row}-${col}`}
                        aria-label={cellLabel(probability, impact, levelLabels[lvl])}
                        aria-pressed={chosen}
                        aria-disabled={lock.locked}
                        onClick={() => place(index, probability, impact, stageKey)}
                        onKeyDown={(event) => arrows(event, row, col)}
                        onDragOver={(event) => {
                          if (!disabled) event.preventDefault();
                        }}
                        onDrop={(event) => drop(event, probability, impact)}
                        className={`relative flex min-h-0 flex-col items-center justify-start rounded border p-1 text-xs font-semibold sm:text-sm ${levelCell[lvl]} ${
                          chosen
                            ? "border-4 border-blue-900"
                            : "border-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <span>{levelLabels[lvl]}</span>
                        <span className="mt-auto flex flex-wrap justify-center gap-0.5">
                          {others.map(({ item, i }) => (
                            <span
                              key={item.risk_id}
                              aria-hidden="true"
                              title={item.risk_id}
                              className="rounded-full border border-slate-600 bg-white px-1 text-[10px] text-slate-900"
                            >
                              {i + 1}
                            </span>
                          ))}
                          {here.map((s) => (
                            <span
                              key={s.key}
                              aria-hidden="true"
                              className={`rounded-full px-1.5 text-[11px] ${stageMarker[s.key]}`}
                            >
                              {s.n}
                            </span>
                          ))}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              <Arrows risk={risk} />
            </div>
          </div>
          <div aria-hidden="true" className="mx-auto mt-1 flex max-w-md gap-1">
            <span className="w-14 shrink-0 sm:w-16" />
            <span className="grid min-w-0 flex-1 grid-cols-4 gap-1">
              {impactLabels.map((text) => (
                <span key={text} className="text-center text-xs text-slate-700 sm:text-sm">
                  {text}
                </span>
              ))}
            </span>
          </div>
          <p aria-hidden="true" className="text-center text-sm font-semibold text-slate-700">
            Filas: probabilidad · Columnas: impacto en las personas
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded border border-slate-300 bg-white p-3">
          <span className="font-semibold">Valoración elegida ({stage.short}):</span>
          {hasPoint(rating) ? (
            <>
              <span
                className={`rounded border px-2 py-0.5 ${levelChip[level] ?? ""}`}
                data-testid="chosen-level"
              >
                {levelLabels[level]}
              </span>
              <span>
                Probabilidad {probabilityLabels[(rating.probability as number) - 1]} · Impacto{" "}
                {impactLabels[(rating.impact as number) - 1]}
              </span>
              <button
                type="button"
                className="rounded border border-slate-500 bg-white px-3 py-1"
                onClick={remove}
              >
                Quitar valoración
              </button>
            </>
          ) : (
            <span>Sin valorar. Elige una celda de la matriz.</span>
          )}
        </div>
        {advice.length > 0 && stageKey === "residual" && (
          <ul
            role="note"
            className="list-disc rounded border border-amber-400 bg-amber-50 p-3 pl-8"
          >
            {advice.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        )}
        <TextField
          help="Explica los antecedentes que justifican los niveles elegidos y lo que falta verificar. Elegir un nivel no sustituye su fundamento ni acredita una aprobación."
          label={`${risk.risk_id} — ${stage.label} — Fundamento`}
          value={rating.rationale}
          onChange={(rationale) =>
            props.onRisk(index, { ...risk, [stageKey]: { ...rating, rationale } })
          }
        />
        <details className="rounded border p-3">
          <summary>Elegir con listas ({risk.risk_id})</summary>
          <div className="mt-3 space-y-3">
            <p className="text-sm text-slate-700">
              Es la misma valoración que la matriz, para elegirla sin arrastrar ni apuntar.
            </p>
            {stages.map((s) => (
              <RatingSelects
                key={s.key}
                label={`${risk.risk_id} — ${s.label}`}
                help={s.help}
                value={risk[s.key]}
                onChange={(next) =>
                  props.onRisk(index, {
                    ...risk,
                    [s.key]: { ...next, rationale: risk[s.key].rationale },
                  })
                }
              />
            ))}
          </div>
        </details>
        <details className="rounded border p-3">
          <summary>Más datos de {risk.risk_id}: frecuencia, acción, responsable y revisión</summary>
          <div className="mt-3 space-y-3">
            <TextField
              help="Explica con qué frecuencia puede ocurrir el suceso y en qué condiciones se exponen las personas. Distingue antecedentes disponibles de supuestos pendientes de comprobar."
              label={`${risk.risk_id} — Antecedentes de frecuencia y exposición`}
              value={risk.frequency_context}
              onChange={(frequency_context) => props.onRisk(index, { ...risk, frequency_context })}
            />
            <TextField
              label={`${risk.risk_id} — Acción de tratamiento`}
              value={risk.action}
              onChange={(action) => props.onRisk(index, { ...risk, action })}
            />
            <TextField
              label={`${risk.risk_id} — Responsable ficticio`}
              value={risk.owner_reference}
              onChange={(owner_reference) => props.onRisk(index, { ...risk, owner_reference })}
            />
            <TextField
              label={`${risk.risk_id} — Fecha de revisión`}
              value={risk.review_on ?? ""}
              type="date"
              onChange={(review_on) =>
                props.onRisk(index, { ...risk, review_on: review_on || null })
              }
            />
          </div>
        </details>
      </div>
    </div>
  );
}
