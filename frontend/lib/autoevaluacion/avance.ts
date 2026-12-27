/** Porcentaje de avance: preguntas respondidas ÷ total, redondeado a entero (p. ej. «3 %»). */
export function avancePorcentaje(answered: number, total: number): string {
  if (total <= 0) return "0 %";
  return `${Math.round((answered / total) * 100)} %`;
}
