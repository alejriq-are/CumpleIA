// Ayuda para escribir el «Fundamento» de las bases de licitud que no tienen un formulario propio
// (obligaciones económicas, obligación legal, contrato o medidas precontractuales y defensa de
// derechos). Es contenido fijo y de solo lectura: no escribe en el formulario, no evalúa lo que la
// persona escribió y no dice «suficiente» ni «correcto». Parafrasea el art. 13 de la Ley N° 21.719
// entregado por la usuaria (docs/fuentes/Ley-21719_13-DIC-2024.pdf). Las preguntas, las listas y
// los ejemplos son orientación de método de CumpleIA y salen marcados como borrador pendiente de
// validación jurídica. Los ejemplos son ficticios.

export type BaseHelp = {
  /** Nombre corto de la base, tal como se elige en el selector. */
  title: string;
  /** Qué se pide en el fundamento, en lenguaje simple. */
  asks: string;
  /** Qué dice la ley (paráfrasis breve, con su artículo). */
  law: string[];
  /** Preguntas para pensar el fundamento. */
  questions: string[];
  /** Elementos que un buen fundamento debería contener. */
  checklist: string[];
  /** Frases o hábitos que suelen indicar un fundamento débil. */
  warnings: string[];
  /** Ejemplo siempre rotulado como ficticio. */
  example: string;
};

export const baseHelpNotice =
  "Borrador pendiente de validación jurídica. Orientación de método; no es asesoría ni acredita cumplimiento.";

export const baseHelp: Record<string, BaseHelp> = {
  obligaciones_economicas_art13a: {
    title: "Obligaciones económicas",
    asks: "Explicar qué datos de obligaciones económicas, financieras, bancarias o comerciales se tratan, para qué finalidad y bajo qué normas del Título III se hace.",
    law: [
      "Art. 13, letra a: es lícito tratar sin consentimiento los datos relativos a obligaciones de carácter económico, financiero, bancario o comercial, siempre que el tratamiento se haga de conformidad con las normas del Título III de la ley, incluidos los datos de la situación socioeconómica del titular.",
      "Art. 13, inciso final: el responsable debe poder acreditar la licitud del tratamiento.",
    ],
    questions: [
      "¿Qué datos económicos, financieros, bancarios o comerciales se tratan exactamente (por ejemplo, deudas, pagos, morosidad, nivel de ingresos)?",
      "¿Cómo se relacionan esos datos con la finalidad de esta evaluación y por qué esa finalidad los requiere?",
      "¿Qué norma del Título III respalda este uso y cómo se cumple (origen del dato, plazos, a quién se comunica)?",
      "¿Hay datos de la situación socioeconómica de las personas? ¿Para qué se usan?",
      "¿Cómo podrías demostrar después que el tratamiento cumple esas normas?",
    ],
    checklist: [
      "Nombra la finalidad concreta del RAT que se evalúa.",
      "Lista los datos económicos que se usan y deja fuera los que no se necesitan.",
      "Identifica la norma del Título III en que se apoya cada uso.",
      "Indica de dónde provienen los datos y a quién se comunican.",
      "Señala qué documento o registro permitiría acreditarlo.",
    ],
    warnings: [
      "«Es un dato comercial, por lo tanto es lícito»: no basta nombrar el tipo de dato; hay que explicar el uso y la norma.",
      "Mezclar varias finalidades en un solo fundamento.",
      "No distinguir los datos de deuda de otros datos de la persona que el RAT también incluye.",
    ],
    example:
      "Ejemplo ficticio. «[FICTICIA] Academia Horizonte SpA registra el estado de pago de las mensualidades de sus alumnos para gestionar la cobranza. Usa solo monto adeudado, fecha de vencimiento y estado de pago; no usa ingresos ni datos bancarios de las familias. Los datos los entrega la propia familia al matricular. La norma del Título III que se aplica es la que regula [norma por completar con revisión jurídica]. El respaldo es el registro de cobranza y el contrato de matrícula.»",
  },
  obligacion_legal_art13b: {
    title: "Obligación legal",
    asks: "Identificar la norma legal y la obligación concreta que exige o permite tratar estos datos para esta finalidad.",
    law: [
      "Art. 13, letra b: es lícito tratar sin consentimiento cuando el tratamiento es necesario para ejecutar o cumplir una obligación legal, o cuando lo dispone la ley.",
      "Art. 13, inciso final: el responsable debe poder acreditar la licitud del tratamiento.",
    ],
    questions: [
      "¿Qué ley o norma exige o dispone este tratamiento? ¿Cuál es su número, artículo y año?",
      "¿Qué obligación concreta impone esa norma a tu organización (informar, conservar, declarar, reportar)?",
      "¿Qué datos exige esa obligación y cuáles de los que tratas van más allá?",
      "¿Es necesario tratar estos datos para cumplir la obligación, o solo es conveniente?",
      "¿Por cuánto tiempo la norma exige conservarlos y a quién deben entregarse?",
    ],
    checklist: [
      "Cita la norma con su identificación completa (ley, artículo, año).",
      "Describe en una frase la obligación que impone.",
      "Une cada dato tratado con lo que exige la norma.",
      "Indica el plazo de conservación y el destinatario, si la norma los fija.",
      "Señala el documento o registro que lo respalda.",
    ],
    warnings: [
      "«La actividad está regulada»: que un sector esté regulado no equivale a una obligación legal de tratar esos datos.",
      "Citar una ley sin decir qué obligación concreta impone.",
      "Usar la base para datos que la norma no exige (por ejemplo, datos extra «por si acaso»).",
    ],
    example:
      "Ejemplo ficticio. «[FICTICIA] Academia Horizonte SpA conserva los registros de asistencia y calificaciones de sus alumnos porque [norma educacional por completar con revisión jurídica] le exige mantenerlos y entregarlos a la autoridad educacional cuando los solicite. Solo se tratan los datos que esa norma exige: nombre, curso, asistencia y calificaciones. Se conservan durante el plazo que la norma fija. El respaldo es el libro de clases y el procedimiento interno de conservación.»",
  },
  contrato_precontractual_art13c: {
    title: "Contrato o medidas precontractuales",
    asks: "Explicar el contrato (o la solicitud previa de la persona) y por qué estos datos son necesarios para celebrarlo o ejecutarlo.",
    law: [
      "Art. 13, letra c: es lícito tratar sin consentimiento cuando es necesario para celebrar o ejecutar un contrato entre el titular y el responsable, o para ejecutar medidas precontractuales adoptadas a solicitud del titular.",
      "Art. 12: se presume que el consentimiento no fue libre cuando se pide en el marco de un contrato o servicio en que esa recolección no es necesaria. Por eso importa distinguir lo necesario para el contrato de lo que no lo es.",
      "Art. 13, inciso final: el responsable debe poder acreditar la licitud del tratamiento.",
    ],
    questions: [
      "¿Quién es la parte contratante y qué contrato (o solicitud previa) existe con ella?",
      "¿Qué datos necesitas para celebrarlo o ejecutarlo? ¿Podrías cumplir el contrato sin alguno de ellos?",
      "¿Hay datos que pides «de paso» y que el contrato no necesita? Esos no se apoyan en esta base.",
      "Si es una medida precontractual, ¿la pidió la propia persona (cotización, postulación, inscripción)?",
      "¿Qué documento muestra el contrato o la solicitud?",
    ],
    checklist: [
      "Describe el contrato o la solicitud y quiénes son las partes.",
      "Explica para qué paso del contrato se usa cada dato.",
      "Separa los datos necesarios de los que no lo son.",
      "Si es precontractual, indica que fue a solicitud de la persona.",
      "Indica el documento que lo acredita (contrato, formulario, registro de solicitud).",
    ],
    warnings: [
      "«Es parte del servicio»: hay que decir por qué el dato es necesario, no solo que se pide.",
      "Incluir datos que el contrato no necesita (por ejemplo, marketing) bajo esta base.",
      "Invocar medidas precontractuales cuando fue la organización, y no la persona, quien inició el contacto.",
    ],
    example:
      "Ejemplo ficticio. «[FICTICIA] Academia Horizonte SpA trata el nombre, el RUT y el correo del apoderado para celebrar y ejecutar el contrato de matrícula del alumno. Sin esos datos no puede emitir el contrato ni las boletas. Los datos de la actividad extra-programática se piden aparte y no se apoyan en esta base. El respaldo es el contrato de matrícula firmado y la ficha de inscripción.»",
  },
  defensa_derechos_art13e: {
    title: "Defensa de derechos",
    asks: "Describir el derecho que se quiere formular, ejercer o defender, ante qué tribunal u órgano público y qué datos son necesarios para ello.",
    law: [
      "Art. 13, letra e: es lícito tratar sin consentimiento cuando es necesario para la formulación, el ejercicio o la defensa de un derecho ante los tribunales de justicia u órganos públicos.",
      "Art. 13, inciso final: el responsable debe poder acreditar la licitud del tratamiento.",
    ],
    questions: [
      "¿Qué derecho o pretensión se quiere formular, ejercer o defender?",
      "¿Ante qué tribunal u órgano público (o cuál sería el probable)? ¿Existe ya un procedimiento o es una posibilidad?",
      "¿Qué datos son realmente necesarios para ese fin?",
      "¿Cuánto tiempo hace falta conservarlos y quién tendrá acceso?",
      "¿Qué documento muestra el hecho que motiva la actuación (reclamo, notificación, demanda)?",
    ],
    checklist: [
      "Nombra el derecho y la actuación concreta (demanda, reclamo, defensa).",
      "Indica el tribunal u órgano público ante el que se actúa.",
      "Lista solo los datos necesarios para esa actuación.",
      "Señala el plazo de conservación y quién accede.",
      "Indica el documento que respalda el motivo.",
    ],
    warnings: [
      "«Por si acaso hay un juicio»: sin un derecho concreto que formular, ejercer o defender, esta base no es suficiente.",
      "Conservar todos los datos de una persona cuando solo algunos sirven para el caso.",
      "Usar los datos para fines distintos del procedimiento.",
    ],
    example:
      "Ejemplo ficticio. «[FICTICIA] Academia Horizonte SpA conserva el correo y los registros de pago de un apoderado que presentó un reclamo por un cobro ante un órgano público [órgano por completar]. Los necesita para responder ese reclamo. Solo accede el área jurídica. Se conservan hasta que termine el procedimiento. El respaldo es la notificación del reclamo.»",
  },
};
