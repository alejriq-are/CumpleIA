"use client";

import type { CompleteQuestion, CompleteSection } from "@/lib/api/autoevaluacion-completa";

export type MapaEtapa = "generales" | "condicionadas" | "complementarias";

const isGeneral = (q: CompleteQuestion) => q.nature === "obligacion_legal";
const isConditional = (q: CompleteQuestion) => q.nature === "obligacion_condicionada";
const isComplementary = (q: CompleteQuestion) =>
  q.nature === "buena_practica" || q.nature === "compromiso_voluntario";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function lista(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

// Qué decirle a quien responde sobre una sección en la etapa que está viendo. El número de cada
// pregunta identifica la pregunta en el catálogo completo (no es un contador de la etapa), así
// que en una etapa faltan números: este mapa explica dónde está lo que no se ve aquí.
export function resumenSeccion(
  etapa: MapaEtapa,
  section: CompleteSection,
  flagLabel: Map<string, string>,
  isActive: (q: CompleteQuestion) => boolean
): string {
  const qs = section.questions;
  const general = qs.filter(isGeneral);
  const conditional = qs.filter(isConditional);
  const complementary = qs.filter(isComplementary);
  const flagsOf = (list: CompleteQuestion[]) =>
    lista(
      [...new Set(list.map((q) => flagLabel.get(q.applies_if) ?? q.applies_if))].map(
        (label) => `«${label}»`
      )
    );

  if (etapa === "generales") {
    const parts: string[] = [];
    parts.push(
      general.length > 0
        ? `${plural(general.length, "pregunta general", "preguntas generales")} aquí`
        : "Sin preguntas generales"
    );
    if (conditional.length > 0)
      parts.push(
        `${plural(conditional.length, "condicionada", "condicionadas")} en la Etapa 3: aparecen si en la Etapa 2 declaras ${flagsOf(conditional)}`
      );
    if (complementary.length > 0)
      parts.push(
        `${plural(complementary.length, "complementaria", "complementarias")} en la Etapa 4`
      );
    return `${parts.join(" · ")}.`;
  }
  if (etapa === "condicionadas") {
    if (conditional.length === 0) return "Sin preguntas condicionadas.";
    const active = conditional.filter(isActive);
    if (active.length === conditional.length)
      return `${plural(active.length, "pregunta aplica", "preguntas aplican")} según tus supuestos.`;
    const inactive = conditional.filter((q) => !isActive(q));
    return `${active.length} de ${conditional.length} aplican ahora. Las demás aparecen si en la Etapa 2 declaras ${flagsOf(inactive)}.`;
  }
  return complementary.length === 0
    ? "Sin preguntas complementarias."
    : `${plural(complementary.length, "pregunta complementaria", "preguntas complementarias")}.`;
}

export function MapaSecciones({
  etapa,
  sections,
  flagLabel,
  isActive,
  generalTotal,
  open,
}: {
  etapa: MapaEtapa;
  sections: CompleteSection[];
  flagLabel: Map<string, string>;
  isActive: (q: CompleteQuestion) => boolean;
  generalTotal: number;
  open: boolean;
}) {
  return (
    <details
      className="rounded-lg border border-gray-200 bg-white p-4"
      open={open}
      data-testid="mapa-secciones"
    >
      <summary className="cursor-pointer text-sm font-medium text-blue-800">
        Mapa de secciones ({sections.length})
      </summary>
      <div className="mt-3 space-y-3">
        <p className="text-sm text-gray-700">
          {etapa === "generales"
            ? `Aquí ves las ${generalTotal} obligaciones que aplican a todas las organizaciones. `
            : ""}
          Los números no son correlativos en cada etapa: identifican cada pregunta dentro del
          catálogo completo y no cambian. Por eso, en una etapa pueden faltar números: esas
          preguntas están en otra etapa o dependen de tus supuestos.
        </p>
        <ul className="space-y-1 text-sm text-gray-800">
          {sections.map((s) => (
            <li key={s.id} data-testid={`mapa-${s.id}`}>
              <span className="font-semibold">
                {s.id} · {s.title}:
              </span>{" "}
              {resumenSeccion(etapa, s, flagLabel, isActive)}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
