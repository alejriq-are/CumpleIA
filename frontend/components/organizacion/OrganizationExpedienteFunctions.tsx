"use client";
import { useEffect, useState } from "react";
import { api, type TreatmentSummaryOut } from "@/lib/api/client";
import { licitudApi, type AssessmentSummary } from "@/lib/api/licitud";
import { sessionToken } from "@/lib/auth/session";
import { ExpedienteFunctions } from "@/components/licitud/ExpedienteFunctions";

const statusNames: Record<string, string> = {
  borrador: "borrador",
  confirmado: "confirmada",
  reemplazado: "reemplazada",
};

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
        Un expediente es una evaluación concreta de un tratamiento, con sus documentos. Revisar y
        decidir son facultades aparte del rol: se otorgan por expediente y documento, y no pasan a
        la evaluación siguiente.
      </p>
      {error && <p role="alert">{error}</p>}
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
            className="block w-full rounded border p-2"
            value={assessmentId}
            disabled={!assessments}
            onChange={(e) => setAssessmentId(e.target.value)}
          >
            <option value="">Elige una evaluación</option>
            {(assessments ?? []).map((a) => (
              <option key={a.id} value={a.id}>
                {`Evaluación n.º ${a.version} · ${statusNames[a.status] ?? a.status}`}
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
    </section>
  );
}
