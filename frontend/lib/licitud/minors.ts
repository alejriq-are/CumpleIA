import type { Assessment } from "@/lib/api/licitud";

// Bases cuya licitud no es, por sí sola, una autorización legal expresa para tratar datos de
// niños y niñas (art. 16 quáter): el contrato es entre el titular y el responsable, y el interés
// legítimo no es una autorización legal expresa.
export const basesWithoutMinorsCoverage = [
  "contrato_precontractual_art13c",
  "interes_legitimo_art13d",
] as const;

// Bases que podrían estar autorizadas o mandadas por ley: se pide verificar la norma y citarla.
// No se concluye que cubran ni que no cubran.
export const basesNeedingExpressLawForMinors = [
  "obligaciones_economicas_art13a",
  "obligacion_legal_art13b",
  "defensa_derechos_art13e",
] as const;

export type MinorsNotice = { tone: "warning" | "info"; text: string };

// Aviso sobre datos de menores según el art. 16 quáter de la Ley 21.719, a partir de las señales
// del alcance guardado en el RAT:
// - niños y niñas (menores de 14): consentimiento de padres, representantes o quien tiene su
//   cuidado personal, salvo que la ley lo autorice o mande expresamente;
// - adolescentes (14 a 17): las normas de autorización de los adultos, salvo sus datos sensibles
//   cuando son menores de 16 (consentimiento de padres o representantes, salvo ley expresa).
// Orienta y remite a Infancia y adolescencia; no decide ni da por cumplida ninguna condición.
export function minorsNotice(
  basis: string | null | undefined,
  snapshot: Assessment["rat_context_snapshot"]
): MinorsNotice | null {
  const signals = minorsSignals(snapshot);
  if (!signals.children && !signals.adolescents) return null;
  const ordinary = (basesWithoutMinorsCoverage as readonly string[]).includes(basis ?? "");
  const maybeLaw = (basesNeedingExpressLawForMinors as readonly string[]).includes(basis ?? "");
  if (!ordinary && !maybeLaw) return null;
  const scope = "El alcance de esta evaluación incluye";
  const document = "Documenta su vía en Infancia y adolescencia.";
  const parents =
    "requieren consentimiento de sus padres, representantes legales o de quien tiene su cuidado personal, salvo que la ley lo autorice o mande expresamente (art. 16 quáter)";
  if (signals.children) {
    return {
      tone: "warning",
      text: ordinary
        ? `${scope} niños y niñas (menores de 14 años). Sus datos ${parents}; esta base no es esa autorización. ${document}`
        : `${scope} niños y niñas (menores de 14 años). Sus datos ${parents}. Verifica si esta base cuenta con esa autorización legal y cita la norma. ${document}`,
    };
  }
  if (signals.sensitive) {
    return {
      tone: "warning",
      text: `${scope} adolescentes (14 a 17 años) y datos sensibles. Sus datos se tratan con las normas de autorización de los adultos, pero los datos sensibles de menores de 16 años solo con el consentimiento de sus padres o representantes legales, salvo que la ley lo autorice o mande expresamente (art. 16 quáter). Verifica si hay adolescentes menores de 16 y documenta su vía en Infancia y adolescencia.`,
    };
  }
  return {
    tone: "info",
    text: `${scope} adolescentes (14 a 17 años). Sus datos se tratan con las normas de autorización de los adultos (art. 16 quáter), siempre atendiendo al interés superior y a su autonomía progresiva. Registra ese análisis en Infancia y adolescencia.`,
  };
}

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
