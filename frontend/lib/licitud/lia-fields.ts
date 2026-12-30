export type FieldRequirement = "obligatoria" | "condicional" | "opcional";
export type LegalField = {
  key: string;
  label: string;
  kind?: string;
  /** Si se omite, la pregunta es obligatoria. */
  req?: FieldRequirement;
};
export const liaGroups: { key: string; label: string; fields: LegalField[] }[] = [
  {
    key: "purpose_and_interest",
    label: "Finalidad e interés",
    fields: [
      { key: "purpose_description", label: "Descripción de la finalidad" },
      { key: "legitimate_interest", label: "Interés legítimo declarado" },
      {
        key: "interest_holder",
        label: "Titular del interés",
        kind: "responsable:Responsable|tercero:Tercero|ambos:Ambos",
      },
      { key: "controller_benefit", label: "Beneficio para el responsable", req: "condicional" },
      { key: "third_party_benefit", label: "Beneficio para terceros", req: "condicional" },
      { key: "interest_importance", label: "Importancia del interés" },
      {
        key: "consequences_without_processing",
        label: "Consecuencias de no realizar el tratamiento",
      },
      { key: "other_considerations", label: "Otras consideraciones", req: "opcional" },
    ],
  },
  {
    key: "necessity",
    label: "Necesidad y proporcionalidad",
    fields: [
      { key: "contributes_to_purpose", label: "¿Contribuye a la finalidad?", kind: "response" },
      { key: "linked_to_interest", label: "¿Está vinculado al interés?", kind: "response" },
      {
        key: "achievable_without_personal_data",
        label: "¿Puede lograrse sin datos personales?",
        kind: "response",
      },
      {
        key: "less_intrusive_alternative",
        label: "¿Existe una alternativa menos intrusiva?",
        kind: "response",
      },
      { key: "fewer_data_possible", label: "¿Pueden usarse menos datos?", kind: "response" },
      {
        key: "categories_necessary_and_relevant",
        label: "¿Las categorías son necesarias y pertinentes?",
        kind: "response",
      },
      { key: "necessity_analysis", label: "Análisis de necesidad" },
      { key: "proportionality_analysis", label: "Análisis de proporcionalidad" },
    ],
  },
  {
    key: "nature_and_scope",
    label: "Naturaleza y alcance",
    fields: [
      {
        key: "exclusively_professional_context",
        label: "¿El contexto es exclusivamente profesional?",
        kind: "response",
      },
      {
        key: "special_rules_description",
        label: "Reglas especiales aplicables",
        req: "condicional",
      },
    ],
  },
  {
    key: "reasonable_expectations",
    label: "Expectativas razonables",
    fields: [
      { key: "prior_relationship", label: "¿Existe una relación previa?", kind: "response" },
      { key: "relationship_description", label: "Descripción de la relación", req: "condicional" },
      {
        key: "significant_change_of_use",
        label: "¿Existe un cambio significativo de uso?",
        kind: "response",
      },
      {
        key: "informed_at_direct_collection",
        label: "¿Se informó al recoger directamente los datos?",
        kind: "response",
        req: "condicional",
      },
      {
        key: "third_party_information",
        label: "Información cuando los datos proceden de terceros",
        req: "condicional",
      },
      {
        key: "foreseeable_purpose_and_method",
        label: "¿Son previsibles la finalidad y el método?",
        kind: "response",
      },
      { key: "innovative_processing", label: "¿El tratamiento es innovador?", kind: "response" },
      { key: "expectations_analysis", label: "Expectativas de los titulares" },
    ],
  },
  {
    key: "impact",
    label: "Impactos en las personas",
    fields: [
      { key: "negative_effects", label: "Efectos negativos" },
      {
        key: "severity",
        label: "Gravedad del impacto",
        kind: "baja:Baja|media:Media|alta:Alta|pendiente:Pendiente",
      },
      {
        key: "likelihood",
        label: "Probabilidad del impacto",
        kind: "baja:Baja|media:Media|alta:Alta|pendiente:Pendiente",
      },
      { key: "loss_of_control", label: "¿Existe pérdida de control?", kind: "response" },
      { key: "intrusion_analysis", label: "Análisis de intrusión" },
      {
        key: "reasonable_opposition_likelihood",
        label: "¿Es razonable esperar oposición?",
        kind: "response",
      },
      { key: "rights_and_freedoms_analysis", label: "Análisis de derechos y libertades" },
      {
        key: "vulnerable_people_impact",
        label: "Impacto en personas vulnerables",
        req: "condicional",
      },
      {
        key: "transparently_explainable",
        label: "¿Puede explicarse de forma transparente?",
        kind: "response",
      },
      {
        key: "relevant_unmitigated_impacts",
        label: "¿Hay impactos relevantes sin mitigar?",
        kind: "response",
      },
    ],
  },
  {
    key: "safeguards",
    label: "Salvaguardas",
    fields: [
      {
        key: "measures",
        label: "Medidas y los impactos que mitigan",
        kind: "measures",
        req: "condicional",
      },
      { key: "safeguards_analysis", label: "Medidas de protección" },
    ],
  },
  {
    key: "transparency_and_opposition",
    label: "Transparencia y oposición",
    fields: [
      { key: "information_method", label: "Medio para informar" },
      { key: "interest_communication", label: "Comunicación del interés" },
      { key: "opposition_channel", label: "Canal de oposición" },
      { key: "opposition_procedure", label: "Procedimiento de oposición" },
      { key: "responsible_area", label: "Área responsable" },
    ],
  },
  {
    key: "conclusion",
    label: "Conclusión del balance",
    fields: [
      { key: "balancing_summary", label: "Balance y fundamentos pendientes de revisión" },
      {
        key: "decision",
        label: "Conclusión propuesta",
        kind: "puede_basarse:Se cumplen las condiciones|no_puede_basarse:No se cumplen las condiciones|requiere_revision:Requiere revisión",
      },
    ],
  },
];
export const liaFields = liaGroups.flatMap((group) =>
  group.fields.map((field) => [group.key, field.key, field.label] as const)
);
/**
 * Campos que el formulario ya no pide (reducción del 30-dic-2026) pero que pueden venir en
 * documentos y versiones registradas anteriores. Solo se usan para leer, sin código ni edición.
 */
export const liaLegacyFields = [
  ["purpose_and_interest", "public_benefit", "Beneficio público (campo anterior)"],
  ["purpose_and_interest", "relevant_rules", "Normas pertinentes (campo anterior)"],
  ["purpose_and_interest", "ethical_considerations", "Consideraciones éticas (campo anterior)"],
  ["necessity", "alternatives_analysis", "Alternativas consideradas (campo anterior)"],
  ["necessity", "minimization_analysis", "Análisis de minimización (campo anterior)"],
  ["nature_and_scope", "volume_and_scope", "Naturaleza y alcance (campo anterior)"],
  [
    "nature_and_scope",
    "additional_risk_factors",
    "Factores adicionales de riesgo (campo anterior)",
  ],
  [
    "reasonable_expectations",
    "technology_or_context_changes",
    "Cambios tecnológicos o de contexto (campo anterior)",
  ],
  [
    "reasonable_expectations",
    "expectations_evidence",
    "Antecedentes de las expectativas (campo anterior)",
  ],
  ["impact", "impact_analysis", "Impactos en los titulares (campo anterior)"],
  ["conclusion", "identified_interest", "Interés identificado (campo anterior)"],
  [
    "conclusion",
    "necessity_and_proportionality_result",
    "Resultado de necesidad y proporcionalidad (campo anterior)",
  ],
  ["conclusion", "main_impacts", "Impactos principales (campo anterior)"],
  ["conclusion", "relevant_safeguards", "Salvaguardas relevantes (campo anterior)"],
  [
    "conclusion",
    "rights_protection_reasoning",
    "Fundamento de protección de derechos (campo anterior)",
  ],
] as const;
/** Campos vigentes más los anteriores: para mostrar documentos guardados. */
export const liaReadFields: (readonly [string, string, string])[] = [
  ...liaFields,
  ...liaLegacyFields,
];

const two = (n: number) => String(n).padStart(2, "0");
/** Código de sección de la LIA según su posición (S01…S08). Solo para mostrar: no se guarda. */
export function liaSectionCode(groupKey: string) {
  const index = liaGroups.findIndex((g) => g.key === groupKey);
  return index < 0 ? "" : `S${two(index + 1)}`;
}
/** Código de campo de la LIA (S01-01…). Solo para mostrar: no se guarda ni identifica datos. */
export function liaFieldCode(groupKey: string, fieldKey: string) {
  const section = liaSectionCode(groupKey);
  const group = liaGroups.find((g) => g.key === groupKey);
  const index = group ? group.fields.findIndex((f) => f.key === fieldKey) : -1;
  return section && index >= 0 ? `${section}-${two(index + 1)}` : "";
}
