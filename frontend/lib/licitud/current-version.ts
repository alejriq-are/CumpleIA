import { formatDay } from "./format-date";
import { apiFetch } from "@/lib/api/client";
import { childEipdApi } from "@/lib/api/child-eipd";
import { childReviewV2Api } from "@/lib/api/child-review-v2";
import { eipdVersionsApi } from "@/lib/api/eipd-versions";
import { documentNames, type DocumentKey, type StatusScope } from "./document-status";

// «Estado actual» de un documento: la última versión aceptada y la que está en curso. Solo
// lee. Las demás versiones siguen existiendo y se consultan en el historial; aquí no se
// oculta ni se borra nada. Aceptar una versión no activa la EIPD.
export type AcceptedVersion = {
  version: number;
  date: string;
  reference: string;
  // «ok»: sin diferencias detectadas; «revisar»: requiere nueva revisión (con motivo);
  // «sin_dato»: el servidor no informa la correspondencia para este documento.
  match: "ok" | "revisar" | "sin_dato";
  why?: string;
};
export type CurrentVersionState = {
  key: DocumentKey;
  state: "none" | "ok" | "error";
  total: number;
  latest?: { version: number; date: string; text: string };
  accepted?: AcceptedVersion;
  acceptedIsLatest?: boolean;
  // true si se revisaron solo las versiones más recientes y no se halló una aceptada.
  capped?: boolean;
};
// Máximo de versiones consultadas hacia atrás buscando la última aceptada.
export const scanLimit = 8;
type Item = { id: string; version: number; created_at?: string };
type Decision = { sequence: number; outcome: string; reference?: string; created_at?: string };
type DecisionInfo = { decisions?: unknown; historical_acceptance_reason?: unknown };
const decisionLabels: Record<string, string> = {
  requiere_cambios: "Decisión de la organización: requiere cambios",
  rechaza: "Decisión de la organización: rechazada",
};
const reviewLabels: Record<string, string> = {
  favorable: "favorable",
  requiere_cambios: "requiere cambios",
  no_continuar: "no continuar",
};
const base = (s: StatusScope) =>
  `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}`;
const day = (value?: string) => (value ? formatDay(value) : "");
const lastOf = (value: unknown): Decision | undefined => {
  if (!Array.isArray(value)) return undefined;
  return (value as Decision[]).reduce<Decision | undefined>(
    (a, b) => (!a || Number(b.sequence) > Number(a.sequence) ? b : a),
    undefined
  );
};
async function documentVersions(
  s: StatusScope,
  key: "eipd" | "base",
  list: Item[]
): Promise<CurrentVersionState> {
  const name = key === "eipd" ? "eipd-versions" : "base-fundamento-versions";
  const url = (id: string) => `${base(s)}/${name}/v1/${encodeURIComponent(id)}`;
  const sorted = [...list].sort((a, b) => b.version - a.version);
  if (!sorted.length) return { key, state: "none", total: 0 };
  const info = (item: Item) =>
    apiFetch<DecisionInfo>(`${url(item.id)}/decision-state`, { ...s, cache: "no-store" });
  let accepted: AcceptedVersion | undefined;
  let latestInfo: DecisionInfo | undefined;
  let scanned = 0;
  for (const item of sorted.slice(0, scanLimit)) {
    const value = await info(item);
    if (item === sorted[0]) latestInfo = value;
    scanned += 1;
    const decision = lastOf(value?.decisions);
    if (decision?.outcome === "acepta") {
      const reason =
        typeof value.historical_acceptance_reason === "string"
          ? value.historical_acceptance_reason
          : null;
      accepted = {
        version: item.version,
        date: day(decision.created_at),
        reference: decision.reference ?? "",
        match: key === "base" ? (reason ? "revisar" : "ok") : reason ? "revisar" : "sin_dato",
        ...(reason ? { why: reason } : {}),
      };
      break;
    }
  }
  const latest = sorted[0];
  const acceptedIsLatest = accepted?.version === latest.version;
  let text = "";
  if (!acceptedIsLatest) {
    const decision = lastOf(latestInfo?.decisions);
    if (decision) {
      text = decisionLabels[decision.outcome] ?? "Con decisión registrada";
      const review = await apiFetch<{ reviews?: { outcome?: string }[] }>(
        `${url(latest.id)}/review-state`,
        { ...s, cache: "no-store" }
      ).catch(() => null);
      const last = Array.isArray(review?.reviews) ? review.reviews.at(-1) : undefined;
      if (last)
        text += `. Última revisión: ${reviewLabels[String(last.outcome)] ?? "con resultado"}`;
    } else {
      const review = await apiFetch<{ reviews?: { outcome?: string }[] }>(
        `${url(latest.id)}/review-state`,
        { ...s, cache: "no-store" }
      );
      const reviews = Array.isArray(review?.reviews) ? review.reviews : [];
      const last = reviews[reviews.length - 1];
      text = last
        ? `Revisada (${reviewLabels[String(last.outcome)] ?? "con resultado"}), sin decisión`
        : "Sin revisión";
    }
  }
  return {
    key,
    state: "ok",
    total: sorted.length,
    latest: { version: latest.version, date: day(latest.created_at), text },
    accepted,
    acceptedIsLatest,
    capped: !accepted && sorted.length > scanned,
  };
}
type ChildEvent = {
  decision?: string;
  created_at?: string;
  evidence_reference?: string;
  material_status?: string;
};
const lastEvent = (value: unknown): ChildEvent | undefined => {
  if (!Array.isArray(value)) return undefined;
  return (value as ChildEvent[]).reduce<ChildEvent | undefined>(
    (a, b) => (!a || String(b.created_at ?? "") > String(a.created_at ?? "") ? b : a),
    undefined
  );
};
// Decisiones de la organización sobre una versión de infancia. Si no se pueden consultar se
// devuelve undefined: no se afirma ni se niega una aceptación.
async function childEvents(s: StatusScope, id: string): Promise<ChildEvent[] | undefined> {
  try {
    const value = await apiFetch<unknown>(
      `${base(s)}/organization-acceptance/v1/resolutions/${encodeURIComponent(id)}/events`,
      { ...s, cache: "no-store" }
    );
    return Array.isArray(value) ? (value as ChildEvent[]) : undefined;
  } catch {
    return undefined;
  }
}
const childMaterial: Record<string, { match: AcceptedVersion["match"]; why?: string }> = {
  coincide: { match: "ok" },
  obsoleto: { match: "revisar", why: "el material cambió desde la aceptación" },
  no_disponible: { match: "sin_dato" },
};
async function childDocument(s: StatusScope): Promise<CurrentVersionState> {
  const list = await childEipdApi.list(s);
  const sorted = [...list].sort((a, b) => b.version - a.version);
  const item = sorted[0];
  if (!item) return { key: "infancia", state: "none", total: 0 };
  let accepted: AcceptedVersion | undefined;
  let latestEvent: ChildEvent | undefined;
  let scanned = 0;
  for (const candidate of sorted.slice(0, scanLimit)) {
    const event = lastEvent(await childEvents(s, candidate.id));
    if (candidate === item) latestEvent = event;
    scanned += 1;
    if (event?.decision === "acepta") {
      const material = childMaterial[String(event.material_status)] ?? {
        match: "sin_dato" as const,
      };
      accepted = {
        version: candidate.version,
        date: day(event.created_at),
        reference: event.evidence_reference ?? "",
        ...material,
      };
      break;
    }
  }
  const acceptedIsLatest = accepted?.version === item.version;
  let text = "";
  if (!acceptedIsLatest) {
    if (latestEvent?.decision) {
      text = decisionLabels[latestEvent.decision] ?? "Con decisión registrada";
      const reviews = await childReviewV2Api.events(s, item).catch(() => []);
      const last = reviews[reviews.length - 1];
      if (last)
        text += `. Última revisión: ${reviewLabels[String(last.decision)] ?? "con resultado"}`;
    } else {
      const reviews = await childReviewV2Api.events(s, item);
      const last = reviews[reviews.length - 1];
      const raw = String(last?.decision ?? "");
      text = last ? `Última revisión: ${reviewLabels[raw] ?? "con resultado"}` : "Sin revisión";
    }
  }
  return {
    key: "infancia",
    state: "ok",
    total: list.length,
    latest: {
      version: item.version,
      date: day((item as { created_at?: string }).created_at),
      text,
    },
    accepted,
    acceptedIsLatest,
    capped: !accepted && sorted.length > scanned,
  };
}
export async function loadCurrentVersion(
  s: StatusScope,
  key: DocumentKey
): Promise<CurrentVersionState> {
  try {
    if (key === "infancia") return await childDocument(s);
    if (key === "eipd") return await documentVersions(s, "eipd", await eipdVersionsApi.history(s));
    const list = await apiFetch<Item[]>(`${base(s)}/base-fundamento-versions/v1`, {
      ...s,
      cache: "no-store",
    });
    if (!Array.isArray(list)) throw new Error("incompatible");
    return await documentVersions(s, "base", list);
  } catch {
    return { key, state: "error", total: 0 };
  }
}
export const currentVersionName = (key: DocumentKey) => documentNames[key];
