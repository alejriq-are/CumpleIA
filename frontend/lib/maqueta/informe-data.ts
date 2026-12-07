// Datos ficticios de la maqueta «Informe para el cliente». No vienen del backend: reproducen la
// forma de lo que hoy ya expone por expediente (expediente MVP, versiones, revisiones,
// decisiones y valoración de riesgos). Todo es FICTICIO y por verificar.
export type ReportRisk = {
  id: string;
  description: string;
  // Valores de la valoración (Valorar riesgos). `null` = sin resolver.
  valuation: { inherent: string | null; projected: string | null; residual: string | null };
  // Lo declarado en el documento EIPD.
  document: { inherent?: string; residual?: string; followUp?: string };
};
export type ReportMeasure = { id: string; description: string; status: string; risks: string[] };
export type ReportEvent = {
  at: string;
  kind: "registro" | "revision" | "decision";
  text: string;
  by: string;
};
export type ReportFile = {
  id: string;
  treatment: string;
  purpose: string;
  role: string;
  categories: string[];
  sensitive: boolean;
  subjects: string[];
  basis: string;
  basisStatus: string;
  basisCompleted: { label: string; done: boolean }[];
  eipd: {
    state: "sin_documento" | "borrador" | "registrada";
    version?: number;
    review?: "favorable" | "requiere_cambios" | "no_continuar";
    decision?: "acepta" | "requiere_cambios" | "rechaza";
    valuationCurrent: boolean | null;
    valuationRevision?: number;
    risks: ReportRisk[];
    measures: ReportMeasure[];
    sources: string;
    agency: string;
  };
  pending: string[];
  events: ReportEvent[];
  hash: string;
  generatedAt: string;
  emittedBy: string;
  // Versiones registradas que respalda el informe (cada una guardada con su fecha y su autoría).
  versions: { document: string; version: number; at: string; by: string }[];
  valuationSavedAt?: string;
  // Si el borrador cambió después de esta versión de la EIPD, esos cambios no están en ninguna versión.
  draftAfterVersion?: number;
};
export const reportFiles: ReportFile[] = [
  {
    id: "rem",
    treatment: "[FICTICIO] Remuneraciones del personal",
    purpose: "Pagar remuneraciones y cumplir obligaciones laborales y previsionales.",
    role: "Responsable",
    categories: ["Identificación", "Laborales", "Comerciales y financieros"],
    sensitive: false,
    subjects: ["Personas trabajadoras"],
    basis: "Cumplimiento de una obligación legal",
    basisStatus: "Confirmada",
    basisCompleted: [
      { label: "Alcance del tratamiento", done: true },
      { label: "Base de licitud y fundamento", done: true },
      { label: "Referencias normativas", done: true },
    ],
    eipd: {
      state: "registrada",
      version: 2,
      review: "favorable",
      decision: "acepta",
      valuationCurrent: true,
      valuationRevision: 3,
      risks: [
        {
          id: "R1",
          description: "[FICTICIA] Acceso indebido a la planilla de remuneraciones",
          valuation: { inherent: "alto", projected: "medio", residual: "bajo" },
          document: {
            inherent: "alto",
            residual: "bajo",
            followUp: "Revisar accesos cada trimestre.",
          },
        },
        {
          id: "R2",
          description: "[FICTICIA] Envío de liquidaciones a una persona equivocada",
          valuation: { inherent: "medio", projected: "bajo", residual: "bajo" },
          document: {
            inherent: "medio",
            residual: "bajo",
            followUp: "Doble verificación del envío.",
          },
        },
      ],
      measures: [
        {
          id: "M1",
          description: "[FICTICIA] Acceso por perfiles a la planilla",
          status: "Verificada",
          risks: ["R1"],
        },
        {
          id: "M2",
          description: "[FICTICIA] Envío cifrado de liquidaciones",
          status: "Verificada",
          risks: ["R2"],
        },
      ],
      sources: "Identificadas (consultadas el 05-12-2026)",
      agency: "No solicitada",
    },
    pending: [],
    events: [
      {
        at: "2026-12-02T10:20",
        kind: "registro",
        text: "Versión 1 del documento EIPD",
        by: "Persona A",
      },
      {
        at: "2026-12-03T15:05",
        kind: "registro",
        text: "Versión 2 del documento EIPD",
        by: "Persona A",
      },
      {
        at: "2026-12-04T09:40",
        kind: "revision",
        text: "Revisión n.º 1: favorable",
        by: "Persona B",
      },
      { at: "2026-12-05T11:15", kind: "decision", text: "Decisión n.º 1: acepta", by: "Persona C" },
    ],
    hash: "9f2c41ab77d3e0a15b6c8d2e4f90a1b3c5d7e9f1a3b5c7d9e1f3a5b7c9d1e3f5",
    generatedAt: "2026-12-07T09:30",
    emittedBy: "Persona B",
    valuationSavedAt: "2026-12-03T15:30",
    versions: [
      { document: "EIPD", version: 2, at: "2026-12-03T15:05", by: "Persona A" },
      { document: "Base y fundamento", version: 1, at: "2026-12-02T09:00", by: "Persona A" },
    ],
  },
  {
    id: "cam",
    treatment: "[FICTICIO] Cámaras de seguridad en bodega",
    purpose: "Resguardar bienes y la seguridad de las personas en la bodega.",
    role: "Responsable",
    categories: ["Identificación", "Tecnológicos"],
    sensitive: false,
    subjects: ["Personas trabajadoras", "Visitantes"],
    basis: "Interés legítimo",
    basisStatus: "Borrador",
    basisCompleted: [
      { label: "Alcance del tratamiento", done: true },
      { label: "Base de licitud y fundamento", done: true },
      { label: "Ponderación del interés legítimo", done: false },
    ],
    eipd: {
      state: "registrada",
      version: 1,
      review: "requiere_cambios",
      valuationCurrent: false,
      valuationRevision: 1,
      risks: [
        {
          id: "R1",
          description: "[FICTICIA] Revisión de imágenes sin necesidad",
          valuation: { inherent: "alto", projected: "medio", residual: null },
          document: { inherent: "alto", residual: "medio", followUp: "Registrar cada consulta." },
        },
        {
          id: "R2",
          description: "[FICTICIA] Conservación de imágenes más allá del plazo",
          valuation: { inherent: "medio", projected: "bajo", residual: null },
          document: { inherent: "medio" },
        },
      ],
      measures: [
        {
          id: "M1",
          description: "[FICTICIA] Borrado automático a los 30 días",
          status: "En implementación",
          risks: ["R2"],
        },
      ],
      sources: "Pendiente",
      agency: "No solicitada",
    },
    pending: [
      "Falta concluir el riesgo residual de R2.",
      "La valoración de riesgos no está vigente: el documento cambió después de guardarla.",
      "La revisión pidió cambios.",
    ],
    events: [
      {
        at: "2026-12-04T16:10",
        kind: "registro",
        text: "Versión 1 del documento EIPD",
        by: "Persona A",
      },
      {
        at: "2026-12-06T10:30",
        kind: "revision",
        text: "Revisión n.º 1: requiere cambios",
        by: "Persona B",
      },
    ],
    hash: "1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1c3d5e7f9a1b3c5d7e9f1a3b",
    generatedAt: "2026-12-07T09:30",
    emittedBy: "Persona B",
    valuationSavedAt: "2026-12-04T17:00",
    draftAfterVersion: 1,
    versions: [{ document: "EIPD", version: 1, at: "2026-12-04T16:10", by: "Persona A" }],
  },
  {
    id: "news",
    treatment: "[FICTICIO] Boletín de novedades a clientes",
    purpose: "Enviar novedades comerciales a clientes que lo solicitaron.",
    role: "Responsable",
    categories: ["Identificación", "Contacto"],
    sensitive: false,
    subjects: ["Clientes"],
    basis: "Consentimiento",
    basisStatus: "Borrador",
    basisCompleted: [
      { label: "Alcance del tratamiento", done: true },
      { label: "Base de licitud y fundamento", done: false },
    ],
    eipd: {
      state: "sin_documento",
      valuationCurrent: null,
      risks: [],
      measures: [],
      sources: "Sin información",
      agency: "Sin información",
    },
    pending: ["Falta completar la base de licitud y su fundamento."],
    events: [],
    hash: "5e7f9a1b3c5d7e9f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1c3d5e7f",
    generatedAt: "2026-12-07T09:30",
    emittedBy: "Persona B",
    versions: [],
  },
];
