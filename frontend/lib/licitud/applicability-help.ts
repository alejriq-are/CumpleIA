// Ayuda de «Determinar aplicabilidad» (EIPD e infancia y adolescencia). Contenido fijo y de solo
// lectura: no escribe en el formulario ni evalúa lo que la persona escribió. Cuando cita la ley
// parafrasea los arts. 15 ter y 16 quáter de la Ley N° 21.719 entregada por la usuaria
// (docs/fuentes/Ley-21719_13-DIC-2024.pdf). El resto es orientación de método de CumpleIA y sale
// marcada como borrador pendiente de validación jurídica. Todos los ejemplos son ficticios.
import type { FieldHelp } from "./field-help";

export type OptionHelp = { label: string; text: string };
export type ApplicabilityHelp = FieldHelp & { options: OptionHelp[]; ifEmpty: string };
export type ApplicabilityTopic = "eipd" | "infancia";

const optionsFor = (access: string, topic: string): OptionHelp[] => [
  {
    label: "Pendiente de analizar",
    text: `Aún no decides sobre ${topic}. ${access} queda bloqueada hasta que decidas.`,
  },
  {
    label: "Corresponde",
    text: `Concluyes que ${topic} debe documentarse. Al guardar se habilita ${access}. Necesita un fundamento.`,
  },
  {
    label: "No corresponde",
    text: `Concluyes que ${topic} no es necesario para este tratamiento. ${access} queda bloqueada y los documentos anteriores se conservan. Deja escrito por qué.`,
  },
  {
    label: "Información insuficiente",
    text: `Todavía no hay datos para decidir. ${access} queda bloqueada hasta contar con la información; anota qué falta y quién la aporta.`,
  },
];

export const applicabilityHelp: Record<ApplicabilityTopic, Record<string, ApplicabilityHelp>> = {
  eipd: {
    decision: {
      means:
        "Decides si este tratamiento requiere una evaluación de impacto en protección de datos (art. 15 ter). La ley la exige cuando es probable un alto riesgo para los derechos de las personas titulares, antes de iniciar el tratamiento, y siempre en cuatro casos: evaluación sistemática y exhaustiva de aspectos personales con decisiones automatizadas (como perfiles) que produzcan efectos jurídicos significativos; tratamiento masivo o a gran escala; observación o monitoreo sistemático de una zona de acceso público; y tratamiento de datos sensibles en los casos de excepción del consentimiento.",
      how: "Contrasta el alcance guardado de la evaluación (titulares, categorías de datos, finalidades, volumen y tecnología) con esos criterios. Si alguno aplica, lo habitual es «Corresponde». Si ninguno aplica, explica por qué el riesgo no es alto. Si falta información, usa «Información insuficiente».",
      example:
        "Corresponde: las cámaras observan de forma sistemática los accesos y salas de la academia, y hay que analizar si eso implica un alto riesgo para visitantes, alumnos y trabajadores.",
      options: optionsFor("EIPD", "una EIPD"),
      ifEmpty:
        "Queda «Pendiente de analizar» y EIPD sigue bloqueada. Es un pendiente de la evaluación, no una conclusión.",
    },
    reason: {
      means:
        "Es la razón escrita de tu decisión sobre EIPD. Queda guardada junto con la determinación y se conserva en su historial.",
      how: "Menciona qué criterios del art. 15 ter revisaste, qué datos del alcance los sustentan y por qué concluiste lo que elegiste. Si elegiste «Información insuficiente», indica qué falta.",
      example:
        "Se grabarán accesos y salas todos los días y pueden quedar registradas personas menores de 14 años; por la observación sistemática de una zona de acceso se decide documentar una EIPD.",
      options: [],
      ifEmpty:
        "No se puede guardar una decisión distinta de «Pendiente de analizar» sin fundamento.",
    },
  },
  infancia: {
    decision: {
      means:
        "Decides si este tratamiento debe documentarse como tratamiento de datos de niños, niñas y adolescentes (art. 16 quáter). Los datos se tratan atendiendo al interés superior de la persona menor y a su autonomía progresiva. Se consideran niños y niñas los menores de 14 años y adolescentes los mayores de 14 y menores de 18. Para niños y niñas se requiere el consentimiento de quien ejerce su representación o cuidado, salvo que la ley lo autorice o mande. Los datos de adolescentes siguen las reglas de los adultos, salvo los sensibles de menores de 16 años, que requieren consentimiento de su representante.",
      how: "Revisa en el alcance guardado las edades de los titulares y si hay datos sensibles. Las señales del alcance orientan, pero no deciden por ti. La presencia de menores no determina por sí sola que se requiera una EIPD: son decisiones separadas.",
      example:
        "Corresponde: las cámaras graban a alumnos menores de 14 años en accesos y salas de la academia.",
      options: optionsFor("Infancia y adolescencia", "infancia y adolescencia"),
      ifEmpty:
        "Queda «Pendiente de analizar» y Infancia y adolescencia sigue bloqueada. Es un pendiente de la evaluación, no una conclusión.",
    },
    reason: {
      means:
        "Es la razón escrita de tu decisión sobre infancia y adolescencia. Queda guardada junto con la determinación y se conserva en su historial.",
      how: "Indica qué edades tienen los titulares según el alcance, si hay datos sensibles y qué señal o antecedente te llevó a tu decisión. Si elegiste «No corresponde», explica por qué no hay personas menores de 18 años en este tratamiento.",
      example:
        "El alcance incluye alumnos menores de 14 años y no hay datos sensibles; corresponde documentar infancia y adolescencia por tratarse de niños y niñas.",
      options: [],
      ifEmpty:
        "No se puede guardar una decisión distinta de «Pendiente de analizar» sin fundamento.",
    },
  },
};

// Códigos de sección y pregunta (como en LIA y Consentimiento).
export const applicabilityCodes: Record<
  ApplicabilityTopic,
  { section: string; title: string; decision: string; reason: string }
> = {
  eipd: { section: "S01", title: "EIPD", decision: "S01-01", reason: "S01-02" },
  infancia: {
    section: "S02",
    title: "Infancia y adolescencia",
    decision: "S02-01",
    reason: "S02-02",
  },
};

// Marca de cada pregunta. Aquí «obligatoria» no se refiere al resultado Favorable de otra
// evaluación: describe qué ocurre en esta pantalla.
export const applicabilityTags = {
  decision: {
    label: "Obligatoria",
    text: "Mientras esté pendiente, el acceso correspondiente queda bloqueado.",
  },
  reason: {
    label: "Condicional",
    text: "Se exige cuando eliges una opción distinta de «Pendiente de analizar».",
  },
} as const;
