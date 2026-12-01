import { apiFetch } from "@/lib/api/client";
import { childEipdApi } from "@/lib/api/child-eipd";
import { childReviewV2Api } from "@/lib/api/child-review-v2";
import { eipdVersionsApi } from "@/lib/api/eipd-versions";

// Estado de las versiones registradas de cada documento, para el Resumen. Solo lee: la
// última versión y cuántas revisiones tiene. No decide ni habilita nada; que una versión
// esté «esperando revisión» no significa que otra persona ya la haya visto.
export type DocumentKey = "eipd" | "base" | "infancia";
// Quién puede cumplir una función sobre la última versión: cuántas personas tienen hoy una
// facultad vigente y si el backend permite actuar a quien consulta. `undefined` = no se pudo
// conocer; nunca se infiere.
export type Duty = { holders: number; mine: boolean };
export type DocumentStatus = {
  key: DocumentKey;
  name: string;
  state: "none" | "waiting" | "reviewed" | "error";
  version?: number;
  reviews?: number;
  outcome?: string;
  review?: Duty;
  decision?: Duty & { decided: boolean };
};
export type StatusScope = {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  token: string;
};
export const documentNames: Record<DocumentKey, string> = {
  eipd: "EIPD",
  base: "Base y fundamento",
  infancia: "Infancia y adolescencia",
};
const outcomes: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  no_continuar: "No continuar",
};
const base = (s: StatusScope) =>
  `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}`;
type Extra = Pick<DocumentStatus, "review" | "decision">;
function build(
  key: DocumentKey,
  version: number | undefined,
  reviews: { outcome?: unknown; decision?: unknown }[],
  extra: Extra = {}
): DocumentStatus {
  const name = documentNames[key];
  if (version === undefined) return { key, name, state: "none" };
  if (!reviews.length) return { key, name, state: "waiting", version, reviews: 0, ...extra };
  const last = reviews[reviews.length - 1];
  const raw = String(last.outcome ?? last.decision ?? "");
  return {
    key,
    name,
    state: "reviewed",
    version,
    reviews: reviews.length,
    outcome: outcomes[raw],
    ...extra,
  };
}
type Faculty = { subject_id?: unknown; action?: unknown; sequence?: unknown; expires_at?: unknown };
// Facultades vigentes hoy: la última actuación de cada persona debe ser un otorgamiento sin
// vencer. Es solo informativo; el backend valida cada acción.
export function countHolders(list: unknown, now = Date.now()): number | undefined {
  if (!Array.isArray(list)) return undefined;
  const last = new Map<string, Faculty>();
  for (const item of list as Faculty[]) {
    const id = String(item?.subject_id ?? "");
    const prev = last.get(id);
    if (id && (!prev || Number(item.sequence) > Number(prev.sequence))) last.set(id, item);
  }
  return [...last.values()].filter(
    (f) =>
      f.action === "grant" &&
      (f.expires_at == null || new Date(String(f.expires_at)).getTime() > now)
  ).length;
}
function duty(authorities: unknown, mine: unknown): Duty | undefined {
  const holders = countHolders(authorities);
  return holders === undefined || typeof mine !== "boolean" ? undefined : { holders, mine };
}
type VersionState = { reviews?: unknown; authorities?: unknown; can_review?: unknown };
type DecisionInfo = { decisions?: unknown; authorities?: unknown; can_decide?: unknown };
// La decisión es información adicional: si no se puede consultar, el estado de revisión sigue
// mostrándose y la función de decidir queda sin dato.
async function decisionOf(url: string, s: StatusScope): Promise<Extra["decision"]> {
  try {
    const value = await apiFetch<DecisionInfo>(url, { ...s, cache: "no-store" });
    const d = duty(value?.authorities, value?.can_decide);
    return d && Array.isArray(value.decisions)
      ? { ...d, decided: value.decisions.length > 0 }
      : undefined;
  } catch {
    return undefined;
  }
}
const latest = <T extends { version: number }>(items: T[]) =>
  items.reduce<T | undefined>((a, b) => (!a || b.version > a.version ? b : a), undefined);
async function eipd(s: StatusScope) {
  const item = latest(await eipdVersionsApi.history(s));
  if (!item) return build("eipd", undefined, []);
  const url = `${base(s)}/eipd-versions/v1/${encodeURIComponent(item.id)}`;
  const state = await apiFetch<VersionState>(`${url}/review-state`, { ...s, cache: "no-store" });
  if (!Array.isArray(state?.reviews)) throw new Error("incompatible");
  return build("eipd", item.version, state.reviews, {
    review: duty(state.authorities, state.can_review),
    decision: await decisionOf(`${url}/decision-state`, s),
  });
}
async function baseDoc(s: StatusScope) {
  const list = await apiFetch<{ id: string; version: number }[]>(
    `${base(s)}/base-fundamento-versions/v1`,
    { ...s, cache: "no-store" }
  );
  if (!Array.isArray(list)) throw new Error("incompatible");
  const item = latest(list);
  if (!item) return build("base", undefined, []);
  const url = `${base(s)}/base-fundamento-versions/v1/${encodeURIComponent(item.id)}`;
  const state = await apiFetch<VersionState>(`${url}/review-state`, { ...s, cache: "no-store" });
  if (!Array.isArray(state?.reviews)) throw new Error("incompatible");
  return build("base", item.version, state.reviews, {
    review: duty(state.authorities, state.can_review),
    decision: await decisionOf(`${url}/decision-state`, s),
  });
}
async function child(s: StatusScope) {
  const item = latest(await childEipdApi.list(s));
  if (!item) return build("infancia", undefined, []);
  const reviews = await childReviewV2Api.events(s, item);
  // Quién puede revisar la última versión: es información adicional; si no se puede consultar
  // el estado de revisión sigue mostrándose.
  let review: Duty | undefined;
  try {
    const [faculties, state] = await Promise.all([
      childReviewV2Api.authorities(s),
      childReviewV2Api.state(s, item),
    ]);
    review = duty(
      faculties.authorities.map((a) => ({
        subject_id: a.actor_id,
        action: a.action === "otorgar" ? "grant" : "revoke",
        sequence: a.revision,
        expires_at: null,
      })),
      state.can_review
    );
  } catch {
    review = undefined;
  }
  return build("infancia", item.version, reviews, { review });
}
export async function loadDocumentStatus(s: StatusScope): Promise<DocumentStatus[]> {
  const jobs: [DocumentKey, (s: StatusScope) => Promise<DocumentStatus>][] = [
    ["eipd", eipd],
    ["base", baseDoc],
    ["infancia", child],
  ];
  return Promise.all(
    jobs.map(async ([key, job]) => {
      try {
        return await job(s);
      } catch {
        return { key, name: documentNames[key], state: "error" } as DocumentStatus;
      }
    })
  );
}
