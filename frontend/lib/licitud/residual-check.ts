import type { RiskEvaluation } from "@/lib/api/assessment-support";

type Value = Record<string, unknown>;
export type ResidualRow = {
  riskId: string;
  description: string;
  projected: string | null;
  residual: string | null;
  measures: { id: string; implemented: string }[];
  hasResidualAnalysis: boolean;
  /** Conclusión escrita para este riesgo en la ficha; null si aún no se concluyó. */
  conclusion: string | null;
};
export const residualLevelLabels: Record<string, string> = {
  bajo: "Bajo",
  medio: "Medio",
  alto: "Alto",
  muy_alto: "Muy alto",
  sin_resolver: "Sin resolver",
};

const order = ["bajo", "medio", "alto", "muy_alto"];
const answers: Record<string, string> = { si: "Sí", no: "No", pendiente: "Pendiente" };

function rows(value: unknown): Value[] {
  return Array.isArray(value)
    ? value.filter((item): item is Value =>
        Boolean(item && typeof item === "object" && !Array.isArray(item))
      )
    : [];
}
function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
function resolved(level: string | undefined): string | null {
  return level && order.includes(level) ? level : null;
}

/** Una fila por riesgo registrado, con lo ya guardado en los pasos 3, 4 y 5. Solo lectura. */
export function residualRows(value: Value, valuation?: RiskEvaluation | null): ResidualRow[] {
  const current = valuation?.current ? valuation : null;
  const measures = rows(value.measures);
  return rows(value.risks).map((risk) => {
    const riskId = str(risk.risk_id);
    const result = current?.result.risks.find((item) => item.risk_id === riskId);
    return {
      riskId,
      description: str(risk.description),
      projected: riskId ? resolved(result?.projected) : null,
      residual: riskId ? resolved(result?.residual) : null,
      measures: riskId
        ? measures
            .filter((m) => Array.isArray(m.risk_ids) && m.risk_ids.includes(riskId))
            .map((m) => {
              const implemented = m.implemented as Value | null | undefined;
              return {
                id: str(m.measure_id) || "Sin identificador",
                implemented: answers[str(implemented?.answer)] ?? "Sin declarar",
              };
            })
        : [],
      hasResidualAnalysis: Boolean(str(risk.residual_assessment_analysis)),
      conclusion: str(risk.residual_level) || null,
    };
  });
}

/** Nivel que se considera para cada riesgo: el actual verificado si existe; si no, el previsto. */
export function effectiveResidual(row: ResidualRow): string | null {
  return row.residual ?? row.projected;
}

/**
 * Avisos cuando la conclusión general elegida no coincide con la valoración guardada.
 * No cambian ni bloquean nada: señalan qué revisar.
 */
export function residualLevelWarnings(value: Value, valuation?: RiskEvaluation | null): string[] {
  if (globalResidual(value) !== null) return perRiskWarnings(value, valuation);
  const chosen = str(value.residual_risk_level);
  if (chosen !== "no_alto" && chosen !== "alto") return [];
  const list = residualRows(value, valuation);
  if (!list.length) return [];
  const label = (row: ResidualRow) => row.riskId || "Sin identificador";
  if (chosen === "no_alto") {
    if (!valuation?.current)
      return [
        "Elegiste «No alto», pero no hay una valoración vigente de los riesgos. Completa y guarda Valorar riesgos antes de concluir.",
      ];
    const high = list.filter((row) => ["alto", "muy_alto"].includes(effectiveResidual(row) ?? ""));
    const open = list.filter((row) => effectiveResidual(row) === null);
    const out: string[] = [];
    if (high.length)
      out.push(
        `Elegiste «No alto», pero la valoración guardada muestra residual alto o muy alto en: ${high.map(label).join(", ")}.`
      );
    if (open.length)
      out.push(
        `Elegiste «No alto», pero estos riesgos no tienen residual valorado: ${open.map(label).join(", ")}.`
      );
    return out;
  }
  if (valuation?.current) {
    const levels = list.map(effectiveResidual);
    if (levels.every((level) => level !== null && !["alto", "muy_alto"].includes(level)))
      return [
        "Elegiste «Alto», pero la valoración guardada no muestra residual alto en ningún riesgo. Revisa que la conclusión y la valoración coincidan.",
      ];
  }
  return [];
}

// Un riesgo sin nivel, «sin resolver», alto o muy alto hace que la conclusión global sea Alto.
const heavy = ["sin_resolver", "alto", "muy_alto"];
/**
 * Conclusión global calculada: el peor de los riesgos. Devuelve null en el modo anterior
 * (ningún riesgo tiene nivel), donde la conclusión global sigue siendo manual. Debe coincidir
 * con la regla del servidor, que es quien la fija al guardar.
 */
export function globalResidual(value: Value): "no_alto" | "alto" | null {
  const list = rows(value.risks);
  if (!list.some((risk) => str(risk.residual_level))) return null;
  return list.some((risk) => !str(risk.residual_level) || heavy.includes(str(risk.residual_level)))
    ? "alto"
    : "no_alto";
}
/** Riesgos que determinan que la conclusión global sea Alto. */
export function globalDrivers(value: Value): { riskId: string; reason: string }[] {
  return rows(value.risks).flatMap((risk, index) => {
    const level = str(risk.residual_level);
    if (level && !heavy.includes(level)) return [];
    const riskId = str(risk.risk_id) || `Riesgo ${index + 1} sin identificador`;
    const reason = !level
      ? "sin concluir"
      : level === "sin_resolver"
        ? "sin resolver"
        : (residualLevelLabels[level] ?? level).toLowerCase();
    return [{ riskId, reason }];
  });
}
/** Avisos por riesgo cuando su conclusión es menor que la valoración guardada. */
function perRiskWarnings(value: Value, valuation?: RiskEvaluation | null): string[] {
  const list = residualRows(value, valuation);
  const out: string[] = [];
  list.forEach((row, index) => {
    const level = row.conclusion;
    if (!level || !["bajo", "medio", "alto", "muy_alto"].includes(level)) return;
    const name = row.riskId || `Riesgo ${index + 1}`;
    if (!valuation?.current) {
      if (level === "bajo" || level === "medio")
        out.push(
          `${name}: concluiste «${residualLevelLabels[level]}», pero no hay una valoración vigente. Completa y guarda Valorar riesgos antes de concluir.`
        );
      return;
    }
    const reference = effectiveResidual(row);
    if (reference && order.indexOf(level) < order.indexOf(reference))
      out.push(
        `${name}: concluiste «${residualLevelLabels[level]}», pero la valoración guardada muestra «${residualLevelLabels[reference]}».`
      );
  });
  return out;
}
