import type { Assessment } from "@/lib/api/licitud";

// Bases cuya licitud no cubre por sí sola los datos de menores (art. 16 quáter): el contrato es
// entre el titular y el responsable, y el interés legítimo no es una autorización legal expresa.
export const basesWithoutMinorsCoverage = [
  "contrato_precontractual_art13c",
  "interes_legitimo_art13d",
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
