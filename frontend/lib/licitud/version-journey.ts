import { formatRegistered } from "./format-date";
import { apiFetch } from "@/lib/api/client";
import type { VersionScope } from "@/lib/api/eipd-versions";

// Estado de los pasos de una versión registrada (Registro → Revisión → Decisión →
// Confirmación y activación). Solo lee: nunca registra, habilita ni decide nada. Si una
// lectura falla el paso queda «sin consultar»; no se infiere.
export type RemoteJourneyKind = "eipd" | "base" | "rat";
export type JourneyKind = RemoteJourneyKind | "child";
export type StepState = "done" | "missing" | "waiting" | "unknown" | "locked";
export type JourneyStep = {
  key: "registro" | "revision" | "decision" | "confirmacion";
  label: string;
  state: StepState;
  text: string;
};
type Outcomes = Record<string, string>;
const reviewOutcomes: Record<JourneyKind, Outcomes> = {
  eipd: {
    favorable: "Favorable",
    requiere_cambios: "Requiere cambios",
    no_continuar: "No continuar",
  },
  base: {
    favorable: "Favorable",
    requiere_cambios: "Requiere cambios",
    desfavorable: "Desfavorable",
  },
  child: {
    favorable: "Favorable",
    requiere_cambios: "Requiere cambios",
    no_continuar: "No continuar",
  },
  rat: {
    favorable: "Favorable",
    requiere_cambios: "Requiere cambios",
    desfavorable: "Desfavorable",
  },
};
const decisionOutcomes: Outcomes = {
  acepta: "Acepta",
  requiere_cambios: "Requiere cambios",
  rechaza: "Rechaza",
};
export type JourneyData = {
  reviews: { outcome: string }[] | null;
  decisions: { outcome: string }[] | null;
};
// El RAT se revisa por actividad de tratamiento, sin evaluación; los otros documentos, por
// expediente.
const root = (kind: RemoteJourneyKind, s: VersionScope) =>
  kind === "rat"
    ? `/rat/treatments/${encodeURIComponent(s.treatmentId)}/versions`
    : `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}/${
        kind === "eipd" ? "eipd-versions" : "base-fundamento-versions"
      }/v1`;
async function list(
  path: string,
  s: VersionScope,
  key: "reviews" | "decisions"
): Promise<{ outcome: string }[] | null> {
  try {
    const value = await apiFetch<Record<string, unknown>>(path, { ...s, cache: "no-store" });
    const items = value?.[key];
    if (!Array.isArray(items)) return null;
    return items.map((i) => ({ outcome: String((i as { outcome?: unknown }).outcome ?? "") }));
  } catch {
    return null;
  }
}
export async function loadJourney(
  kind: RemoteJourneyKind,
  versionId: string,
  s: VersionScope
): Promise<JourneyData> {
  const base = `${root(kind, s)}/${encodeURIComponent(versionId)}`;
  const [reviews, decisions] = await Promise.all([
    list(`${base}/review-state`, s, "reviews"),
    list(`${base}/decision-state`, s, "decisions"),
  ]);
  return { reviews, decisions };
}
// El orden del servidor es cronológico: la última conclusión es la vigente.
export function journeySteps(
  kind: JourneyKind,
  registeredAt: string,
  data: JourneyData | null
): JourneyStep[] {
  const unknown = (key: JourneyStep["key"], label: string): JourneyStep => ({
    key,
    label,
    state: "unknown",
    text: data ? "No se pudo consultar" : "Consultando…",
  });
  const registro: JourneyStep = {
    key: "registro",
    label: "Registro",
    state: "done",
    text: formatRegistered(registeredAt),
  };
  let revision: JourneyStep = unknown("revision", "Revisión");
  if (data?.reviews) {
    const last = data.reviews.at(-1);
    revision = last
      ? {
          key: "revision",
          label: "Revisión",
          state: "done",
          text: `${reviewOutcomes[kind][last.outcome] ?? "Registrada"}${
            data.reviews.length > 1 ? ` · ${data.reviews.length} revisiones` : ""
          }`,
        }
      : { key: "revision", label: "Revisión", state: "missing", text: "Falta" };
  }
  let decision: JourneyStep = unknown("decision", "Decisión");
  if (data?.decisions) {
    const last = data.decisions.at(-1);
    decision = last
      ? {
          key: "decision",
          label: "Decisión",
          state: "done",
          text: decisionOutcomes[last.outcome] ?? "Registrada",
        }
      : revision.state === "done"
        ? { key: "decision", label: "Decisión", state: "missing", text: "Falta" }
        : { key: "decision", label: "Decisión", state: "waiting", text: "Después de la revisión" };
  }
  // El RAT no tiene paso de confirmación y activación: termina en la decisión.
  if (kind === "rat") return [registro, revision, decision];
  return [
    registro,
    revision,
    decision,
    {
      key: "confirmacion",
      label: "Confirmación y activación",
      state: "locked",
      text: "Próximamente",
    },
  ];
}

// Aviso interno: tras registrar una revisión o decisión, la franja «Recorrido de la
// versión» vuelve a consultar sin que la persona tenga que recargar la página.
export const journeyChangedEvent = "cumpleia:journey-changed";
export function notifyJourneyChanged(versionId: string) {
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent(journeyChangedEvent, { detail: { versionId } }));
}

// Aviso interno: tras registrar una versión, las listas de versiones ya cargadas en otra parte
// de la pantalla (p. ej. Versiones registradas) se vuelven a consultar sin pulsar «Actualizar».
export const versionsChangedEvent = "cumpleia:versions-changed";
export function notifyVersionsChanged(kind: RemoteJourneyKind, assessmentId: string) {
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent(versionsChangedEvent, { detail: { kind, assessmentId } }));
}
