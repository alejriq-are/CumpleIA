"use client";
import { useId } from "react";
import type { RiskEvaluation } from "@/lib/api/assessment-support";
import {
  effectiveResidual,
  effectiveRiskLevel,
  globalResidual,
  residualLevelLabels,
  residualRows,
} from "@/lib/licitud/residual-check";

type Value = Record<string, unknown>;
const levels = ["bajo", "medio", "alto", "muy_alto", "sin_resolver"];
const inherentLevels = ["bajo", "medio", "alto", "muy_alto"];
function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

// Una ficha por riesgo registrado: nivel residual, fundamento y seguimiento. La valoración
// guardada es solo una referencia; la persona decide el nivel de cada riesgo.
export function ResidualPerRisk({
  value,
  valuation,
  onChange,
}: {
  value: Value;
  valuation?: RiskEvaluation | null;
  onChange: (v: Value) => void;
}) {
  const id = useId();
  const risks = Array.isArray(value.risks) ? (value.risks as Value[]) : [];
  const reference = residualRows(value, valuation);
  // Sin riesgos registrados, la tabla resumen ya lo explica.
  if (!risks.length) return null;
  function update(index: number, patch: Value) {
    const next = {
      ...value,
      risks: risks.map((risk, i) => (i === index ? { ...risk, ...patch } : risk)),
    };
    const computed = globalResidual(next);
    onChange(computed ? { ...next, residual_risk_level: computed } : next);
  }
  return (
    <section aria-label="Conclusión residual por riesgo" className="space-y-3">
      <h3 className="text-lg font-semibold">Conclusión residual por riesgo</h3>
      <p>
        Concluye el riesgo que permanece en cada riesgo, con su fundamento y su seguimiento. La
        valoración guardada es solo una referencia; el nivel lo decides tú.
      </p>
      <p className="rounded border border-slate-300 bg-slate-50 p-3 text-sm">
        Un riesgo «Sin resolver» o sin concluir cuenta en la conclusión global con su nivel
        inherente: mientras no haya medidas de control y mitigación valoradas, el residual es igual
        al inherente. Si tampoco declaras el nivel inherente, se asume Alto. La conclusión global es
        el nivel más alto entre los riesgos.
      </p>
      {risks.map((risk, index) => {
        const code = text(risk.risk_id).trim();
        const name = code || `Riesgo ${index + 1} sin identificador`;
        const row = reference[index];
        const level = text(risk.residual_level);
        const suggested = row ? effectiveResidual(row) : null;
        const inherent = text(risk.inherent_level);
        const suggestedInherent = row?.inherent ?? null;
        const counts = effectiveRiskLevel(risk);
        return (
          <fieldset key={index} className="space-y-3 rounded border p-3">
            <legend className="font-semibold">{name}</legend>
            {text(risk.description).trim() && (
              <p className="text-sm text-slate-700">{text(risk.description)}</p>
            )}
            <p className="text-sm">
              {valuation?.current
                ? `Valoración guardada: residual previsto ${
                    row?.projected ? residualLevelLabels[row.projected] : "sin valorar"
                  }; residual actual verificado ${
                    row?.residual ? residualLevelLabels[row.residual] : "sin valorar"
                  }.`
                : "Este riesgo no tiene una valoración vigente de referencia."}
            </p>
            <label className="block">
              Nivel inherente de {name}
              <select
                aria-label={`Nivel inherente de ${name}`}
                aria-describedby={`${id}-${index}-inherent`}
                className="block w-full rounded border p-2"
                value={inherent}
                onChange={(e) => update(index, { inherent_level: e.target.value || null })}
              >
                <option value="">Sin declarar</option>
                {inherentLevels.map((code) => (
                  <option key={code} value={code}>
                    {residualLevelLabels[code]}
                  </option>
                ))}
              </select>
              <span
                id={`${id}-${index}-inherent`}
                className="mt-1 block text-sm font-normal text-slate-700"
              >
                Nivel del riesgo antes de cualquier medida. Se usa como nivel de este riesgo
                mientras su residual esté sin resolver o sin concluir.
              </span>
            </label>
            {suggestedInherent && inherent !== suggestedInherent && (
              <button
                type="button"
                aria-label={`Usar el nivel inherente de la valoración para ${name}`}
                onClick={() => update(index, { inherent_level: suggestedInherent })}
              >
                Usar el nivel inherente de la valoración ({residualLevelLabels[suggestedInherent]})
              </button>
            )}
            <label className="block">
              Nivel residual de {name}
              <select
                aria-label={`Nivel residual de ${name}`}
                className="block w-full rounded border p-2"
                value={level}
                onChange={(e) => update(index, { residual_level: e.target.value || null })}
              >
                <option value="">Sin concluir</option>
                {levels.map((code) => (
                  <option key={code} value={code}>
                    {residualLevelLabels[code]}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm" aria-label={`Nivel que cuenta en la global para ${name}`}>
              En la conclusión global este riesgo cuenta como{" "}
              <strong>{residualLevelLabels[counts.level]}</strong>
              {counts.source === "residual"
                ? " (su residual)."
                : counts.source === "sin_inherente"
                  ? ": sin residual ni nivel inherente, se asume Alto."
                  : " (su nivel inherente, porque aún no tiene medidas valoradas)."}
            </p>
            {suggested && level !== suggested && (
              <button
                type="button"
                aria-label={`Usar el nivel de la valoración para ${name}`}
                onClick={() => update(index, { residual_level: suggested })}
              >
                Usar el nivel de la valoración ({residualLevelLabels[suggested]})
              </button>
            )}
            <label className="block">
              Fundamento del residual de {name}
              <textarea
                aria-label={`Fundamento del residual de ${name}`}
                aria-describedby={`${id}-${index}-basis`}
                className="block w-full rounded border p-2"
                value={text(risk.residual_assessment_analysis)}
                onChange={(e) =>
                  update(index, { residual_assessment_analysis: e.target.value || null })
                }
              />
              <span
                id={`${id}-${index}-basis`}
                className="mt-1 block text-sm font-normal text-slate-700"
              >
                Explica qué riesgo permanece después de las medidas y qué falta comprobar. Distingue
                una reducción esperada de una reducción verificada.
              </span>
            </label>
            <label className="block">
              Seguimiento de {name}
              <textarea
                aria-label={`Seguimiento de ${name}`}
                aria-describedby={`${id}-${index}-follow`}
                className="block w-full rounded border p-2"
                value={text(risk.residual_follow_up)}
                onChange={(e) => update(index, { residual_follow_up: e.target.value || null })}
              />
              <span
                id={`${id}-${index}-follow`}
                className="mt-1 block text-sm font-normal text-slate-700"
              >
                Qué se vigilará de este riesgo después de las medidas y cuándo se revisará.
              </span>
            </label>
          </fieldset>
        );
      })}
    </section>
  );
}
