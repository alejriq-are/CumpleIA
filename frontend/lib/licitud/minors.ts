import type { Assessment } from "@/lib/api/licitud";

// Bases cuya licitud no cubre por sí sola los datos de menores (art. 16 quáter): el contrato es
// entre el titular y el responsable, y el interés legítimo no es una autorización legal expresa.
export const basesWithoutMinorsCoverage = [
  "contrato_precontractual_art13c",
  "interes_legitimo_art13d",
] as const;

// Bases que podrían cubrir datos de menores solo si la ley las autoriza expresamente (art. 16
// quáter). No se concluye que cubran: se avisa para que se verifique esa autorización y se documente.
export const basesNeedingExpressLawForMinors = [
  "obligaciones_economicas_art13a",
  "obligacion_legal_art13b",
  "defensa_derechos_art13e",
] as const;

// Misma regla que usa el servidor para exigir el documento de infancia y adolescencia.
export function ratIncludesMinors(snapshot: Assessment["rat_context_snapshot"]) {
  const regimes = snapshot?.special_regimes;
  return Boolean(
    regimes?.includes_children ||
    regimes?.includes_adolescents ||
    snapshot?.data_subjects?.some((item) => item.includes_children || item.includes_adolescents)
  );
}

export type MinorsSignals = {
  children: boolean;
  adolescents: boolean;
  sensitive: boolean;
};

// Señales del alcance guardado para sugerir (nunca decidir) la aplicabilidad de Infancia.
export function minorsSignals(snapshot: Assessment["rat_context_snapshot"]): MinorsSignals {
  const regimes = snapshot?.special_regimes;
  const subjects = snapshot?.data_subjects ?? [];
  return {
    children: Boolean(regimes?.includes_children || subjects.some((v) => v.includes_children)),
    adolescents: Boolean(
      regimes?.includes_adolescents || subjects.some((v) => v.includes_adolescents)
    ),
    sensitive: Boolean(
      regimes?.has_sensitive_data || snapshot?.data_categories?.some((v) => v.is_sensitive)
    ),
  };
}
