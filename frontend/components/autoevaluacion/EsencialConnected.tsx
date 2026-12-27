"use client";

import { useMemo } from "react";
import { ApiError } from "@/lib/api/client";
import { essentialApi } from "@/lib/api/autoevaluacion-esencial";
import { createClient } from "@/lib/supabase/client";
import { EsencialWorkspace, type EsencialApi } from "./EsencialWorkspace";

async function sessionToken() {
  const { data, error } = await createClient().auth.getSession();
  if (error || !data.session) throw new ApiError(401, "Sesión no disponible");
  return data.session.access_token;
}

export function EsencialConnected() {
  const api = useMemo<EsencialApi>(
    () => ({
      getCommercial: async () => essentialApi.getCommercial(await sessionToken()),
      putCommercial: async (body) => essentialApi.putCommercial(await sessionToken(), body),
      getCatalog: async () => essentialApi.getCatalog(await sessionToken()),
      getEvaluation: async () => essentialApi.getEvaluation(await sessionToken()),
      putAnswer: async (questionId, body) =>
        essentialApi.putAnswer(await sessionToken(), questionId, body),
    }),
    []
  );
  return <EsencialWorkspace api={api} />;
}
