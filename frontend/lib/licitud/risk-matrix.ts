import {
  matrix,
  ratingLevel,
  type ControlRating,
  type Rating,
  type Rank,
  type RiskRating,
} from "@/lib/api/assessment-support";

export type StageKey = "inherent" | "projected" | "residual";
export const stages: {
  key: StageKey;
  n: 1 | 2 | 3;
  short: string;
  label: string;
  help: string;
}[] = [
  {
    key: "inherent",
    n: 1,
    short: "Inherente",
    label: "Inherente, antes de controles",
    help: "Riesgo antes de controles: valora la probabilidad del suceso y el impacto en las personas sin atribuir eficacia a las medidas propuestas.",
  },
  {
    key: "projected",
    n: 2,
    short: "Residual previsto",
    label: "Residual previsto",
    help: "Es el riesgo que se espera que permanezca si las medidas propuestas se implementan y funcionan como se prevé. Sirve para planificar; no acredita una reducción del riesgo actual.",
  },
  {
    key: "residual",
    n: 3,
    short: "Residual actual verificado",
    label: "Residual actual verificado",
    help: "Es el riesgo que permanece con las medidas ya implementadas y su funcionamiento comprobado mediante evidencias. Mientras falte esa verificación, deja esta valoración sin evaluar y utiliza el residual previsto.",
  },
];
export const probabilityLabels = ["Baja", "Media", "Alta", "Muy alta"];
export const impactLabels = ["Bajo", "Moderado", "Grave", "Muy grave"];

type Value = Record<string, unknown>;
export type DocumentMeasure = {
  measure_id: string;
  risk_ids: string[];
  implementedAnswer: string;
};

/** Medidas del documento EIPD con su vínculo a riesgos y su implementación declarada. */
export function documentMeasures(raw: unknown): DocumentMeasure[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const value = item as Value;
    if (typeof value.measure_id !== "string" || !value.measure_id) return [];
    const implemented =
      value.implemented && typeof value.implemented === "object"
        ? (value.implemented as Value)
        : {};
    return [
      {
        measure_id: value.measure_id,
        risk_ids: Array.isArray(value.risk_ids)
          ? value.risk_ids.filter((id): id is string => typeof id === "string")
          : [],
        implementedAnswer: String(implemented.answer ?? ""),
      },
    ];
  });
}

export const hasPoint = (rating: Rating) => rating.probability !== null && rating.impact !== null;

export function setPoint(rating: Rating, probability: Rank, impact: Rank): Rating {
  return { ...rating, probability, impact };
}
export function clearPoint(rating: Rating): Rating {
  return { ...rating, probability: null, impact: null };
}
/** Fila de la matriz mostrada de arriba (probabilidad 4) a abajo (probabilidad 1). */
export const rowToProbability = (row: number) => (4 - row) as 1 | 2 | 3 | 4;
export const probabilityToRow = (probability: number) => 4 - probability;
export function cellLevel(probability: number, impact: number) {
  return matrix[probability - 1][impact - 1];
}

export type StageLock = { locked: boolean; reasons: string[] };

/**
 * Condiciones para valorar el residual actual verificado. Reflejan las del servidor:
 * inherente valorado y todas las medidas vinculadas verificadas, con implementación,
 * evidencias y fundamento. El servidor sigue siendo quien valida al guardar.
 */
export function residualReasons(
  risk: RiskRating,
  measures: DocumentMeasure[],
  controls: ControlRating[]
): string[] {
  const reasons: string[] = [];
  if (!hasPoint(risk.inherent)) reasons.push("Valora primero el riesgo inherente.");
  const linked = measures.filter((m) => m.risk_ids.includes(risk.risk_id));
  if (!linked.length) {
    reasons.push("Este riesgo no tiene medidas asociadas, así que no hay controles que verificar.");
    return reasons;
  }
  for (const measure of linked) {
    const control = controls.find((c) => c.measure_id === measure.measure_id);
    const missing: string[] = [];
    if (control?.status !== "verificada") missing.push("marcarla como verificada");
    if (measure.implementedAnswer !== "si") missing.push("declarar su implementación");
    if (!control?.evidence_references.length) missing.push("registrar referencias de evidencia");
    if (!control?.rationale.trim()) missing.push("explicar el fundamento de mitigación");
    if (missing.length) reasons.push(`Control ${measure.measure_id}: falta ${missing.join(", ")}.`);
  }
  return reasons;
}

export function stageLock(
  stage: StageKey,
  risk: RiskRating,
  measures: DocumentMeasure[],
  controls: ControlRating[]
): StageLock {
  if (stage !== "residual") return { locked: false, reasons: [] };
  const reasons = residualReasons(risk, measures, controls);
  // Una valoración ya guardada sigue visible aunque ya no cumpla: así puede quitarse.
  return { locked: reasons.length > 0 && !hasPoint(risk.residual), reasons };
}

/** Avisos sobre una reducción del residual actual sin un control eficaz en esa dimensión. */
export function reductionAdvice(
  risk: RiskRating,
  measures: DocumentMeasure[],
  controls: ControlRating[]
): string[] {
  if (!hasPoint(risk.residual) || !hasPoint(risk.inherent)) return [];
  const linked = measures
    .filter((m) => m.risk_ids.includes(risk.risk_id))
    .map((m) => controls.find((c) => c.measure_id === m.measure_id));
  const effective = (dimension: "probabilidad" | "impacto") =>
    linked.some(
      (c) =>
        c &&
        (c.dimension === dimension || c.dimension === "ambos") &&
        (c.effectiveness === "parcial" || c.effectiveness === "suficiente")
    );
  const advice: string[] = [];
  if (
    (risk.residual.probability ?? 0) < (risk.inherent.probability ?? 0) &&
    !effective("probabilidad")
  )
    advice.push(
      "Reducir la probabilidad exige un control con dimensión «Probabilidad» o «Ambos» y eficacia parcial o suficiente."
    );
  if ((risk.residual.impact ?? 0) < (risk.inherent.impact ?? 0) && !effective("impacto"))
    advice.push(
      "Reducir el impacto exige un control con dimensión «Impacto» o «Ambos» y eficacia parcial o suficiente."
    );
  return advice;
}

export function cellLabel(probability: number, impact: number, levelText: string) {
  return `Probabilidad ${probabilityLabels[probability - 1]}, impacto ${impactLabels[impact - 1]}: nivel ${levelText}`;
}
export { ratingLevel };
