"use client";

import { useCallback } from "react";
import { CatalogoRiesgo } from "@/components/admin/CatalogoRiesgo";
import { adminRiesgoApi } from "@/lib/api/admin-riesgo";
import { ApiError } from "@/lib/api/client";
import { createClient } from "@/lib/supabase/client";

async function sessionToken() {
  const { data, error } = await createClient().auth.getSession();
  if (error || !data.session) throw new ApiError(401, "Sesión no disponible");
  return data.session.access_token;
}

export default function CatalogoAutoevaluacionPage() {
  const load = useCallback(async () => adminRiesgoApi.catalogo(await sessionToken()), []);
  return <CatalogoRiesgo load={load} />;
}
