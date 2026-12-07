"use client";
import { useEffect, useId } from "react";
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
  // El nivel inherente se define en Valorar riesgos: aquí solo se copia al documento, sin
  // pedirlo de nuevo. Solo cuando hay una valoración vigente con ese nivel.
  function withInherent(list: Value[]): Value[] {
    return list.map((risk, i) => {
      const fromValuation = reference[i]?.inherent;
      return fromValuation && risk.inherent_level !== fromValuation
        ? { ...risk, inherent_level: fromValuation }
        : risk;
    });
  }
  function update(index: number, patch: Value) {
    const edited = {
      ...value,
      risks: risks.map((risk, i) => (i === index ? { ...risk, ...patch } : risk)),
    };
    // Escribir fundamento o seguimiento no activa el modo por riesgo: solo un nivel lo activa.
    if (globalResidual(edited) === null) return onChange(edited);
    const next = { ...edited, risks: withInherent(edited.risks) };
    onChange({ ...next, residual_risk_level: globalResidual(next) });
  }
  // Con el documento ya en modo por riesgo, mantiene el inherente al día con la valoración
  // vigente. Un documento anterior no cambia hasta que se concluya un riesgo.
  const outOfSync = risks.some((risk, i) => {
    const fromValuation = reference[i]?.inherent;
    return Boolean(fromValuation) && risk.inherent_level !== fromValuation;
  });
  const perRiskMode = globalResidual(value) !== null;
  useEffect(() => {
    if (!outOfSync || !perRiskMode) return;
    const next = { ...value, risks: withInherent(risks) };
    const computed = globalResidual(next);
    onChange(computed ? { ...next, residual_risk_level: computed } : next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outOfSync, perRiskMode]);
  // Sin riesgos registrados, la tabla resumen ya lo explica.
  if (!risks.length) return null;
  return (
    <section aria-label="Conclusión residual por riesgo" className="space-y-3">
      <h3 className="text-lg font-semibold">Conclusión residual por riesgo</h3>
      <p>
        Concluye el riesgo que permanece en cada riesgo, con su fundamento y su seguimiento. La
        valoración guardada es solo una referencia; el nivel lo decides tú.
      </p>
      <p className="rounded border border-slate-300 bg-slate-50 p-3 text-sm">
        Un riesgo «Sin resolver» o sin concluir cuenta en la conclusión global con su nivel
        inherente, el de Valorar riesgos: mientras no haya medidas de control y mitigación
        valoradas, el residual es igual al inherente. Si ese riesgo no tiene nivel inherente
        valorado, se asume Alto. La conclusión global es el nivel más alto entre los riesgos.
      </p>
      {risks.map((risk, index) => {
        const code = text(risk.risk_id).trim();
        const name = code || `Riesgo ${index + 1} sin identificador`;
        const row = reference[index];
        const level = text(risk.residual_level);
        const suggested = row ? effectiveResidual(row) : null;
        const inherentShown = row?.inherent ?? (text(risk.inherent_level) || null);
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
            <p className="text-sm" aria-label={`Nivel inherente de ${name}`}>
              <strong>Nivel inherente:</strong>{" "}
              {inherentShown
                ? `${residualLevelLabels[inherentShown]}${
                    valuation?.current ? " (según Valorar riesgos)." : "."
                  }`
                : "sin valorar."}{" "}
              {!valuation?.current && inherentShown
                ? "La valoración guardada ya no está vigente o no se consultó: se conserva el último nivel copiado; revísalo en Valorar riesgos."
                : !inherentShown
                  ? "Este riesgo no tiene nivel inherente valorado; mientras no lo valores en Valorar riesgos y no concluyas su residual, cuenta como Alto."
                  : "Se define en Valorar riesgos; aquí no se edita."}
            </p>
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
