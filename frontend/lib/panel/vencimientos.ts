// Novedades y vencimientos del Panel principal: arma, con datos que la aplicación ya guarda, la
// lista de compromisos con fecha (plan de la autoevaluación y funciones que vencen) y los clasifica
// por cercanía. Las fechas se comparan como días calendario locales, sin horas.
import type { Authority, CompleteResults } from "@/lib/api/autoevaluacion-completa";
import type { TreatmentSummaryOut } from "@/lib/api/client";
import type { NextReviewItem } from "@/lib/api/licitud-reviews";

export type DueKind = "plan" | "funcion" | "rat" | "base";
export type Bucket = "vencidos" | "hoy" | "semana" | "mes" | "despues";
export type DueItem = {
  id: string;
  kind: DueKind;
  /** Para «plan»: la pregunta cuya brecha se abre. */
  questionId?: string;
  /** Para «rat»: la actividad del RAT que se abre. */
  treatmentId?: string;
  /** Para «base»: la evaluación (versión más reciente de la finalidad) que se abre. */
  assessmentId?: string;
  /** Día calendario local, AAAA-MM-DD. */
  date: string;
  title: string;
  detail: string;
  /** La fecha es la recomendada por el catálogo y no una acordada por la organización. */
  recommended?: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const localDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNumber = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** Días desde `today` hasta `date`: negativo si ya pasó. */
export const daysUntil = (date: string, today: string) => dayNumber(date) - dayNumber(today);

export function bucketOf(date: string, today: string): Bucket {
  const n = daysUntil(date, today);
  if (n < 0) return "vencidos";
  if (n === 0) return "hoy";
  if (n <= 7) return "semana";
  if (n <= 30) return "mes";
  return "despues";
}

export function whenLabel(date: string, today: string): string {
  const n = daysUntil(date, today);
  if (n < -1) return `Venció hace ${-n} días`;
  if (n === -1) return "Venció ayer";
  if (n === 0) return "Vence hoy";
  if (n === 1) return "Vence mañana";
  return `Vence en ${n} días`;
}

const OPEN = new Set(["pendiente", "en_curso"]);

export function itemsFromResults(results: CompleteResults | null): DueItem[] {
  const items: DueItem[] = [];
  for (const gap of results?.gaps ?? []) {
    if (gap.plan && !OPEN.has(gap.plan.status)) continue;
    const agreed = gap.plan?.agreed_due ?? null;
    const date = agreed ?? gap.recommended_due;
    if (!date) continue;
    items.push({
      id: `plan:${gap.question_id}`,
      kind: "plan",
      questionId: gap.question_id,
      date: date.slice(0, 10),
      title: gap.text,
      detail: [gap.article, gap.plan?.owner ? `Responsable: ${gap.plan.owner}` : "Sin responsable"]
        .filter(Boolean)
        .join(" · "),
      recommended: !agreed,
    });
  }
  return items;
}

const STATUS_LABEL: Record<string, string> = { borrador: "Borrador", activo: "Activa" };

/** Actividades del RAT con «Próxima revisión»: las archivadas no se revisan. */
export function itemsFromTreatments(treatments: TreatmentSummaryOut[] | null): DueItem[] {
  const items: DueItem[] = [];
  for (const t of treatments ?? []) {
    if (t.status === "archivado" || !t.next_review_at) continue;
    const last = t.last_reviewed_at ? localDay(new Date(t.last_reviewed_at)) : null;
    items.push({
      id: `rat:${t.id}`,
      kind: "rat",
      treatmentId: t.id,
      date: localDay(new Date(t.next_review_at)),
      title: `Revisar la actividad «${t.name}» del RAT`,
      detail: [
        STATUS_LABEL[t.status] ?? t.status,
        last
          ? `Última revisión: ${last.split("-").reverse().join("-")}`
          : "Sin revisión registrada",
        t.business_area,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
  return items;
}

/** Bases de licitud con «Próxima revisión»: una por actividad y finalidad. */
export function itemsFromBaseReviews(reviews: NextReviewItem[] | null): DueItem[] {
  return (reviews ?? []).map((r) => ({
    id: `base:${r.series_id}`,
    kind: "base" as const,
    treatmentId: r.treatment_id,
    assessmentId: r.assessment_id,
    date: r.next_review_at.slice(0, 10),
    title: `Revisar la base de licitud de «${r.treatment_name}»`,
    detail: `Finalidad: ${r.purpose_text}`,
  }));
}

const FUNCTION_NAME = { revision: "revisión", decision: "decisión" } as const;

/** Funciones vigentes con fecha de término: la última acción de cada persona decide. */
export function itemsFromAuthorities(
  kind: keyof typeof FUNCTION_NAME,
  events: Authority[]
): DueItem[] {
  const last = new Map<string, Authority>();
  for (const e of events) {
    const current = last.get(e.subject_id);
    if (!current || e.sequence > current.sequence) last.set(e.subject_id, e);
  }
  const items: DueItem[] = [];
  for (const e of last.values()) {
    if (e.action !== "grant" || !e.expires_at) continue;
    items.push({
      id: `funcion:${kind}:${e.subject_id}`,
      kind: "funcion",
      date: localDay(new Date(e.expires_at)),
      title: `Función de ${FUNCTION_NAME[kind]} de la autoevaluación: ${e.subject_id_name ?? e.subject_id}`,
      detail: "Al vencer, la persona deja de poder ejercerla",
    });
  }
  return items;
}

export function sortByDate(items: DueItem[]): DueItem[] {
  return [...items].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

// Traspaso entre el Panel principal y «Brechas y plan»: la brecha que se quiere ver. La pantalla
// puede seguir montada (con su scroll) o montarse después, así que se avisa y también se guarda.
let planFocus: string | null = null;
const planFocusListeners = new Set<() => void>();
export function setPlanFocus(questionId: string | null) {
  planFocus = questionId;
  if (questionId) planFocusListeners.forEach((l) => l());
}
export function takePlanFocus(): string | null {
  const id = planFocus;
  planFocus = null;
  return id;
}
export function onPlanFocus(listener: () => void): () => void {
  planFocusListeners.add(listener);
  return () => void planFocusListeners.delete(listener);
}
