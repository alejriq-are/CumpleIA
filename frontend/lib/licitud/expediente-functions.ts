import { apiFetch, ApiError } from "@/lib/api/client";

// Facultades (revisar y decidir) de un expediente, por documento. EIPD, Base y fundamento e
// Infancia tienen ambas y se otorgan con una sola actuación; la decisión de Infancia pide además
// la calidad con que se decide (Responsable o Encargado), que no es un rol de acceso.
export type FunctionDoc = "eipd" | "base";
export type FunctionKind = "review" | "decision";
export const functionDocs: { key: FunctionDoc; name: string; segment: string }[] = [
  { key: "eipd", name: "EIPD", segment: "eipd-versions" },
  { key: "base", name: "Base y fundamento", segment: "base-fundamento-versions" },
];
export const functionKinds: { key: FunctionKind; name: string; segment: string }[] = [
  { key: "review", name: "Revisión", segment: "review-authorities" },
  { key: "decision", name: "Decisión", segment: "decision-authorities" },
];
export type Faculty = {
  subject_id: string;
  action: "grant" | "revoke";
  sequence: number;
  expires_at: string | null;
  // Datos del registro, si el servidor los informa (sirven al Registro de facultades).
  created_at?: string;
  created_by?: string;
  reason?: string;
  reference?: string;
};
export type Cell = "vigente" | "vence" | "revocada" | "vencida" | "sin";
export type Holding = { state: Cell; expires?: string };
export type FunctionHistory = Record<`${FunctionDoc}:${FunctionKind}`, Faculty[]> & {
  // Infancia (circuito propio). null: no se pudo consultar.
  "infancia:decision": Faculty[] | null;
  "infancia:review": Faculty[] | null;
  // RAT: se otorgan por actividad de tratamiento, no por evaluación. null: no se pudo consultar.
  "rat:decision": Faculty[] | null;
  "rat:review": Faculty[] | null;
};
export type Scope = {
  token: string;
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
};

const base = (s: Scope, segment: string) =>
  `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}/${segment}/v1`;
export const functionPath = (s: Scope, doc: FunctionDoc, kind: FunctionKind) =>
  base(s, functionDocs.find((d) => d.key === doc)!.segment) +
  "/" +
  functionKinds.find((k) => k.key === kind)!.segment;

function valid(list: unknown): list is Faculty[] {
  return (
    Array.isArray(list) &&
    list.every(
      (f) =>
        f &&
        typeof f.subject_id === "string" &&
        (f.action === "grant" || f.action === "revoke") &&
        Number.isInteger(f.sequence)
    )
  );
}
type ChildAuthority = {
  actor_id?: unknown;
  action?: unknown;
  revision?: unknown;
  created_at?: unknown;
  created_by?: unknown;
  faculty_reference?: unknown;
  evidence_reference?: unknown;
};
const text = (v: unknown) => (typeof v === "string" && v ? v : undefined);
// Infancia tiene su propia facultad de decisión (otorgar/revocar, por revisión). Se lee con la
// misma forma que las demás para mostrarla en la matriz; si no se puede consultar, no se
// inventa nada.
const childPath = (s: Scope, tail: string) =>
  `/licitud/treatments/${encodeURIComponent(s.treatmentId)}/assessments/${encodeURIComponent(s.assessmentId)}/${tail}`;
async function loadChildDecision(s: Scope) {
  return loadChildAuthorities(s, "organization-acceptance/v1/authority");
}
async function loadChildReview(s: Scope) {
  return loadChildAuthorities(s, "eipd-child/v4/review-authorities");
}
async function loadChildAuthorities(s: Scope, tail: string): Promise<Faculty[] | null> {
  try {
    const state = await apiFetch<{ authorities?: ChildAuthority[] }>(childPath(s, tail), {
      token: s.token,
      organizationId: s.organizationId,
      cache: "no-store",
    });
    if (!Array.isArray(state?.authorities)) return null;
    const list: Faculty[] = [];
    for (const a of state.authorities) {
      if (
        typeof a?.actor_id !== "string" ||
        !["otorgar", "revocar"].includes(String(a.action)) ||
        !Number.isInteger(a.revision)
      )
        return null;
      list.push({
        subject_id: a.actor_id,
        action: a.action === "otorgar" ? "grant" : "revoke",
        sequence: Number(a.revision),
        expires_at: null,
        created_at: text(a.created_at),
        created_by: text(a.created_by),
        reason: text(a.faculty_reference),
        reference: text(a.evidence_reference),
      });
    }
    return list;
  } catch {
    return null;
  }
}
// Las funciones del RAT se leen de la actividad (`/rat/treatments/{id}/...-authorities`), con la
// misma forma que las demás. Si no se pueden consultar, no se inventa nada.
const ratPath = (s: Scope, kind: FunctionKind) =>
  `/rat/treatments/${encodeURIComponent(s.treatmentId)}/${kind}-authorities`;
async function loadRat(s: Scope, kind: FunctionKind): Promise<Faculty[] | null> {
  try {
    const list = await apiFetch<unknown>(ratPath(s, kind), {
      token: s.token,
      organizationId: s.organizationId,
      cache: "no-store",
    });
    return valid(list) ? list : null;
  } catch {
    return null;
  }
}
export async function loadFunctions(s: Scope): Promise<FunctionHistory> {
  const out = {
    "infancia:decision": await loadChildDecision(s),
    "infancia:review": await loadChildReview(s),
    "rat:review": await loadRat(s, "review"),
    "rat:decision": await loadRat(s, "decision"),
  } as FunctionHistory;
  await Promise.all(
    functionDocs.flatMap((d) =>
      functionKinds.map(async (k) => {
        const list = await apiFetch<unknown>(functionPath(s, d.key, k.key) + "/history", {
          token: s.token,
          organizationId: s.organizationId,
          cache: "no-store",
        });
        if (!valid(list))
          throw new Error("La respuesta de facultades del expediente no es válida.");
        out[`${d.key}:${k.key}`] = list;
      })
    )
  );
  return out;
}
export const lastOf = (list: Faculty[], subject: string) =>
  list
    .filter((f) => f.subject_id === subject)
    .reduce<Faculty | undefined>((a, b) => (!a || b.sequence > a.sequence ? b : a), undefined);

// Estado actual de una persona en una facultad: la última actuación decide. Es informativo;
// el servidor valida cada acción.
export function holding(list: Faculty[], subject: string, now = Date.now()): Holding {
  const last = lastOf(list, subject);
  if (!last) return { state: "sin" };
  if (last.action === "revoke") return { state: "revocada" };
  if (last.expires_at == null) return { state: "vigente" };
  const at = new Date(last.expires_at).getTime();
  if (Number.isNaN(at) || at <= now) return { state: "vencida" };
  return { state: "vence", expires: new Date(at).toISOString().slice(0, 10) };
}
export function subjectsOf(history: FunctionHistory): string[] {
  const ids = new Set<string>();
  for (const list of Object.values(history)) for (const f of list ?? []) ids.add(f.subject_id);
  return [...ids].sort();
}
export type GrantDoc = "eipd" | "base" | "infancia" | "rat";
export const grantDocs: { key: GrantDoc; name: string }[] = [
  { key: "eipd", name: "EIPD" },
  { key: "base", name: "Base y fundamento" },
  { key: "infancia", name: "Infancia y adolescencia" },
  { key: "rat", name: "RAT" },
];
export type Grant = {
  // Documentos en los que se registra la actuación (por omisión, los tres).
  docs?: GrantDoc[];
  subject: string;
  action: "grant" | "revoke";
  review: boolean;
  decision: boolean;
  reason: string;
  reference: string;
  expires: string; // datetime-local o vacío
  compatibility: string;
  // Solo para la decisión de Infancia: calidad con que se decide y, si es Encargado, el
  // responsable por cuya cuenta actúa.
  quality: "responsable" | "encargado";
  party: string;
};
export type Outcome = { label: string; ok: boolean; message: string };
function childProblem(e: unknown) {
  if (e instanceof ApiError && e.status === 409) {
    const code = (e.detail as { code?: string } | undefined)?.code;
    if (
      code === "infancia_escritura_ficticia_no_habilitada" ||
      code === "infancia_escritura_solo_desarrollo"
    )
      return "el registro de Infancia está deshabilitado en este entorno";
    if (code === "aceptacion_solo_pruebas_ficticias")
      return "las escrituras de prueba de Infancia no están habilitadas en este entorno";
    if (code === "facultad_revision_obsoleta")
      return "la facultad cambió; actualiza e intenta de nuevo";
  }
  if (e instanceof ApiError && e.status === 403 && e.message) return e.message;
  return e instanceof Error ? e.message : "No se pudo registrar.";
}
// Aplica la misma actuación a EIPD, a Base y fundamento y a Infancia. Cada llamada
// es independiente: si una falla se informa, y las demás se intentan igual.
export async function applyGrant(s: Scope, history: FunctionHistory, g: Grant) {
  const outcomes: Outcome[] = [];
  const kinds = functionKinds.filter((k) => (k.key === "review" ? g.review : g.decision));
  const docs = g.docs ?? grantDocs.map((d) => d.key);
  for (const d of functionDocs.filter((d) => docs.includes(d.key))) {
    for (const k of kinds) {
      const label = `${d.name} · ${k.name}`;
      try {
        const previous = lastOf(history[`${d.key}:${k.key}`], g.subject);
        await apiFetch(functionPath(s, d.key, k.key), {
          token: s.token,
          organizationId: s.organizationId,
          method: "POST",
          body: {
            subject_id: g.subject,
            action: g.action,
            expected_sequence: previous?.sequence ?? 0,
            reason: g.reason,
            reference: g.reference,
            expires_at:
              g.action === "grant" && g.expires ? new Date(g.expires).toISOString() : null,
            ...(k.key === "decision"
              ? { compatibility_reason: g.action === "grant" ? g.compatibility || null : null }
              : {}),
          },
        });
        outcomes.push({ label, ok: true, message: "Registrada." });
      } catch (e) {
        outcomes.push({
          label,
          ok: false,
          message: e instanceof Error ? e.message : "No se pudo registrar.",
        });
      }
    }
  }
  if (docs.includes("rat")) {
    for (const k of kinds) {
      const label = `RAT · ${k.name}`;
      const known = history[`rat:${k.key}`];
      if (known === null) {
        outcomes.push({ label, ok: false, message: "no se pudo consultar la función del RAT" });
        continue;
      }
      try {
        const previous = lastOf(known, g.subject);
        await apiFetch(ratPath(s, k.key), {
          token: s.token,
          organizationId: s.organizationId,
          method: "POST",
          body: {
            subject_id: g.subject,
            action: g.action,
            expected_sequence: previous?.sequence ?? 0,
            reason: g.reason,
            reference: g.reference,
            expires_at:
              g.action === "grant" && g.expires ? new Date(g.expires).toISOString() : null,
            ...(k.key === "decision"
              ? { compatibility_reason: g.action === "grant" ? g.compatibility || null : null }
              : {}),
          },
        });
        outcomes.push({ label, ok: true, message: "Registrada." });
      } catch (e) {
        outcomes.push({
          label,
          ok: false,
          message: e instanceof Error ? e.message : "No se pudo registrar.",
        });
      }
    }
  }
  if (g.review && docs.includes("infancia")) {
    const label = "Infancia y adolescencia · Revisión";
    const known = history["infancia:review"];
    if (known === null) {
      outcomes.push({ label, ok: false, message: "no se pudo consultar la facultad de Infancia" });
    } else {
      try {
        const previous = lastOf(known, g.subject);
        await apiFetch(childPath(s, "eipd-child/v4/review-authorities"), {
          token: s.token,
          organizationId: s.organizationId,
          method: "POST",
          body: {
            data_kind: "ficticios",
            actor_id: g.subject,
            expected_revision: previous?.sequence ?? 0,
            action: g.action === "grant" ? "otorgar" : "revocar",
            faculty_reference: g.reason,
            evidence_reference: g.reference,
          },
        });
        outcomes.push({ label, ok: true, message: "Registrada." });
      } catch (e) {
        outcomes.push({ label, ok: false, message: childProblem(e) });
      }
    }
  }
  if (g.decision && docs.includes("infancia")) {
    const label = "Infancia y adolescencia · Decisión";
    const known = history["infancia:decision"];
    if (known === null) {
      outcomes.push({ label, ok: false, message: "no se pudo consultar la facultad de Infancia" });
    } else if (g.quality === "encargado" && !g.party.trim()) {
      outcomes.push({
        label,
        ok: false,
        message: "indica el responsable por cuya cuenta actúa el encargado",
      });
    } else {
      try {
        const previous = lastOf(known, g.subject);
        await apiFetch(childPath(s, "organization-acceptance/v1/authority"), {
          token: s.token,
          organizationId: s.organizationId,
          method: "POST",
          body: {
            data_kind: "ficticios",
            actor_id: g.subject,
            expected_revision: previous?.sequence ?? 0,
            action: g.action === "grant" ? "otorgar" : "revocar",
            organization_role: g.quality,
            responsible_party_reference: g.quality === "encargado" ? g.party.trim() : null,
            faculty_reference: g.reason,
            evidence_reference: g.reference,
          },
        });
        outcomes.push({ label, ok: true, message: "Registrada." });
      } catch (e) {
        outcomes.push({ label, ok: false, message: childProblem(e) });
      }
    }
  }
  return outcomes;
}

// Roles con los que se puede usar una facultad de revisar o decidir (los mismos que exige el
// servidor). Quien es Lector, o ya no pertenece a la organización, la conserva pero inactiva.
const usableRoles = ["owner", "admin", "editor"];
export type Standing = { active: boolean; reason: string; removedEmail?: string };
type PersonLike = { profile_id: string; role: string };
type EventLike = {
  action: string;
  target_profile_id: string;
  target_email: string;
  created_at: string;
};
// null si no se sabe (la lista de personas no se pudo consultar): no se afirma nada.
export function standingOf(
  members: PersonLike[] | null,
  events: EventLike[] | null,
  subject: string
): Standing | null {
  if (!members) return null;
  const person = members.find((m) => m.profile_id === subject);
  if (person) {
    if (usableRoles.includes(person.role)) return { active: true, reason: "" };
    return {
      active: false,
      reason: person.role === "viewer" ? "rol Lector" : "sin rol suficiente",
    };
  }
  const removal = (events ?? [])
    .filter((e) => e.action === "removed" && e.target_profile_id === subject)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return { active: false, reason: "ya no pertenece", removedEmail: removal?.target_email };
}

// Registro de facultades: una fila por hecho registrado (otorgada o revocada), del más reciente al
// más antiguo. Solo muestra lo que informa el servidor; no acredita cumplimiento.
export type RegistryRow = {
  key: string;
  at: string | null;
  subject: string;
  document: string;
  kind: string;
  action: "grant" | "revoke";
  reference: string;
  reason: string;
  expires: string | null;
  by: string | null;
};
export function registryRows(history: FunctionHistory): RegistryRow[] {
  const rows: RegistryRow[] = [];
  const add = (list: Faculty[] | null, document: string, kind: string, tag: string) => {
    for (const f of list ?? [])
      rows.push({
        key: `${tag}:${f.subject_id}:${f.sequence}`,
        at: f.created_at ?? null,
        subject: f.subject_id,
        document,
        kind,
        action: f.action,
        reference: f.reference ?? "",
        reason: f.reason ?? "",
        expires: f.expires_at,
        by: f.created_by ?? null,
      });
  };
  for (const d of functionDocs)
    for (const k of functionKinds)
      add(history[`${d.key}:${k.key}`], d.name, k.name, `${d.key}:${k.key}`);
  add(history["infancia:review"], "Infancia y adolescencia", "Revisión", "infancia:review");
  add(history["infancia:decision"], "Infancia y adolescencia", "Decisión", "infancia:decision");
  add(history["rat:review"], "RAT", "Revisión", "rat:review");
  add(history["rat:decision"], "RAT", "Decisión", "rat:decision");
  return rows.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "") || b.key.localeCompare(a.key));
}
