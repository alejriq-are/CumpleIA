"use client";
import { useEffect, useMemo, useState } from "react";
import { api, type TreatmentSummaryOut } from "@/lib/api/client";
import { licitudApi, type AssessmentSummary } from "@/lib/api/licitud";
import { sessionToken } from "@/lib/auth/session";
import { ExpedienteFunctions } from "@/components/licitud/ExpedienteFunctions";
import { FuncionesEditor } from "@/components/autoevaluacion/RevisionDecision";
import { completeApi } from "@/lib/api/autoevaluacion-completa";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";

const statusNames: Record<string, string> = {
  borrador: "borrador",
  confirmado: "confirmada",
  reemplazado: "reemplazada",
};

type Scope = "autoevaluacion" | "tratamiento";

const PURPOSE_MAX = 60;

// Distingue evaluaciones del mismo tratamiento: número, estado y finalidad (recortada). Si aun así
// dos rótulos coinciden, se agregan los últimos caracteres del identificador.
export function assessmentLabels(rows: AssessmentSummary[]): Map<string, string> {
  const base = rows.map((a) => {
    const purpose = (a.purpose_snapshot ?? "").trim().replace(/\s+/g, " ");
    const short = purpose.length > PURPOSE_MAX ? `${purpose.slice(0, PURPOSE_MAX - 1)}…` : purpose;
    return [
      a.id,
      `Evaluación n.º ${a.version} · ${statusNames[a.status] ?? a.status}${
        short ? ` · Finalidad: ${short}` : ""
      }`,
    ] as const;
  });
  const counts = new Map<string, number>();
  for (const [, label] of base) counts.set(label, (counts.get(label) ?? 0) + 1);
  return new Map(
    base.map(([id, label]) => [
      id,
      (counts.get(label) ?? 0) > 1 ? `${label} · ref. ${id.slice(-4)}` : label,
    ])
  );
}

// Facultades por expediente: el lugar único donde se administran las facultades de revisar y de
// decidir. Se elige el expediente (tratamiento y evaluación) y se ven y gestionan las facultades
// de sus tres documentos. Las facultades valen solo para ese expediente.
export function OrganizationExpedienteFunctions({
  organizationId,
  canManage,
  initialTreatmentId,
  initialAssessmentId,
  onChanged,
}: {
  organizationId: string;
  canManage: boolean;
  initialTreatmentId?: string;
  initialAssessmentId?: string;
  onChanged?: () => void;
}) {
  const [treatments, setTreatments] = useState<TreatmentSummaryOut[] | null>(null);
  const [treatmentId, setTreatmentId] = useState(initialTreatmentId ?? "");
  const [assessments, setAssessments] = useState<AssessmentSummary[] | null>(null);
  const [assessmentId, setAssessmentId] = useState(initialAssessmentId ?? "");
  const [error, setError] = useState("");
  const [scope, setScope] = useState<Scope>(
    initialTreatmentId || initialAssessmentId ? "tratamiento" : "autoevaluacion"
  );
  const [declared, , declarationShared] = useFictionDeclaration();
  const needsDeclaration = canManage && declarationShared && !declared;
  const circuitApi = useMemo(
    () => ({
      authorities: async (kind: "revision" | "decision") =>
        completeApi.authorities(await sessionToken(), organizationId, kind),
      grantAuthority: async (
        kind: "revision" | "decision",
        body: Parameters<typeof completeApi.grantAuthority>[3]
      ) => completeApi.grantAuthority(await sessionToken(), organizationId, kind, body),
      reviewState: async (versionId: string) =>
        completeApi.reviewState(await sessionToken(), organizationId, versionId),
      registerReview: async (
        versionId: string,
        body: Parameters<typeof completeApi.registerReview>[3]
      ) => completeApi.registerReview(await sessionToken(), organizationId, versionId, body),
      decisionState: async (versionId: string) =>
        completeApi.decisionState(await sessionToken(), organizationId, versionId),
      registerDecision: async (
        versionId: string,
        body: Parameters<typeof completeApi.registerDecision>[3]
      ) => completeApi.registerDecision(await sessionToken(), organizationId, versionId, body),
      listMembers: async () =>
        api.organizations.memberDirectory(await sessionToken(), organizationId),
    }),
    [organizationId]
  );
  const labels = useMemo(() => assessmentLabels(assessments ?? []), [assessments]);

  // Si se llega desde un expediente, se conserva esa elección.
  useEffect(() => {
    if (initialTreatmentId) setTreatmentId(initialTreatmentId);
    if (initialAssessmentId) setAssessmentId(initialAssessmentId);
  }, [initialTreatmentId, initialAssessmentId]);

  useEffect(() => {
    let active = true;
    sessionToken()
      .then((token) => api.rat.treatments(token, organizationId))
      .then((list) => {
        if (!active) return;
        const rows = Array.isArray(list) ? list : [];
        setTreatments(rows);
        setError("");
        setTreatmentId((current) => (rows.some((t) => t.id === current) ? current : ""));
      })
      .catch(() => active && setError("No se pudo consultar la lista de tratamientos."));
    return () => {
      active = false;
    };
  }, [organizationId]);

  useEffect(() => {
    if (!treatmentId) {
      setAssessments(null);
      return;
    }
    let active = true;
    setAssessments(null);
    sessionToken()
      .then((token) => licitudApi.list({ token, organizationId, treatmentId }))
      .then((list) => {
        if (!active) return;
        const rows = Array.isArray(list) ? list : [];
        setAssessments(rows);
        setError("");
        setAssessmentId((current) => (rows.some((a) => a.id === current) ? current : ""));
      })
      .catch(() => active && setError("No se pudo consultar las evaluaciones del tratamiento."));
    return () => {
      active = false;
    };
  }, [organizationId, treatmentId]);

  return (
    <section aria-label="Facultades sobre los documentos" className="mt-8 space-y-3">
      <h3 className="text-lg font-semibold">Facultades sobre los documentos</h3>
      <p className="text-sm">
        Revisar y decidir son facultades aparte del rol. Elige el ámbito: la autoevaluación de la
        organización, o un tratamiento con su evaluación (sus tres documentos). Las facultades de un
        tratamiento valen solo para esa evaluación y no pasan a la siguiente.
      </p>
      {error && <p role="alert">{error}</p>}
      <label className="block max-w-md">
        Ámbito
        <select
          className="block w-full rounded border p-2"
          value={scope}
          onChange={(e) => setScope(e.target.value as Scope)}
        >
          <option value="autoevaluacion">Autoevaluación de la organización</option>
          <option value="tratamiento">Un tratamiento y su evaluación</option>
        </select>
      </label>
      {scope === "autoevaluacion" && (
        <div className="space-y-3" data-testid="functions-autoevaluacion-scope">
          <p className="text-sm">
            La autoevaluación es de toda la organización y es previa al RAT. Aquí se otorga o revoca
            quién revisa y quién decide sobre sus versiones registradas. Quien registró una versión
            no puede revisarla ni decidirla.
          </p>
          {needsDeclaration && (
            <p role="status" className="rounded bg-amber-50 p-2 text-sm text-amber-900">
              Para otorgar o revocar, marca arriba «Declaro que esta sesión usa solo datos
              ficticios». Mientras tanto solo puedes consultar.
            </p>
          )}
          <FuncionesEditor api={circuitApi} canManage={canManage} readOnly={needsDeclaration} />
        </div>
      )}
      {scope === "tratamiento" && (
        <>
          <div className="flex flex-wrap gap-4">
            <label className="block min-w-64 flex-1">
              Tratamiento
              <select
                className="block w-full rounded border p-2"
                value={treatmentId}
                disabled={!treatments}
                onChange={(e) => {
                  setTreatmentId(e.target.value);
                  setAssessmentId("");
                }}
              >
                <option value="">Elige un tratamiento</option>
                {(treatments ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-64 flex-1">
              Evaluación
              <select
                aria-label="Evaluación"
                className="block w-full rounded border p-2"
                value={assessmentId}
                disabled={!assessments}
                onChange={(e) => setAssessmentId(e.target.value)}
              >
                <option value="">Elige una evaluación</option>
                {(assessments ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {labels.get(a.id)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {treatmentId && assessments && assessments.length === 0 && (
            <p data-testid="functions-no-assessments">
              Este tratamiento todavía no tiene evaluaciones.
            </p>
          )}
          {treatmentId && assessmentId ? (
            <ExpedienteFunctions
              key={`${treatmentId}:${assessmentId}`}
              organizationId={organizationId}
              treatmentId={treatmentId}
              assessmentId={assessmentId}
              canManage={canManage}
              onChanged={onChanged}
            />
          ) : (
            <p className="text-sm" data-testid="functions-choose">
              Elige un tratamiento y una evaluación para ver y gestionar sus facultades.
            </p>
          )}
        </>
      )}
    </section>
  );
}
