// Datos ficticios de la maqueta de Políticas y referencias normativas y de la Carpeta de
// evidencias. Provienen de «CumpleIA · Prototipo integral con módulos A y B» (12-nov-2026) y
// existen solo en memoria: nada de esto se guarda, se consulta ni se acredita. Los textos del
// catálogo son resúmenes por verificar; no son el texto oficial de ninguna norma.

export type PersonKey = "A" | "B" | "C";
export const people: Record<PersonKey, string> = {
  A: "Persona A",
  B: "Persona B",
  C: "Persona C",
};

export type PreviewUnit = { id: string; t: string; x: string };
export type PreviewVersion = {
  n: number;
  at: string;
  by: PersonKey | null;
  on: string;
  verified: boolean;
};
export type PreviewSource = {
  id: string;
  short: string;
  name: string;
  tipo: string;
  emisor: string;
  pub: string | null;
  url: string | null;
  vig: "diferida" | "verificar" | "sin" | "vigente";
  vigNote: string;
  ver: PreviewVersion[];
  units: PreviewUnit[];
};
export type PreviewTemplate = {
  id: string;
  name: string;
  mpi: string;
  cites: [string, string][];
  desc: string;
  body: string;
};
export type PreviewReview = {
  n: number;
  res: "sin_obs" | "con_obs";
  why: string;
  ref: string;
  by: PersonKey;
  at: string;
  v?: number;
};
export type PreviewDecision = {
  n: number;
  res: "acepta" | "cambios" | "rechaza";
  why: string;
  ref: string;
  by: PersonKey;
  at: string;
};
export type PreviewPolicyVersion = {
  n: number;
  ident: string;
  state:
    "borrador" | "devuelta" | "en_revision" | "aceptada" | "vigente" | "reemplazada" | "retirada";
  by: PersonKey;
  at: string;
  text: string;
  cites: { s: string; u: string; v: number }[];
  reviews: PreviewReview[];
  decisions: PreviewDecision[];
  hist: { at: string; t: string; by: PersonKey }[];
  start: string | null;
  next: string;
  hash: string | null;
};
export type PreviewPolicy = {
  id: string;
  title: string;
  tpl: string;
  mpi: string;
  versions: PreviewPolicyVersion[];
};
export type PreviewElement = { c: string; t: string; art: string; where: string; st: string };
export type PreviewEvidence = {
  id: string;
  title: string;
  name: string;
  ext: string;
  size: number;
  origin: "cargada" | "generada";
  fact: string;
  at: string;
  by: PersonKey;
  desc: string;
  pdata: boolean;
  elem: string;
  links: { kind: string; label: string }[];
  ret: string;
  scan: "limpio" | "cuarentena" | "bloqueado";
  state: "activa" | "retirada";
  retWhy: string;
  v: number;
  versions: { n: number; at: string; by: PersonKey; name: string; size: number; hash: string }[];
  reviews: PreviewReview[];
  decisions: PreviewDecision[];
};
export type PreviewEvent = {
  seq: number;
  type: string;
  summary: string;
  who: PersonKey;
  at: string;
  hash: string;
};

/** Fecha de referencia de la maqueta (el contenido ficticio se redactó a esa fecha). */
export const previewToday = "2026-11-09";

export const previewElements: PreviewElement[] = [
  {
    c: "3.a",
    t: "Responsable y representante legal",
    art: "Decreto 662, art. 3 a",
    where: "Mi organización",
    st: "Falta el representante legal en Mi organización",
  },
  {
    c: "3.b",
    t: "Designación del delegado de protección de datos",
    art: "Art. 3 b; arts. 6 a 13",
    where: "Futuro",
    st: "Módulo futuro: Programa de prevención",
  },
  {
    c: "3.c",
    t: "Medios y facultades del delegado",
    art: "Art. 3 c",
    where: "Futuro",
    st: "Módulo futuro: Programa de prevención",
  },
  {
    c: "3.d",
    t: "Caracterización de datos y tratamientos (11 campos)",
    art: "Art. 3 d",
    where: "RAT",
    st: "Parcial: Inventario y Bases de licitud",
  },
  {
    c: "3.e",
    t: "Matriz de riesgos de infracción",
    art: "Art. 3 e",
    where: "Futuro",
    st: "Módulo futuro: Programa de prevención",
  },
  {
    c: "3.f",
    t: "Protocolos y procedimientos",
    art: "Art. 3 f",
    where: "Políticas",
    st: "Plantillas en Políticas",
  },
  {
    c: "3.g",
    t: "Reportes internos, vulneraciones y autodenuncia",
    art: "Art. 3 g",
    where: "Políticas",
    st: "Plantilla en Políticas; registro en módulo futuro",
  },
  {
    c: "3.h",
    t: "Sanciones internas",
    art: "Art. 3 h",
    where: "Políticas",
    st: "Plantilla en Políticas",
  },
  {
    c: "3.i",
    t: "Canal de denuncia interna",
    art: "Art. 3 i",
    where: "Futuro",
    st: "Módulo futuro (decisión pendiente)",
  },
  {
    c: "3.j",
    t: "Otras disposiciones útiles",
    art: "Art. 3 j",
    where: "Políticas",
    st: "Documentos adicionales en Políticas",
  },
  {
    c: "4",
    t: "Incorporación en contratos o reglamento interno",
    art: "Art. 4",
    where: "Políticas",
    st: "Plantilla de cláusula en Políticas",
  },
  {
    c: "5",
    t: "Difusión del programa",
    art: "Art. 5",
    where: "Evidencias",
    st: "Se prueba con evidencias",
  },
  {
    c: "13",
    t: "Plan anual del delegado",
    art: "Art. 13",
    where: "Futuro",
    st: "Módulo futuro: Programa de prevención",
  },
];

export const previewSources: PreviewSource[] = [
  {
    id: "L21719",
    short: "Ley 21.719",
    name: "Ley 21.719 · Regula la protección y el tratamiento de los datos personales",
    tipo: "Ley",
    emisor: "Congreso Nacional",
    pub: "2024-12-13",
    url: "https://www.bcn.cl/leychile/navegar?idNorma=1209272",
    vig: "diferida",
    vigNote:
      "Los arts. 48 a 53 rigen desde el 01-12-2026 según resúmenes secundarios. Existe un anuncio de propuesta de postergación que aún no es ley publicada.",
    ver: [
      {
        n: 1,
        at: "2026-11-02",
        by: "A",
        on: "Texto oficial de la BCN (PDF)",
        verified: true,
      },
    ],
    units: [
      {
        id: "art48",
        t: "Art. 48 · Prevención de infracciones",
        x: "Los responsables de datos deben adoptar acciones para prevenir las infracciones de los arts. 34 bis, 34 ter y 34 quáter.",
      },
      {
        id: "art49",
        t: "Art. 49 · Modelo de prevención de infracciones",
        x: "Adoptar un modelo de prevención es voluntario. El programa de cumplimiento contiene, al menos, siete elementos: delegado, medios y facultades, caracterización de datos y titulares, actividades de riesgo, protocolos, reportes, y sanciones internas con denuncia. La regulación interna se incorpora a contratos o al reglamento interno.",
      },
      {
        id: "art50",
        t: "Art. 50 · Delegado de protección de datos",
        x: "Lo designa la máxima autoridad, con autonomía. En micro, pequeñas y medianas empresas el dueño puede asumir la función. Hay un delegado compartido posible en grupos empresariales, deber de secreto y ocho funciones.",
      },
      {
        id: "art51",
        t: "Art. 51 · Certificación, registro y supervisión",
        x: "La Agencia certifica y supervisa el modelo, y registra a las entidades con certificación vigente en el Registro Nacional de Sanciones y Cumplimiento. Un reglamento fija los requisitos y procedimientos.",
      },
      {
        id: "art52",
        t: "Art. 52 · Vigencia de los certificados",
        x: "El certificado dura tres años y queda sin efecto por revocación, fallecimiento, disolución, resolución judicial o cese voluntario.",
      },
      {
        id: "art53",
        t: "Art. 53 · Revocación de la certificación",
        x: "La Agencia puede revocar si no se cumple el párrafo y puede pedir información. Para volver a solicitarla hay que acreditar que la causal fue subsanada.",
      },
    ],
  },
  {
    id: "L19628",
    short: "Ley 19.628",
    name: "Ley 19.628 · Protección de la vida privada (texto modificado por la Ley 21.719)",
    tipo: "Ley",
    emisor: "Congreso Nacional",
    pub: "1999-08-28",
    url: "https://www.bcn.cl/leychile/navegar?idNorma=141599",
    vig: "diferida",
    vigNote:
      "La versión que incorpora la Ley 21.719 figura con vigencia diferida y la apertura directa en la BCN devolvió contenido incompleto.",
    ver: [
      {
        n: 1,
        at: "2026-11-02",
        by: null,
        on: "Pendiente de contraste con el texto oficial",
        verified: false,
      },
    ],
    units: [
      {
        id: "art14sexies",
        t: "Art. 14 sexies · Vulneraciones de seguridad",
        x: "Resumen del equipo: regula el aviso de vulneraciones a la Agencia. Por verificar contra el texto oficial.",
      },
      {
        id: "art15ter",
        t: "Art. 15 ter · Evaluación de impacto",
        x: "Resumen del equipo: exige una evaluación de impacto previa cuando hay probable alto riesgo. Por verificar contra el texto oficial.",
      },
    ],
  },
  {
    id: "D662",
    short: "Decreto 662",
    name: "Decreto 662 (Hacienda) · Reglamento de los modelos de prevención de infracciones",
    tipo: "Decreto",
    emisor: "Ministerio de Hacienda",
    pub: "2026-09-09",
    url: "https://www.bcn.cl/leychile/navegar?idNorma=1227971",
    vig: "verificar",
    vigNote:
      "El texto oficial no pudo leerse. El contenido de este catálogo proviene de resúmenes de estudios jurídicos y consultoras. Debe contrastarlo una persona con formación jurídica.",
    ver: [
      {
        n: 1,
        at: "2026-11-09",
        by: null,
        on: "Resúmenes secundarios",
        verified: false,
      },
    ],
    units: [
      {
        id: "art3",
        t: "Art. 3 · Elementos del programa de cumplimiento",
        x: "Según resúmenes: diez elementos (letras a a j). Incluyen identificar al responsable y su representante legal, designar al delegado, caracterizar datos y tratamientos con once campos, una matriz de riesgos, protocolos proporcionales, reportes y autodenuncia, sanciones internas, un canal de denuncia interna y una cláusula abierta.",
      },
      {
        id: "art4",
        t: "Art. 4 · Incorporación en contratos o reglamento interno",
        x: "Según resúmenes: la regulación interna del programa se incorpora como obligación en contratos de trabajo y de prestación de servicios, o en el reglamento interno.",
      },
      {
        id: "art5",
        t: "Art. 5 · Difusión del programa",
        x: "Según resúmenes: debe difundirse el programa y repetirse la difusión ante cada modificación.",
      },
      {
        id: "art6",
        t: "Art. 6 · Delegado dentro del modelo",
        x: "Según resúmenes: dentro del modelo la designación del delegado es obligatoria, aunque la ley la deja como opcional.",
      },
      {
        id: "art13",
        t: "Art. 13 · Funciones del delegado",
        x: "Según resúmenes: once funciones, incluido un plan anual de trabajo con rendición de cuentas.",
      },
      {
        id: "art15",
        t: "Art. 15 · Vigencia del certificado",
        x: "Según resúmenes: tres años, renovable.",
      },
      {
        id: "art19",
        t: "Art. 19 · Requerimientos de información",
        x: "Según resúmenes: la Agencia puede exigir información, que debe entregarse íntegra y oportunamente. Entregar información falsa o incompleta es sancionable.",
      },
    ],
  },
  {
    id: "AGENCIA",
    short: "Instrucciones de la Agencia",
    name: "Instrucciones generales de la Agencia sobre certificación del modelo",
    tipo: "Instrucción general",
    emisor: "Agencia de Protección de Datos Personales",
    pub: null,
    url: null,
    vig: "sin",
    vigNote:
      "No se identificó un instrumento publicado. El procedimiento detallado de certificación queda pendiente de estas instrucciones.",
    ver: [
      {
        n: 1,
        at: "2026-11-09",
        by: null,
        on: "Sin instrumento",
        verified: false,
      },
    ],
    units: [],
  },
];

export const previewTemplates: PreviewTemplate[] = [
  {
    id: "T1",
    name: "Política de protección de datos personales",
    mpi: "3.f",
    cites: [
      ["L21719", "art48"],
      ["L21719", "art49"],
    ],
    desc: "Marco general: principios, roles y responsabilidades.",
    body: "1. Objetivo y alcance\n2. Principios aplicables\n3. Roles y responsabilidades\n4. Revisión periódica\n[FICTICIA] Complete con la realidad de [[Organización]].",
  },
  {
    id: "T2",
    name: "Procedimiento de ejercicio de derechos de titulares",
    mpi: "3.f",
    cites: [
      ["L21719", "art49"],
      ["L19628", "art15ter"],
    ],
    desc: "Cómo se reciben, registran y responden las solicitudes.",
    body: "1. Canales de recepción\n2. Verificación de identidad\n3. Plazos internos de respuesta\n4. Registro de la solicitud y de la respuesta\n[FICTICIA] Complete los plazos y responsables.",
  },
  {
    id: "T3",
    name: "Protocolo de vulneraciones de seguridad y reporte",
    mpi: "3.g",
    cites: [
      ["L19628", "art14sexies"],
      ["D662", "art3"],
    ],
    desc: "Detección, contención, reporte interno y aviso a la autoridad.",
    body: "1. Qué se considera una vulneración\n2. Reporte interno inmediato\n3. Evaluación y contención\n4. Aviso a la Agencia y a los titulares, cuando corresponda\n[FICTICIA] Complete responsables y tiempos.",
  },
  {
    id: "T4",
    name: "Régimen de sanciones internas",
    mpi: "3.h",
    cites: [
      ["L21719", "art49"],
      ["D662", "art3"],
    ],
    desc: "Conductas, medidas y procedimiento para las personas que incumplan.",
    body: "1. Conductas sancionables\n2. Medidas disciplinarias\n3. Procedimiento y garantías\n[FICTICIA] Requiere revisión laboral antes de usarse.",
  },
  {
    id: "T5",
    name: "Cláusula de incorporación del programa en contratos y reglamento interno",
    mpi: "4",
    cites: [
      ["L21719", "art49"],
      ["D662", "art4"],
    ],
    desc: "Texto para incorporar la regulación interna como obligación.",
    body: "Cláusula: la persona se obliga a cumplir el programa de cumplimiento de [[Organización]] en materia de datos personales.\n[FICTICIA] Requiere revisión jurídica y, si es reglamento interno, publicidad.",
  },
  {
    id: "T6",
    name: "Política de conservación y supresión",
    mpi: "3.d",
    cites: [["L21719", "art48"]],
    desc: "Plazos de conservación por categoría y supresión.",
    body: "1. Categorías de datos\n2. Plazos\n3. Supresión y evidencia de la supresión\n[FICTICIA] Complete con el RAT.",
  },
];

export const previewPolicies: PreviewPolicy[] = [
  {
    id: "P1",
    title: "Procedimiento de ejercicio de derechos de titulares",
    tpl: "T2",
    mpi: "3.f",
    versions: [
      {
        n: 1,
        ident: "v1.0",
        state: "vigente",
        by: "A",
        at: "2026-11-03T10:15",
        text: "1. Canales de recepción\n2. Verificación de identidad\n3. Plazos internos de respuesta\n4. Registro de la solicitud y de la respuesta\n[FICTICIA] Complete los plazos y responsables.",
        cites: [
          {
            s: "L21719",
            u: "art49",
            v: 1,
          },
          {
            s: "L19628",
            u: "art15ter",
            v: 1,
          },
        ],
        reviews: [
          {
            n: 1,
            res: "sin_obs",
            why: "[FICTICIA] Se contrastó el texto con la plantilla y las referencias citadas.",
            ref: "SIMULADA-REV-POL-001",
            by: "B",
            at: "2026-11-04T09:20",
          },
        ],
        decisions: [
          {
            n: 1,
            res: "acepta",
            why: "[FICTICIA] Se acepta la versión 1 para uso interno.",
            ref: "SIMULADA-ACTA-POL-001",
            by: "C",
            at: "2026-11-04T10:05",
          },
        ],
        hist: [
          {
            at: "2026-11-03T10:15",
            t: "Borrador creado desde la plantilla",
            by: "A",
          },
          {
            at: "2026-11-03T16:00",
            t: "Enviada a revisión",
            by: "A",
          },
          {
            at: "2026-11-04T10:05",
            t: "Aceptada por la organización",
            by: "C",
          },
          {
            at: "2026-11-05T09:00",
            t: "Puesta en vigencia",
            by: "C",
          },
        ],
        start: "2026-11-05",
        next: "2027-11-09",
        hash: "044c87ce2b5e766b5fbf6dc55fde98268fd58f0dd16de866895ef238cd3b8012",
      },
      {
        n: 2,
        ident: "v1.1",
        state: "borrador",
        by: "A",
        at: "2026-11-08T15:40",
        text: "1. Canales de recepción\n2. Verificación de identidad\n3. Plazos internos de respuesta\n4. Registro de la solicitud y de la respuesta\n[FICTICIA] Complete los plazos y responsables.\n5. (Cambio propuesto) Plazo interno de respuesta de 15 días hábiles.",
        cites: [
          {
            s: "L21719",
            u: "art49",
            v: 1,
          },
        ],
        reviews: [],
        decisions: [],
        hist: [
          {
            at: "2026-11-08T15:40",
            t: "Nueva versión creada a partir de la v1.0",
            by: "A",
          },
        ],
        start: null,
        next: "2027-11-09",
        hash: null,
      },
    ],
  },
  {
    id: "P2",
    title: "Protocolo de vulneraciones de seguridad y reporte",
    tpl: "T3",
    mpi: "3.g",
    versions: [
      {
        n: 1,
        ident: "v0.1",
        state: "borrador",
        by: "A",
        at: "2026-11-08T11:00",
        text: "1. Qué se considera una vulneración\n2. Reporte interno inmediato\n3. Evaluación y contención\n4. Aviso a la Agencia y a los titulares, cuando corresponda\n[FICTICIA] Complete responsables y tiempos.",
        cites: [
          {
            s: "L19628",
            u: "art14sexies",
            v: 1,
          },
        ],
        reviews: [],
        decisions: [],
        hist: [
          {
            at: "2026-11-08T11:00",
            t: "Borrador creado desde la plantilla",
            by: "A",
          },
        ],
        start: null,
        next: "2027-11-09",
        hash: null,
      },
    ],
  },
  {
    id: "P3",
    title: "Cláusula de incorporación del programa en contratos",
    tpl: "T5",
    mpi: "4",
    versions: [
      {
        n: 1,
        ident: "v1.0",
        state: "en_revision",
        by: "A",
        at: "2026-11-07T12:00",
        text: "Cláusula: la persona se obliga a cumplir el programa de cumplimiento de CumpleIA Demo en materia de datos personales.\n[FICTICIA] Requiere revisión jurídica y, si es reglamento interno, publicidad.",
        cites: [
          {
            s: "D662",
            u: "art4",
            v: 1,
          },
          {
            s: "L21719",
            u: "art49",
            v: 1,
          },
        ],
        reviews: [],
        decisions: [],
        hist: [
          {
            at: "2026-11-07T12:00",
            t: "Borrador creado desde la plantilla",
            by: "A",
          },
          {
            at: "2026-11-07T17:30",
            t: "Enviada a revisión",
            by: "A",
          },
        ],
        start: null,
        next: "2027-11-09",
        hash: "208e96c9c0a106f8f3b6ed72f0350e05a576b06128655acc826f8fa4e83ce1aa",
      },
    ],
  },
];

export const previewEvidences: PreviewEvidence[] = [
  {
    id: "EV1",
    title: "Acta de designación del delegado (ejemplo)",
    name: "SIMULADA-DESIGNACION-DELEGADO-001.pdf",
    ext: "pdf",
    size: 184320,
    origin: "cargada",
    fact: "2026-10-20",
    at: "2026-11-05T09:00",
    by: "A",
    desc: "[FICTICIA] Acta de ejemplo de designación por la máxima autoridad.",
    pdata: false,
    elem: "3.b",
    links: [
      {
        kind: "Evaluación de licitud",
        label: "Evaluación n.º 1 · borrador",
      },
    ],
    ret: "2031-11-05",
    scan: "limpio",
    state: "activa",
    retWhy: "",
    v: 1,
    versions: [
      {
        n: 1,
        at: "2026-11-05T09:00",
        by: "A",
        name: "SIMULADA-DESIGNACION-DELEGADO-001.pdf",
        size: 184320,
        hash: "279f516280bd0b4ce72f4aa1fd33fa8266bab07f8a44654896bdf202caf33edd",
      },
    ],
    reviews: [
      {
        n: 1,
        v: 1,
        res: "sin_obs",
        why: "[FICTICIA] El acta identifica a la persona designada y la fecha.",
        ref: "SIMULADA-REV-EVI-001",
        by: "B",
        at: "2026-11-05T11:00",
      },
    ],
    decisions: [],
  },
  {
    id: "EV2",
    title: "Exportación del RAT al 06-11 (copia del sistema)",
    name: "rat-export-2026-11-06.xlsx",
    ext: "xlsx",
    size: 48210,
    origin: "generada",
    fact: "2026-11-06",
    at: "2026-11-06T14:30",
    by: "A",
    desc: "[FICTICIA] Copia fija generada por el sistema desde el Inventario.",
    pdata: false,
    elem: "3.d",
    links: [
      {
        kind: "Tratamiento",
        label: "[FICTICIA] Gestión de trabajadores",
      },
    ],
    ret: "2031-11-05",
    scan: "limpio",
    state: "activa",
    retWhy: "",
    v: 1,
    versions: [
      {
        n: 1,
        at: "2026-11-06T14:30",
        by: "A",
        name: "rat-export-2026-11-06.xlsx",
        size: 48210,
        hash: "353e3cd6285b95f21c7aa1cae69365ac67cd90510dd025153967bf204ecfd9bf",
      },
    ],
    reviews: [],
    decisions: [],
  },
  {
    id: "EV3",
    title: "Cláusulas firmadas por el equipo (lote de ejemplo)",
    name: "SIMULADA-CLAUSULAS-FIRMADAS-LOTE-001.pdf",
    ext: "pdf",
    size: 902144,
    origin: "cargada",
    fact: "2026-11-04",
    at: "2026-11-07T08:45",
    by: "A",
    desc: "[FICTICIA] Lote de ejemplo; faltan dos firmas.",
    pdata: false,
    elem: "4",
    links: [],
    ret: "2026-12-15",
    scan: "limpio",
    state: "activa",
    retWhy: "",
    v: 1,
    versions: [
      {
        n: 1,
        at: "2026-11-07T08:45",
        by: "A",
        name: "SIMULADA-CLAUSULAS-FIRMADAS-LOTE-001.pdf",
        size: 902144,
        hash: "3cf706bc5784f185cf607c604900d17ab791f15c244f93d077810ee08c58ceea",
      },
    ],
    reviews: [
      {
        n: 1,
        v: 1,
        res: "con_obs",
        why: "[FICTICIA] Faltan las firmas de dos personas del equipo.",
        ref: "SIMULADA-REV-EVI-002",
        by: "B",
        at: "2026-11-07T16:10",
      },
    ],
    decisions: [],
  },
];

export const previewEvents: PreviewEvent[] = [
  {
    seq: 1,
    type: "politica",
    summary: "Política aceptada: Procedimiento de ejercicio de derechos de titulares v1.0",
    who: "C",
    at: "2026-11-04T10:05",
    hash: "133111a760adf0233b65dada9e72dd98f34a3e056ef5044876220a9339367cb9",
  },
  {
    seq: 2,
    type: "carga",
    summary: "Evidencia cargada: SIMULADA-DESIGNACION-DELEGADO-001.pdf",
    who: "A",
    at: "2026-11-05T09:00",
    hash: "bed01b5c30c1e4622951f9920da4b7e7824d8bc13d5dfd5cc702c73e28d97a9c",
  },
  {
    seq: 3,
    type: "revision",
    summary: "Revisión n.º 1 de EV1: sin observaciones",
    who: "B",
    at: "2026-11-05T11:00",
    hash: "d36d6966c6c1187fc1bfdadeecdb1cd698eedaf5a3e492f2d95ffcf038380131",
  },
  {
    seq: 4,
    type: "carga",
    summary: "Evidencia generada por el sistema: rat-export-2026-11-06.xlsx",
    who: "A",
    at: "2026-11-06T14:30",
    hash: "499003b0d729e032be50a2d61bffabe74cc949899350750fd342f68e2b0c39f0",
  },
  {
    seq: 5,
    type: "carga",
    summary: "Evidencia cargada: SIMULADA-CLAUSULAS-FIRMADAS-LOTE-001.pdf",
    who: "A",
    at: "2026-11-07T08:45",
    hash: "71347ecc5fed29dde895d1434196e35e850aeb342663e7d6ae27864d699b3daa",
  },
  {
    seq: 6,
    type: "revision",
    summary: "Revisión n.º 1 de EV3: con observaciones",
    who: "B",
    at: "2026-11-07T16:10",
    hash: "5cfd22ddccdf1529998df26e3cafd35653b4e1f1bd5c55f46a313ace01744978",
  },
];

export const eventTypes: Record<string, string> = {
  carga: "Carga",
  revision: "Revisión",
  decision: "Decisión",
  vinculo: "Vínculo",
  descarga: "Descarga",
  paquete: "Paquete",
  politica: "Política",
  escaneo: "Escaneo",
  retiro: "Retiro",
  verificacion: "Verificación",
};
