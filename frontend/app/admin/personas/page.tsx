"use client";

import { useCallback } from "react";
import { PersonasYSuscriptoras } from "@/components/admin/PersonasYSuscriptoras";
import { adminPersonasApi } from "@/lib/api/admin-personas";
import { ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";

async function sessionToken() {
  const { data, error } = await createClient().auth.getSession();
  if (error || !data.session) throw new ApiError(401, "Sesión no disponible");
  return data.session.access_token;
}

export default function PersonasRegistradasPage() {
  const loadPeople = useCallback(
    async (query: Parameters<typeof adminPersonasApi.list>[1]) =>
      adminPersonasApi.list(await sessionToken(), query),
    []
  );
  const grant = useCallback(
    async (profileId: string, body: Parameters<typeof adminPersonasApi.grant>[2]) =>
      adminPersonasApi.grant(await sessionToken(), profileId, body),
    []
  );
  const revoke = useCallback(
    async (grantId: string) => adminPersonasApi.revoke(await sessionToken(), grantId),
    []
  );
  const loadHistory = useCallback(
    async (profileId: string) => adminPersonasApi.history(await sessionToken(), profileId),
    []
  );
  const loadOrganizations = useCallback(
    async (query: Parameters<typeof adminPersonasApi.organizations>[1]) =>
      adminPersonasApi.organizations(await sessionToken(), query),
    []
  );
  return (
    <PersonasYSuscriptoras
      loadPeople={loadPeople}
      grant={grant}
      revoke={revoke}
      loadHistory={loadHistory}
      loadOrganizations={loadOrganizations}
    />
  );
}
