import { encodeWork } from "@/components/navigation/connected-navigation";
import type { MemberFunctionOut } from "@/lib/api/client";

// Resumen de funciones (revisar o decidir) por persona en Mi organización (U2). Solo lectura:
// agrupa lo que informa el servidor; no otorga ni revoca nada y no acredita cumplimiento.

export const documentNames: Record<string, string> = {
  eipd: "EIPD",
  base: "Base y fundamento",
  infancia: "Infancia y adolescencia",
};
export const functionNames: Record<string, string> = {
  revision: "Revisión",
  decision: "Decisión",
};
export const qualityNames: Record<string, string> = {
  responsable: "Responsable",
  encargado: "Encargado",
};
const stateNames: Record<string, string> = {
  vigente: "Vigente",
  vencida: "Vencida",
  revocada: "Revocada",
};

// Roles con los que se puede usar una facultad (los mismos que exige el servidor y que usa la
// matriz «Funciones de este expediente»). Un Lector la conserva, pero inactiva.
const usableRoles = ["owner", "admin", "editor"];

/** Estado a mostrar: «Inactiva» solo sustituye a «Vigente» cuando la persona es Lector. */
export function shownState(item: Pick<MemberFunctionOut, "state">, role: string): string {
  if (item.state === "vigente" && !usableRoles.includes(role)) return "Inactiva";
  return stateNames[item.state] ?? item.state;
}

export type FunctionsSummary = {
  /** Funciones con estado «Vigente» en el servidor. */
  current: number;
  /** Expedientes (evaluaciones) distintos que las contienen. */
  assessments: number;
};

export function summarize(items: MemberFunctionOut[]): FunctionsSummary {
  const current = items.filter((i) => i.state === "vigente");
  return {
    current: current.length,
    assessments: new Set(current.map((i) => i.assessment_id)).size,
  };
}

/** «1 facultad vigente en 1 expediente», «3 facultades vigentes en 2 expedientes». */
export function summaryText({ current, assessments }: FunctionsSummary): string {
  const f = current === 1 ? "1 facultad vigente" : `${current} facultades vigentes`;
  const e = assessments === 1 ? "1 expediente" : `${assessments} expedientes`;
  return `${f} en ${e}`;
}

/** «04-12-2026 14:03», en la hora local de quien consulta. */
export function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "fecha no disponible";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("es-CL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute}`;
}

/** «Registrada el … · vence el …» (o «venció el …» si el vencimiento ya pasó). */
export function registeredText(item: MemberFunctionOut): string {
  const base = `Registrada el ${stamp(item.registered_at)}`;
  if (!item.expires_at) return base;
  const verb = item.state === "vencida" ? "venció" : "vence";
  return `${base} · ${verb} el ${stamp(item.expires_at)}`;
}

export function openExpedienteHref(item: MemberFunctionOut, organizationId: string): string {
  return encodeWork({
    module: "licitud",
    section: "resumen",
    organizationId,
    treatmentId: item.treatment_id,
    assessmentId: item.assessment_id,
    step: 0,
  });
}

/** Una línea por evaluación, en orden estable: tratamiento, versión, documento y facultad. */
export function groupByAssessment(items: MemberFunctionOut[]) {
  const groups = new Map<string, MemberFunctionOut[]>();
  for (const item of items) {
    groups.set(item.assessment_id, [...(groups.get(item.assessment_id) ?? []), item]);
  }
  return [...groups.values()];
}
