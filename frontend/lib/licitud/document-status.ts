import { apiFetch } from "@/lib/api/client";
import { childEipdApi } from "@/lib/api/child-eipd";
import { eipdVersionsApi } from "@/lib/api/eipd-versions";

// Estado de las versiones registradas de cada documento, para el Resumen. Solo lee: la
// última versión y cuántas revisiones tiene. No decide ni habilita nada; que una versión
// esté «esperando revisión» no significa que otra persona ya la haya visto.
export type DocumentKey = "eipd" | "base" | "infancia";
export type DocumentStatus = {
  key: DocumentKey;
  name: string;
  state: "none" | "waiting" | "reviewed" | "error";
  version?: number;
  reviews?: number;
  outcome?: string;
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
function build(
  key: DocumentKey,
  version: number | undefined,
  reviews: { outcome?: unknown; decision?: unknown }[]
): DocumentStatus {
  const name = documentNames[key];
  if (version === undefined) return { key, name, state: "none" };
  if (!reviews.length) return { key, name, state: "waiting", version, reviews: 0 };
  const last = reviews[reviews.length - 1];
  const raw = String(last.outcome ?? last.decision ?? "");
  return { key, name, state: "reviewed", version, reviews: reviews.length, outcome: outcomes[raw] };
}
const latest = <T extends { version: number }>(items: T[]) =>
  items.reduce<T | undefined>((a, b) => (!a || b.version > a.version ? b : a), undefined);
async function eipd(s: StatusScope) {
  const item = latest(await eipdVersionsApi.history(s));
  if (!item) return build("eipd", undefined, []);
  const state = await apiFetch<{ reviews?: unknown }>(
    `${base(s)}/eipd-versions/v1/${encodeURIComponent(item.id)}/review-state`,
    { ...s, cache: "no-store" }
  );
  if (!Array.isArray(state?.reviews)) throw new Error("incompatible");
  return build("eipd", item.version, state.reviews);
}
async function baseDoc(s: StatusScope) {
  const list = await apiFetch<{ id: string; version: number }[]>(
    `${base(s)}/base-fundamento-versions/v1`,
    { ...s, cache: "no-store" }
  );
  if (!Array.isArray(list)) throw new Error("incompatible");
  const item = latest(list);
  if (!item) return build("base", undefined, []);
  const state = await apiFetch<{ reviews?: unknown }>(
    `${base(s)}/base-fundamento-versions/v1/${encodeURIComponent(item.id)}/review-state`,
    { ...s, cache: "no-store" }
  );
  if (!Array.isArray(state?.reviews)) throw new Error("incompatible");
  return build("base", item.version, state.reviews);
}
async function child(s: StatusScope) {
  const item = latest(await childEipdApi.list(s));
  if (!item) return build("infancia", undefined, []);
  return build("infancia", item.version, await childEipdApi.reviews(s, item));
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
