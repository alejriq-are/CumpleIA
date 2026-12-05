import { apiFetch } from "@/lib/api/client";
import { childEipdApi } from "@/lib/api/child-eipd";
import type { DocumentKey } from "./document-status";

// Línea de tiempo de Historial: reúne, solo para leer, los registros de versiones y, en EIPD y
// Base y fundamento, las revisiones y decisiones de cada una. Si una consulta falla no se infiere
// nada: ese documento queda con un aviso y los demás se muestran.
export type TimelineKind = "registro" | "revision" | "decision";
export type TimelineEvent = {
  id: string;
  /** Fecha ISO tal como la entrega el servidor; `null` si no vino una fecha válida. */
  at: string | null;
  document: DocumentKey;
  kind: TimelineKind;
  title: string;
  detail?: string;
  by?: string;
};
export type TimelineResult = { events: TimelineEvent[]; failed: DocumentKey[] };
type Scope = { organizationId: string; treatmentId: string; assessmentId: string; token: string };
type Row = Record<string, unknown>;

const outcomes: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  no_continuar: "No continuar",
  desfavorable: "Desfavorable",
  acepta: "Acepta",
  rechaza: "Rechaza",
};
const validDate = (value: unknown) =>
  typeof value === "string" && !Number.isNaN(new Date(value).getTime()) ? value : null;
const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;
const root = (kind: "eipd" | "base", s: Scope) =>
  `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}/${
    kind === "eipd" ? "eipd-versions" : "base-fundamento-versions"
  }/v1`;

async function remoteDocument(kind: "eipd" | "base", s: Scope): Promise<TimelineEvent[]> {
  function get<T>(path: string) {
    return apiFetch<T>(path, { ...s, cache: "no-store" });
  }
  const versions = await get<Row[]>(root(kind, s));
  if (!Array.isArray(versions)) throw new Error("lista de versiones no válida");
  const events: TimelineEvent[] = [];
  await Promise.all(
    versions.map(async (v) => {
      const id = String(v.id);
      const n = Number(v.version);
      events.push({
        id: `${kind}:${id}:registro`,
        at: validDate(v.created_at),
        document: kind,
        kind: "registro",
        title: `Versión ${n} registrada`,
        detail: text(v.reason),
        by: text(v.created_by),
      });
      const base = `${root(kind, s)}/${encodeURIComponent(id)}`;
      const [reviews, decisions] = await Promise.all([
        get<Row>(`${base}/review-state`).catch(() => null),
        get<Row>(`${base}/decision-state`).catch(() => null),
      ]);
      // Si no se pudo consultar, el documento completo se marca como incompleto.
      if (!reviews || !decisions) throw new Error("revisiones o decisiones no disponibles");
      for (const [key, list, label] of [
        ["revision", reviews.reviews, "Revisión"],
        ["decision", decisions.decisions, "Decisión"],
      ] as const) {
        if (!Array.isArray(list)) throw new Error("estado no válido");
        for (const item of list as Row[]) {
          events.push({
            id: `${kind}:${id}:${key}:${String(item.id ?? item.sequence)}`,
            at: validDate(item.created_at),
            document: kind,
            kind: key,
            title: `${label} sobre la versión ${n}`,
            detail: outcomes[String(item.outcome ?? item.decision ?? "")] ?? "Registrada",
            by: text(item.created_by),
          });
        }
      }
    })
  );
  return events;
}

async function childDocument(s: Scope): Promise<TimelineEvent[]> {
  const list = await childEipdApi.list(s);
  return list.map((v) => ({
    id: `infancia:${v.id}:registro`,
    at: validDate(v.created_at),
    document: "infancia" as const,
    kind: "registro" as const,
    title: `Versión documental de infancia ${v.version} registrada`,
    by: text((v as unknown as Row).created_by),
  }));
}

export async function loadTimeline(s: Scope): Promise<TimelineResult> {
  const keys: DocumentKey[] = ["eipd", "base", "infancia"];
  const settled = await Promise.allSettled([
    remoteDocument("eipd", s),
    remoteDocument("base", s),
    childDocument(s),
  ]);
  const events: TimelineEvent[] = [];
  const failed: DocumentKey[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") events.push(...r.value);
    else failed.push(keys[i]);
  });
  // Más reciente primero; lo que no trae fecha válida va al final.
  events.sort((a, b) => {
    if (!a.at && !b.at) return a.id.localeCompare(b.id);
    if (!a.at) return 1;
    if (!b.at) return -1;
    return new Date(b.at).getTime() - new Date(a.at).getTime() || a.id.localeCompare(b.id);
  });
  return { events, failed };
}

const dayFormat = () =>
  new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "America/Santiago" });
const timeFormat = () =>
  new Intl.DateTimeFormat("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Santiago",
  });
export function dayLabel(at: string | null) {
  return at ? dayFormat().format(new Date(at)) : "Sin fecha";
}
export function timeLabel(at: string | null) {
  return at ? timeFormat().format(new Date(at)) : "";
}
export function groupByDay(events: TimelineEvent[]) {
  const groups: { day: string; events: TimelineEvent[] }[] = [];
  for (const event of events) {
    const day = dayLabel(event.at);
    const last = groups.at(-1);
    if (last?.day === day) last.events.push(event);
    else groups.push({ day, events: [event] });
  }
  return groups;
}
