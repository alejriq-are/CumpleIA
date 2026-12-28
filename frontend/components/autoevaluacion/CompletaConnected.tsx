"use client";

import { useMemo } from "react";
import { sessionToken } from "@/lib/auth/session";
import { completeApi } from "@/lib/api/autoevaluacion-completa";
import { CompletaWorkspace, type CompletaApi } from "./CompletaWorkspace";

export function CompletaConnected({
  organizationId,
  section,
  readOnly,
  organizationName,
  onSection,
}: {
  organizationId: string;
  section: string;
  readOnly: boolean;
  organizationName?: string | null;
  onSection: (section: string) => void;
}) {
  const api = useMemo<CompletaApi>(
    () => ({
      getCatalog: async () => completeApi.getCatalog(await sessionToken(), organizationId),
      getEvaluation: async () => completeApi.getEvaluation(await sessionToken(), organizationId),
      putScope: async (flagCode, body) =>
        completeApi.putScope(await sessionToken(), organizationId, flagCode, body),
      putAnswer: async (questionId, body) =>
        completeApi.putAnswer(await sessionToken(), organizationId, questionId, body),
      putOverride: async (questionId, body) =>
        completeApi.putOverride(await sessionToken(), organizationId, questionId, body),
      getResults: async () => completeApi.getResults(await sessionToken(), organizationId),
      putPlan: async (questionId, body) =>
        completeApi.putPlan(await sessionToken(), organizationId, questionId, body),
      listVersions: async () => completeApi.listVersions(await sessionToken(), organizationId),
      previewVersion: async () => completeApi.previewVersion(await sessionToken(), organizationId),
      registerVersion: async (body) =>
        completeApi.registerVersion(await sessionToken(), organizationId, body),
      getVersion: async (versionId) =>
        completeApi.getVersion(await sessionToken(), organizationId, versionId),
      importEssential: async () =>
        completeApi.importEssential(await sessionToken(), organizationId),
    }),
    [organizationId]
  );
  return (
    <CompletaWorkspace
      api={api}
      section={section}
      readOnly={readOnly}
      organizationName={organizationName}
      onSection={onSection}
    />
  );
}
