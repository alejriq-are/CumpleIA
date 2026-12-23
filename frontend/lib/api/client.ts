const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// Tipos espejo de los schemas del backend
export type ProfileOut = {
  id: string;
  email: string;
  full_name: string | null;
  is_superadmin: boolean;
};

export type MembershipOut = {
  organization_id: string;
  role: string;
};

export type OrganizationOut = {
  id: string;
  name: string;
  role: string;
};

export type OrganizationMembershipOut = {
  id: string;
  name: string;
  rut: string | null;
  industry: string | null;
  size: string | null;
  // Ingresos anuales en UF (texto decimal del servidor, p. ej. "30000.00").
  annual_sales_uf?: string | null;
  address?: string | null;
  commune?: string | null;
  region?: string | null;
  legal_representative_name?: string | null;
  legal_representative_email?: string | null;
  dpo_name?: string | null;
  dpo_email?: string | null;
  role: string;
};

export type OrganizationCreate = {
  name: string;
  rut?: string;
  industry?: string;
  size?: string;
  // El tamaño se clasifica en el servidor a partir de los ingresos anuales en UF.
  annual_sales_uf?: string;
  address?: string;
  commune?: string;
  region?: string;
  legal_representative_name?: string;
  legal_representative_email?: string;
  dpo_name?: string;
  dpo_email?: string;
};

export type OrganizationUpdate = Omit<OrganizationCreate, "size">;

// Persona con membresía; `profile_id` es el identificador con el que se otorgan facultades.
export type OrganizationMemberOut = {
  profile_id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
  // Cargo y área en esta organización (opcionales).
  job_title?: string | null;
  area?: string | null;
  // Nombre que la organización dio a la persona; `full_name` ya es el efectivo.
  display_name?: string | null;
};

// Lo que ve cualquier rol de las demás personas: sin correo.
export type MemberDirectoryOut = {
  profile_id: string;
  full_name: string | null;
  role: string;
  job_title: string | null;
  area: string | null;
};

// Estado de una función de revisión o decisión de una persona en una evaluación (U2, solo lectura).
export type MemberFunctionOut = {
  profile_id: string;
  treatment_id: string;
  treatment_name: string;
  assessment_id: string;
  assessment_version: number;
  document: "eipd" | "base" | "infancia";
  function: "revision" | "decision";
  state: "vigente" | "vencida" | "revocada";
  expires_at: string | null;
  quality: "responsable" | "encargado" | null;
  // Fecha y hora del último registro de la función (otorgada o revocada).
  registered_at: string;
};

export type MembershipEventOut = {
  id: string;
  action: "role_changed" | "removed" | "details_changed";
  actor_profile_id: string;
  actor_email: string;
  actor_name?: string | null;
  target_profile_id: string;
  target_email: string;
  target_name?: string | null;
  role_before: string;
  role_after: string | null;
  // Solo en "details_changed": valor anterior y nuevo de cada campo modificado.
  details?: Partial<
    Record<"display_name" | "job_title" | "area", { before: string | null; after: string | null }>
  > | null;
  created_at: string;
};

export type InvitationOut = {
  id: string;
  email: string;
  role: string;
  state: "pending" | "expired" | "accepted" | "cancelled";
  created_by_email: string;
  created_at: string;
  expires_at: string;
  resolved_at: string | null;
  job_title?: string | null;
  area?: string | null;
};
// `code` solo viene al crear: se muestra una vez y en la base queda únicamente su huella.
export type InvitationCreated = InvitationOut & { code: string };
export type InvitationPreview = {
  organization_name: string;
  role: string;
  invited_email_hint: string;
  email_matches: boolean;
};
export type InvitationAccepted = { organization_id: string; role: string };

export type OrganizationDetailOut = {
  id: string;
  name: string;
  rut: string | null;
  industry: string | null;
  size: string | null;
  annual_sales_uf: string | null;
  address: string | null;
  commune: string | null;
  region: string | null;
  legal_representative_name: string | null;
  legal_representative_email: string | null;
  dpo_name: string | null;
  dpo_email: string | null;
};

export type HealthOut = {
  status: string;
  database: string;
};

// Módulo 1 — configuración versionada del cuestionario de autodiagnóstico.
// El riesgo viaja como 'Alto'/'Medio'/'Bajo': el backend hace la conversión
// de/hacia el enum interno en minúscula (ver app/services/cuestionario_config.py).
export type RiesgoDisplay = "Alto" | "Medio" | "Bajo";

export type ObligacionOut = {
  id: string;
  numero_guia: string;
  nombre: string;
};

export type SeccionOut = {
  id: string;
  numero_romano: string;
  nombre: string;
  obligacion_id: string;
  orden: number;
  peso_pct: number;
};

export type PreguntaOut = {
  id: string;
  seccion_id: string;
  texto: string;
  orden: number;
  riesgo: RiesgoDisplay;
};

export type CreadoPorOut = {
  id: string;
  email: string;
  full_name: string | null;
};

export type ConfigVersionOut = {
  numero_version: number;
  activa: boolean;
  nota: string | null;
  creado_en: string;
  creado_por: CreadoPorOut;
};

export type ConfigCuestionarioOut = {
  version: ConfigVersionOut;
  obligaciones: ObligacionOut[];
  secciones: SeccionOut[];
  preguntas: PreguntaOut[];
};

export type GuardarConfigRequest = {
  nota?: string;
  pesos: { seccion_id: string; peso_pct: number }[];
  riesgos: { pregunta_id: string; riesgo: RiesgoDisplay }[];
};

// Módulo 1 — Autodiagnóstico (Tareas 3-5). `answer` viaja como el mismo
// literal 'Sí'/'Parcial'/'No'/'N/A' que valida el backend (ver
// app/api/diagnostico.py::RespuestaAnswer).
export type OpcionRespuesta = "Sí" | "Parcial" | "No" | "N/A";

export type ObligacionCuestionarioOut = {
  id: string;
  numero_guia: string;
  nombre: string;
};

export type SeccionCuestionarioOut = {
  id: string;
  numero_romano: string;
  nombre: string;
  obligacion_id: string;
  orden: number;
};

export type PreguntaCuestionarioOut = {
  id: string;
  seccion_id: string;
  texto: string;
  orden: number;
};

export type CuestionarioOut = {
  opciones_respuesta: OpcionRespuesta[];
  obligaciones: ObligacionCuestionarioOut[];
  secciones: SeccionCuestionarioOut[];
  preguntas: PreguntaCuestionarioOut[];
};

export type RespuestaIn = {
  pregunta_id: string;
  answer: OpcionRespuesta;
  notes?: string;
};

export type RespuestaOut = {
  pregunta_id: string;
  answer: string | null;
  notes: string | null;
};

export type PuntajeSeccionOut = {
  seccion_id: string;
  numero_romano: string;
  nombre: string;
  score: number | null;
};

export type HallazgoOut = {
  id: string;
  pregunta_id: string | null;
  seccion_id: string | null;
  description: string;
  // `risk` es el riesgo ajustado (degradado si la respuesta fue 'Parcial');
  // `risk_base` es el riesgo del catálogo antes de esa degradación.
  risk: RiesgoDisplay;
  risk_base: RiesgoDisplay | null;
  answer: OpcionRespuesta | null;
  status: string;
  corrective_action: string | null;
  responsible: string | null;
};

export type CitaOut = {
  source: string;
  reference: string;
};

export type NarrativaHallazgoOut = {
  finding_id: string;
  narrativa: string;
  citas: CitaOut[];
};

export type InformeOut = {
  resumen_ejecutivo: string;
  narrativas: NarrativaHallazgoOut[];
  generado_en: string;
};

export type DiagnosticoActualOut = {
  id: string;
  status: "en_progreso" | "completado";
  global_score: number | null;
  puntaje_por_seccion: PuntajeSeccionOut[];
  respuestas: RespuestaOut[];
  hallazgos: HallazgoOut[];
  informe: InformeOut | null;
};

// Módulo 2 — Inventario / RAT.
export type TreatmentStatus = "borrador" | "activo" | "archivado";

export interface TreatmentVersionBundle {
  actividad: Record<string, unknown>;
  estado: string;
  secciones: Record<string, Record<string, unknown>[]>;
  version: number;
  reason: string;
  registered_by: string;
}
export interface TreatmentVersionSummary {
  id: string;
  version: number;
  created_by: string;
  created_at: string;
  reason: string;
  bundle_hash: string;
}
export interface TreatmentVersionOut extends TreatmentVersionSummary {
  bundle: TreatmentVersionBundle;
}
export interface TreatmentVersionPreview {
  material: Omit<TreatmentVersionBundle, "version" | "reason" | "registered_by">;
  source_hash: string;
  latest_version: number;
}

export interface TreatmentEventOut {
  id: string;
  treatment_id: string;
  actor_profile_id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export type TreatmentSummaryOut = {
  id: string;
  name: string;
  organization_role: "responsable" | "encargado" | null;
  business_area: string | null;
  status: TreatmentStatus;
  created_at: string;
  activated_at: string | null;
  archived_at: string | null;
  status_changed_at: string | null;
  updated_at?: string | null;
};

export type OrganizationRole = "responsable" | "encargado";
export type DeclarationStatus = "si" | "no" | "pendiente";

export type TreatmentDetailOut = TreatmentSummaryOut & {
  description: string | null;
  data_flow_description: string | null;
  start_date: string | null;
  last_reviewed_at: string | null;
  next_review_at: string | null;
  retention_rule: string | null;
  systems_declaration: DeclarationStatus | null;
  vendors_declaration: DeclarationStatus | null;
  international_transfers_declaration: DeclarationStatus | null;
  deletion_method: string | null;
  has_automated_decisions: boolean;
  automated_decision_description: string | null;
  purposes: TreatmentPurposeOut[];
  data_categories: TreatmentDataCategoryOut[];
  data_subjects: TreatmentDataSubjectOut[];
  data_sources: TreatmentDataSourceOut[];
  systems: SystemOut[];
  vendors: TreatmentVendorOut[];
  international_transfers: InternationalTransferOut[];
};

export type TreatmentCreate = {
  name: string;
  description?: string | null;
  organization_role?: OrganizationRole | null;
  business_area?: string | null;
  data_flow_description?: string | null;
  start_date?: string | null;
  next_review_at?: string | null;
  retention_rule?: string | null;
  systems_declaration?: DeclarationStatus | null;
  vendors_declaration?: DeclarationStatus | null;
  international_transfers_declaration?: DeclarationStatus | null;
  deletion_method?: string | null;
  has_automated_decisions?: boolean;
  automated_decision_description?: string | null;
};

export type TreatmentUpdate = Partial<TreatmentCreate> & {
  status?: TreatmentStatus | null;
};

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

type FetchOptions = {
  token: string;
  organizationId?: string;
  method?: string;
  body?: unknown;
  cache?: RequestCache;
};

export async function apiFetch<T>(path: string, opts: FetchOptions): Promise<T> {
  const { token, organizationId, method = "GET", body } = opts;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  if (organizationId) {
    headers["X-Organization-Id"] = organizationId;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...(opts.cache ? { cache: opts.cache } : {}),
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    const reason: unknown = (detail as { detail?: unknown })?.detail;
    throw new ApiError(
      res.status,
      typeof reason === "string" ? reason : `Error ${res.status}`,
      reason
    );
  }

  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

// Variante de apiFetch para GET /diagnostico/actual: la organización todavía
// sin diagnóstico no es un error de la UI, es el estado inicial esperado —
// se resuelve a `null` en vez de forzar a cada pantalla a parsear el 404.
async function apiFetchOrNull<T>(path: string, opts: FetchOptions): Promise<T | null> {
  const { token, organizationId } = opts;

  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(organizationId ? { "X-Organization-Id": organizationId } : {}),
    },
  });

  if (res.status === 404) return null;

  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    const reason: unknown = (detail as { detail?: unknown })?.detail;
    throw new ApiError(
      res.status,
      typeof reason === "string" ? reason : `Error ${res.status}`,
      reason
    );
  }

  return res.json() as Promise<T>;
}

// GET /diagnostico/informe/exportar devuelve HTML descargable, no JSON —
// apiFetch no aplica (asume siempre `res.json()`).
async function fetchBlob(
  path: string,
  { token, organizationId }: { token: string; organizationId: string }
): Promise<Blob> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Organization-Id": organizationId,
    },
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(
      res.status,
      (detail as { detail?: string })?.detail ?? `Error ${res.status}`
    );
  }

  return res.blob();
}

export const api = {
  health: (): Promise<HealthOut> => fetch(`${API_URL}/health`).then((r) => r.json()),

  me: {
    get: (token: string): Promise<ProfileOut> => apiFetch<ProfileOut>("/me", { token }),

    // Cada persona actualiza su propio nombre. Vacío o null lo borra.
    updateName: (token: string, fullName: string | null): Promise<ProfileOut> =>
      apiFetch<ProfileOut>("/me", { token, method: "PATCH", body: { full_name: fullName } }),

    membership: (token: string, organizationId: string): Promise<MembershipOut> =>
      apiFetch<MembershipOut>("/me/membership", { token, organizationId }),

    // Organizaciones del usuario con su rol; no requiere X-Organization-Id.
    // Lista vacía si aún no pertenece a ninguna. Útil para el onboarding.
    organizations: (token: string): Promise<OrganizationMembershipOut[]> =>
      apiFetch<OrganizationMembershipOut[]>("/me/organizations", { token }),
  },

  invitations: {
    // Quien recibe el enlace aún no es miembro: estas rutas no llevan organización.
    preview: (token: string, code: string): Promise<InvitationPreview> =>
      apiFetch<InvitationPreview>("/invitations/preview", {
        token,
        method: "POST",
        body: { code },
      }),
    accept: (token: string, code: string): Promise<InvitationAccepted> =>
      apiFetch<InvitationAccepted>("/invitations/accept", {
        token,
        method: "POST",
        body: { code },
      }),
  },

  organizations: {
    // Onboarding: crea la organización y deja al usuario actual como owner.
    create: (token: string, body: OrganizationCreate): Promise<OrganizationOut> =>
      apiFetch<OrganizationOut>("/organizations", { token, method: "POST", body }),

    // Personas de la organización (solo lectura) — requiere Permission.manage_members.
    members: (token: string, organizationId: string): Promise<OrganizationMemberOut[]> =>
      apiFetch<OrganizationMemberOut[]>("/organizations/members", { token, organizationId }),

    // Cambia el rol de otra persona (R1). El Administrador solo gestiona Editor y Lector.
    changeMemberRole: (
      token: string,
      organizationId: string,
      profileId: string,
      role: string
    ): Promise<OrganizationMemberOut> =>
      apiFetch<OrganizationMemberOut>(`/organizations/members/${profileId}`, {
        token,
        organizationId,
        method: "PATCH",
        body: { role },
      }),

    // Nombre, rol, cargo y área de las personas, para cualquier rol (sin correo).
    memberDirectory: (token: string, organizationId: string): Promise<MemberDirectoryOut[]> =>
      apiFetch<MemberDirectoryOut[]>("/organizations/members/directory", { token, organizationId }),

    // Edita cargo y área de una persona (solo quien administra). Vacío o null borra el campo.
    updateMemberDetails: (
      token: string,
      organizationId: string,
      profileId: string,
      body: { job_title?: string | null; area?: string | null; display_name?: string | null }
    ): Promise<OrganizationMemberOut> =>
      apiFetch<OrganizationMemberOut>(`/organizations/members/${profileId}/details`, {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),

    // Quita a otra persona de la organización (no borra su cuenta).
    removeMember: (token: string, organizationId: string, profileId: string): Promise<void> =>
      apiFetch<void>(`/organizations/members/${profileId}`, {
        token,
        organizationId,
        method: "DELETE",
      }),

    // Funciones de revisión y decisión de cada persona en toda la organización (U2).
    memberFunctions: (token: string, organizationId: string): Promise<MemberFunctionOut[]> =>
      apiFetch<MemberFunctionOut[]>("/organizations/members/functions", {
        token,
        organizationId,
      }),

    // Historial de cambios de rol y bajas.
    memberEvents: (token: string, organizationId: string): Promise<MembershipEventOut[]> =>
      apiFetch<MembershipEventOut[]>("/organizations/members/events", { token, organizationId }),

    // Invitaciones por enlace de un solo uso (R2).
    invitations: (token: string, organizationId: string): Promise<InvitationOut[]> =>
      apiFetch<InvitationOut[]>("/organizations/invitations", { token, organizationId }),
    invite: (
      token: string,
      organizationId: string,
      body: { email: string; role: string; job_title?: string | null; area?: string | null }
    ): Promise<InvitationCreated> =>
      apiFetch<InvitationCreated>("/organizations/invitations", {
        token,
        organizationId,
        method: "POST",
        body,
      }),
    cancelInvitation: (token: string, organizationId: string, id: string): Promise<void> =>
      apiFetch<void>(`/organizations/invitations/${id}`, {
        token,
        organizationId,
        method: "DELETE",
      }),

    // Edita los datos de la organización (el tamaño se calcula de los ingresos en UF) — requiere Permission.manage_organization.
    update: (
      token: string,
      organizationId: string,
      body: OrganizationUpdate
    ): Promise<OrganizationDetailOut> =>
      apiFetch<OrganizationDetailOut>("/organizations", {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),
  },

  // Config global (no tenant-scoped): no requiere X-Organization-Id.
  cuestionarioConfig: {
    get: (token: string): Promise<ConfigCuestionarioOut> =>
      apiFetch<ConfigCuestionarioOut>("/cuestionario-config", { token }),

    // Solo superadmin; el backend responde 403 para cualquier otro rol.
    save: (token: string, body: GuardarConfigRequest): Promise<ConfigCuestionarioOut> =>
      apiFetch<ConfigCuestionarioOut>("/cuestionario-config", {
        token,
        method: "POST",
        body,
      }),
  },

  // Módulo 1 — Autodiagnóstico (Tareas 3-5). Todos requieren X-Organization-Id.
  diagnostico: {
    cuestionario: (token: string, organizationId: string): Promise<CuestionarioOut> =>
      apiFetch<CuestionarioOut>("/diagnostico/cuestionario", { token, organizationId }),

    guardarRespuestas: (
      token: string,
      organizationId: string,
      respuestas: RespuestaIn[]
    ): Promise<DiagnosticoActualOut> =>
      apiFetch<DiagnosticoActualOut>("/diagnostico/respuestas", {
        token,
        organizationId,
        method: "POST",
        body: { respuestas },
      }),

    // null si la organización todavía no tiene un diagnóstico en curso
    // (404 del backend — ver apiFetchOrNull).
    actual: (token: string, organizationId: string): Promise<DiagnosticoActualOut | null> =>
      apiFetchOrNull<DiagnosticoActualOut>("/diagnostico/actual", { token, organizationId }),

    // 409 si el diagnóstico existe pero no está `completado` — el backend
    // ya valida esto, aquí solo se propaga el mensaje via apiFetch.
    generarInforme: (token: string, organizationId: string): Promise<DiagnosticoActualOut> =>
      apiFetch<DiagnosticoActualOut>("/diagnostico/informe", {
        token,
        organizationId,
        method: "POST",
      }),

    // HTML autocontenido (Tarea 5) — el componente que llama esto arma el
    // Blob URL y dispara la descarga en el navegador.
    exportarInforme: (token: string, organizationId: string): Promise<Blob> =>
      fetchBlob("/diagnostico/informe/exportar", { token, organizationId }),
  },

  // Módulo 2 — Inventario / RAT. Requiere X-Organization-Id y suscripción M2+.
  rat: {
    treatments: (token: string, organizationId: string): Promise<TreatmentSummaryOut[]> =>
      apiFetch<TreatmentSummaryOut[]>("/rat/treatments", {
        token,
        organizationId,
      }),

    getTreatment: (
      token: string,
      organizationId: string,
      treatmentId: string
    ): Promise<TreatmentDetailOut> =>
      apiFetch<TreatmentDetailOut>(`/rat/treatments/${treatmentId}`, {
        token,
        organizationId,
      }),

    treatmentEvents: (
      token: string,
      organizationId: string,
      treatmentId: string
    ): Promise<TreatmentEventOut[]> =>
      apiFetch<TreatmentEventOut[]>(`/rat/treatments/${treatmentId}/events`, {
        token,
        organizationId,
      }),

    treatmentVersions: (
      token: string,
      organizationId: string,
      treatmentId: string
    ): Promise<TreatmentVersionSummary[]> =>
      apiFetch<TreatmentVersionSummary[]>(`/rat/treatments/${treatmentId}/versions`, {
        token,
        organizationId,
      }),

    treatmentVersion: (
      token: string,
      organizationId: string,
      treatmentId: string,
      versionId: string
    ): Promise<TreatmentVersionOut> =>
      apiFetch<TreatmentVersionOut>(`/rat/treatments/${treatmentId}/versions/${versionId}`, {
        token,
        organizationId,
      }),

    previewTreatmentVersion: (
      token: string,
      organizationId: string,
      treatmentId: string
    ): Promise<TreatmentVersionPreview> =>
      apiFetch<TreatmentVersionPreview>(`/rat/treatments/${treatmentId}/versions/preview`, {
        token,
        organizationId,
      }),

    registerTreatmentVersion: (
      token: string,
      organizationId: string,
      treatmentId: string,
      body: {
        request_id: string;
        expected_source_hash: string;
        expected_latest_version: number;
        reason: string;
      }
    ): Promise<TreatmentVersionOut> =>
      apiFetch<TreatmentVersionOut>(`/rat/treatments/${treatmentId}/versions`, {
        token,
        organizationId,
        method: "POST",
        body,
      }),

    createTreatment: (
      token: string,
      organizationId: string,
      body: TreatmentCreate
    ): Promise<TreatmentDetailOut> =>
      apiFetch<TreatmentDetailOut>("/rat/treatments", {
        token,
        organizationId,
        method: "POST",
        body,
      }),

    updateTreatment: (
      token: string,
      organizationId: string,
      treatmentId: string,
      body: TreatmentUpdate
    ): Promise<TreatmentDetailOut> =>
      apiFetch<TreatmentDetailOut>(`/rat/treatments/${treatmentId}`, {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),
    replacePurposes: (
      token: string,
      organizationId: string,
      treatmentId: string,
      items: TreatmentPurposeIn[]
    ): Promise<TreatmentPurposeOut[]> =>
      apiFetch<TreatmentPurposeOut[]>(`/rat/treatments/${treatmentId}/purposes`, {
        token,
        organizationId,
        method: "PUT",
        body: { items },
      }),
    replaceDataCategories: (
      token: string,
      organizationId: string,
      treatmentId: string,
      items: TreatmentDataCategoryIn[]
    ): Promise<TreatmentDataCategoryOut[]> =>
      apiFetch<TreatmentDataCategoryOut[]>(`/rat/treatments/${treatmentId}/data-categories`, {
        token,
        organizationId,
        method: "PUT",
        body: { items },
      }),
    replaceDataSubjects: (
      token: string,
      organizationId: string,
      treatmentId: string,
      items: TreatmentDataSubjectIn[]
    ): Promise<TreatmentDataSubjectOut[]> =>
      apiFetch<TreatmentDataSubjectOut[]>(`/rat/treatments/${treatmentId}/data-subjects`, {
        token,
        organizationId,
        method: "PUT",
        body: { items },
      }),
    replaceDataSources: (
      token: string,
      organizationId: string,
      treatmentId: string,
      items: TreatmentDataSourceIn[]
    ): Promise<TreatmentDataSourceOut[]> =>
      apiFetch<TreatmentDataSourceOut[]>(`/rat/treatments/${treatmentId}/data-sources`, {
        token,
        organizationId,
        method: "PUT",
        body: { items },
      }),
    listSystems: (token: string, organizationId: string): Promise<SystemOut[]> =>
      apiFetch<SystemOut[]>("/rat/systems", { token, organizationId }),

    createSystem: (token: string, organizationId: string, body: SystemCreate): Promise<SystemOut> =>
      apiFetch<SystemOut>("/rat/systems", {
        token,
        organizationId,
        method: "POST",
        body,
      }),

    updateSystem: (
      token: string,
      organizationId: string,
      systemId: string,
      body: SystemUpdate
    ): Promise<SystemOut> =>
      apiFetch<SystemOut>(`/rat/systems/${systemId}`, {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),

    deleteSystem: (token: string, organizationId: string, systemId: string): Promise<void> =>
      apiFetch<void>(`/rat/systems/${systemId}`, {
        token,
        organizationId,
        method: "DELETE",
      }),

    replaceSystems: (
      token: string,
      organizationId: string,
      treatmentId: string,
      systemIds: string[]
    ): Promise<void> =>
      apiFetch<void>(`/rat/treatments/${treatmentId}/systems`, {
        token,
        organizationId,
        method: "PUT",
        body: { system_ids: systemIds },
      }),
    listVendors: (token: string, organizationId: string): Promise<VendorOut[]> =>
      apiFetch<VendorOut[]>("/rat/vendors", { token, organizationId }),

    createVendor: (token: string, organizationId: string, body: VendorCreate): Promise<VendorOut> =>
      apiFetch<VendorOut>("/rat/vendors", {
        token,
        organizationId,
        method: "POST",
        body,
      }),

    updateVendor: (
      token: string,
      organizationId: string,
      vendorId: string,
      body: VendorUpdate
    ): Promise<VendorOut> =>
      apiFetch<VendorOut>(`/rat/vendors/${vendorId}`, {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),

    deleteVendor: (token: string, organizationId: string, vendorId: string): Promise<void> =>
      apiFetch<void>(`/rat/vendors/${vendorId}`, {
        token,
        organizationId,
        method: "DELETE",
      }),

    replaceVendors: (
      token: string,
      organizationId: string,
      treatmentId: string,
      items: TreatmentVendorIn[]
    ): Promise<TreatmentVendorOut[]> =>
      apiFetch<TreatmentVendorOut[]>(`/rat/treatments/${treatmentId}/vendors`, {
        token,
        organizationId,
        method: "PUT",
        body: { items },
      }),

    createInternationalTransfer: (
      token: string,
      organizationId: string,
      treatmentId: string,
      body: InternationalTransferCreate
    ): Promise<InternationalTransferOut> =>
      apiFetch<InternationalTransferOut>(`/rat/treatments/${treatmentId}/international-transfers`, {
        token,
        organizationId,
        method: "POST",
        body,
      }),

    updateInternationalTransfer: (
      token: string,
      organizationId: string,
      transferId: string,
      body: InternationalTransferUpdate
    ): Promise<InternationalTransferOut> =>
      apiFetch<InternationalTransferOut>(`/rat/international-transfers/${transferId}`, {
        token,
        organizationId,
        method: "PATCH",
        body,
      }),

    deleteInternationalTransfer: (
      token: string,
      organizationId: string,
      transferId: string
    ): Promise<void> =>
      apiFetch<void>(`/rat/international-transfers/${transferId}`, {
        token,
        organizationId,
        method: "DELETE",
      }),
  },
};

export type TreatmentPurposeIn = {
  purpose: string;
  is_primary: boolean;
  sort_order: number;
};

export type TreatmentPurposeOut = TreatmentPurposeIn & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type TreatmentDataCategoryIn = {
  category_code: string;
  category_name: string;
  is_sensitive: boolean;
  notes: string | null;
};

export type TreatmentDataCategoryOut = TreatmentDataCategoryIn & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type TreatmentDataSubjectIn = {
  category_code: string;
  category_name: string;
  includes_children: boolean;
  includes_adolescents: boolean;
  is_vulnerable_group: boolean;
  notes: string | null;
};

export type TreatmentDataSubjectOut = TreatmentDataSubjectIn & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type DataSourceType =
  "titular" | "tercero" | "fuente_publica" | "recogida_automatica" | "otro";

export type TreatmentDataSourceIn = {
  source_type: DataSourceType;
  description: string | null;
  is_public_source: boolean;
};

export type TreatmentDataSourceOut = TreatmentDataSourceIn & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type SystemCreate = {
  name: string;
  provider?: string | null;
  hosting_location?: string | null;
  hosting_country?: string | null;
};

export type SystemUpdate = Partial<SystemCreate>;

export type SystemOut = {
  id: string;
  name: string;
  provider: string | null;
  hosting_location: string | null;
  hosting_country: string | null;
  created_at: string;
  updated_at: string;
};

export type AdequacyStatus = "adecuado" | "no_adecuado" | "pendiente" | "no_determinado";

export type InternationalTransferCreate = {
  vendor_id?: string | null;
  recipient_name?: string | null;
  destination_country: string;
  adequacy_status?: AdequacyStatus;
  mechanism?: string | null;
  guarantees_description?: string | null;
  evidence_reference?: string | null;
};

export type InternationalTransferUpdate = Partial<InternationalTransferCreate>;

export type InternationalTransferOut = {
  id: string;
  treatment_id: string;
  vendor_id: string | null;
  recipient_name: string | null;
  destination_country: string;
  adequacy_status: AdequacyStatus;
  mechanism: string | null;
  guarantees_description: string | null;
  evidence_reference: string | null;
  created_at: string;
  updated_at: string;
};

export type VendorRelationshipType = "encargado" | "cesionario" | "otro";

export type VendorCreate = {
  name: string;
  country?: string | null;
};

export type VendorUpdate = Partial<VendorCreate>;

export type VendorOut = {
  id: string;
  name: string;
  country: string | null;
  created_at: string;
  updated_at: string;
};

export type TreatmentVendorIn = {
  vendor_id: string;
  relationship_type: VendorRelationshipType;
  purpose: string | null;
  has_data_access: boolean;
  has_contract: boolean;
  contract_reference: string | null;
  engagement_object: string | null;
  engagement_duration: string | null;
  has_subprocessors: boolean;
  notes: string | null;
};

export type TreatmentVendorOut = TreatmentVendorIn & {
  id: string;
  created_at: string;
  updated_at: string;
};
