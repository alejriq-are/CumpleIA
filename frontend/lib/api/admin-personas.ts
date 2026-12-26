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

export type PersonasQuery = { q: string; limit: number; offset: number };

export type GrantBody = { payment_reference: string; notes?: string };

export type Habilitacion = {
  id: string;
  profile_id: string;
  status: "vigente" | "consumida" | "revocada";
  payment_reference: string;
  notes: string | null;
};

export const adminPersonasApi = {
  list: (token: string, query: PersonasQuery): Promise<PersonasPage> => {
    const params = new URLSearchParams({
      limit: String(query.limit),
      offset: String(query.offset),
    });
    if (query.q.trim()) params.set("q", query.q.trim());
    return apiFetch<PersonasPage>(`/admin/personas?${params.toString()}`, {
      token,
      cache: "no-store",
    });
  },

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
