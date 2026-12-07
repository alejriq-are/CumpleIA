// Ayuda para completar la EIPD sin IA. Es contenido fijo y de solo lectura: no escribe en el
// formulario, no evalúa lo que la persona escribió y no dice «suficiente» ni «correcto».
// Solo parafrasea lo que está en el texto de la Ley N° 21.719 entregado por la usuaria
// (docs/fuentes/Ley-21719_13-DIC-2024.pdf). Los criterios de método son orientación propia
// del producto y salen marcados como borrador pendiente de validación jurídica.

export type EipdStepHelp = {
  /** Qué se pide en este paso, en lenguaje simple. */
  asks: string;
  /** Qué dice la ley (paráfrasis breve, con su artículo). */
  law: string[];
  /** Preguntas para pensar cada parte del paso. */
  questions: string[];
  /** Elementos que un buen fundamento debería contener. */
  checklist: string[];
  /** Frases o hábitos que suelen indicar un fundamento vacío. */
  warnings: string[];
  /** Ejemplo siempre rotulado como ficticio. */
  example: string;
};

export const eipdHelpNotice =
  "Borrador pendiente de validación jurídica. Orientación de método; no es asesoría ni acredita cumplimiento.";

// Clave: posición del paso (0 = «Tratamiento y alcance de la EIPD»). Hoy solo el paso 2.
export const eipdStepHelp: Record<number, EipdStepHelp> = {
  1: {
    asks: "Explicar por qué este tratamiento necesita los datos que usa y por qué su alcance es razonable para la finalidad.",
    law: [
      "Art. 15 ter: entre lo mínimo de una EIPD está la evaluación de la necesidad y la proporcionalidad del tratamiento respecto de su finalidad.",
      "Art. 3, letra c: los datos deben limitarse estrictamente a los necesarios, adecuados y pertinentes para los fines, y conservarse solo el tiempo necesario para cumplirlos.",
    ],
    questions: [
      "Necesidad: ¿se podría lograr la misma finalidad sin estos datos, o con menos? ¿Qué alternativa consideraste y por qué no sirve?",
      "Proporcionalidad: ¿la cantidad de datos, el número de personas y el tiempo de conservación guardan relación con la finalidad?",
      "Minimización: por cada categoría de datos, ¿para qué la usas exactamente? Si no puedes decirlo, quizás no la necesitas.",
    ],
    checklist: [
      "Nombra la finalidad concreta.",
      "Explica para qué se usa cada categoría de datos.",
      "Dice qué alternativa se evaluó y por qué se descartó.",
      "Indica cuánto tiempo se conservan los datos y por qué.",
      "Separa lo que se sabe de lo que está pendiente.",
    ],
    warnings: [
      "«Es necesario porque siempre se ha hecho así».",
      "«Por seguridad», sin decir de qué.",
      "«Se recogen por si acaso».",
      "Una lista de datos sin explicar para qué sirve cada uno.",
    ],
    example:
      "Ejemplo ficticio: «Para coordinar citas solo pedimos nombre, teléfono y fecha elegida; no pedimos RUT porque la cita no lo requiere. Se evaluó agendar sin teléfono, pero no permite confirmar ni reprogramar. Los datos se conservan 12 meses para atender reclamos y luego se eliminan.»",
  },
};

export function eipdHelpFor(step: number | undefined): EipdStepHelp | null {
  return eipdStepHelp[step ?? 0] ?? null;
}
