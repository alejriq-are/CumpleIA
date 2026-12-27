import { apiFetch } from "./client";

// Espejo de `GET /admin/personas` (solo superadmin).
export type PersonaRegistrada = {
  id: string;
  full_name: string | null;
  email: string;
  created_at: string;
  phone: string | null;
  company_name: string | null;
  rut: string | null;
  industry: string | null;
  size: string | null;
  commercial_opt_in: boolean | null;
  notice_accepted_at: string | null;
  answered: number;
  total_questions: number | null;
  index_value: number | null;
  index_provisional: boolean | null;
  has_organization: boolean;
  grant_id: string | null;
  grant_status: "vigente" | "consumida" | "revocada" | null;
  payment_reference: string | null;
  granted_at: string | null;
  organization_id: string | null;
};

export type PersonasPage = { total: number; items: PersonaRegistrada[] };

export type PersonasFilters = {
  habilitacion?: "" | "sin_habilitar" | "vigente" | "consumida" | "revocada";
  organizacion?: "" | "con" | "sin";
  tamano?: "" | "micro" | "pequeña" | "mediana" | "grande";
  rubro?: string;
  autoevaluacion?: "" | "sin_empezar" | "en_curso" | "completa";
  contacto_comercial?: "" | "si" | "no";
  desde?: string;
  hasta?: string;
  orden?: "recientes" | "mayor_indice";
};

export type PersonasQuery = PersonasFilters & { q: string; limit: number; offset: number };

// Espejo de `GET /admin/organizaciones` (solo superadmin, solo lectura).
export type OrganizacionSuscriptora = {
  id: string;
  name: string;
  rut: string | null;
  industry: string | null;
  size: string | null;
  created_at: string;
  subscription_status: "active" | "grace" | "suspended" | "cancelled" | null;
  commitment_type: "monthly" | "annual_commitment_monthly_billing" | null;
  grace_until: string | null;
  owner_id: string | null;
  owner_name: string | null;
  owner_email: string | null;
  people_count: number;
  payment_reference: string | null;
};

export type OrganizacionesPage = { total: number; items: OrganizacionSuscriptora[] };

export type OrganizacionesQuery = {
  q: string;
  limit: number;
  offset: number;
  estado?: "" | "active" | "grace" | "suspended" | "cancelled";
  compromiso?: "" | "monthly" | "annual_commitment_monthly_billing";
  tamano?: "" | "micro" | "pequeña" | "mediana" | "grande";
  desde?: string;
  hasta?: string;
};

function buildParams(query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const text =
      typeof value === "string" ? value.trim() : value === undefined ? "" : String(value);
    if (text !== "") params.set(key, text);
  }
  return params.toString();
}

export type GrantBody = { payment_reference: string; notes?: string };

export type Habilitacion = {
  id: string;
  profile_id: string;
  status: "vigente" | "consumida" | "revocada";
  payment_reference: string;
  notes: string | null;
};

export type HabilitacionEvento = {
  from_status: string | null;
  to_status: "vigente" | "consumida" | "revocada" | string;
  created_at: string;
  actor_profile_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
};

export type HabilitacionHistorial = {
  id: string;
  status: "vigente" | "consumida" | "revocada";
  payment_reference: string;
  notes: string | null;
  granted_at: string;
  consumed_at: string | null;
  revoked_at: string | null;
  organization_id: string | null;
  organization_name: string | null;
  granted_by_id: string;
  granted_by_name: string | null;
  granted_by_email: string;
  revoked_by_id: string | null;
  revoked_by_name: string | null;
  revoked_by_email: string | null;
  events: HabilitacionEvento[];
};

export const adminPersonasApi = {
  history: (token: string, profileId: string): Promise<{ items: HabilitacionHistorial[] }> =>
    apiFetch<{ items: HabilitacionHistorial[] }>(`/admin/personas/${profileId}/habilitaciones`, {
      token,
      cache: "no-store",
    }),

  list: (token: string, query: PersonasQuery): Promise<PersonasPage> => {
    return apiFetch<PersonasPage>(`/admin/personas?${buildParams({ ...query })}`, {
      token,
      cache: "no-store",
    });
  },

  organizations: (token: string, query: OrganizacionesQuery): Promise<OrganizacionesPage> =>
    apiFetch<OrganizacionesPage>(`/admin/organizaciones?${buildParams({ ...query })}`, {
      token,
      cache: "no-store",
    }),

  grant: (token: string, profileId: string, body: GrantBody): Promise<Habilitacion> =>
    apiFetch<Habilitacion>(`/admin/personas/${profileId}/habilitaciones`, {
      token,
      method: "POST",
      body,
    }),

  revoke: (token: string, grantId: string): Promise<Habilitacion> =>
    apiFetch<Habilitacion>(`/admin/habilitaciones/${grantId}/revocar`, {
      token,
      method: "POST",
    }),
};
