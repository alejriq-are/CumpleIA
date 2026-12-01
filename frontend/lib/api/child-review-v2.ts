import { apiFetch, ApiError } from "./client";
import type { ChildScope } from "./child-adolescent";
import { childEipdApi, type ChildResolution } from "./child-eipd";

// Revisión de Infancia bajo la política V2: facultad de revisión expresa y conclusiones
// (favorable, requiere cambios, no continuar) sobre una versión documental exacta. Nada de
// esto confirma ni activa la EIPD.
export type ReviewOutcome = "favorable" | "requiere_cambios" | "no_continuar";
export type ReviewAuthority = {
  id: string;
  actor_id: string;
  revision: number;
  action: "otorgar" | "revocar";
  created_at: string;
};
export type ReviewAuthorityState = {
  actor_id: string;
  may_designate: boolean;
  authorities: ReviewAuthority[];
};
export type ReviewV2 = {
  id: string;
  resolution_id: string;
  authority_id: string;
  actor_id: string;
  created_by: string;
  created_at: string;
  outcome: ReviewOutcome;
  rationale: string;
  review_reference: string;
  policy_reference: string;
};
export type ReviewState = {
  resolution_id: string;
  reviews: ReviewV2[];
  authority_id: string | null;
  blocked_reason: string | null;
  can_review: boolean;
  can_favorable: boolean;
};
// Revisión lista para mostrar, venga de la política anterior (V1) o de la V2.
export type ChildReviewEvent = {
  id: string;
  decision: ReviewOutcome;
  rationale: string;
  review_reference: string;
  created_at: string;
  created_by: string;
  policy_reference: string;
};

// crypto.randomUUID solo existe en contextos seguros; en HTTP simple se arma con getRandomValues.
function newRequestId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const outcomes = ["favorable", "requiere_cambios", "no_continuar"];
function valid(condition: unknown): asserts condition {
  if (!condition)
    throw new ApiError(502, "Respuesta de revisión incompatible; EIPD permanece bloqueada");
}
function id(value: string) {
  if (typeof value !== "string" || !uuid.test(value))
    throw new ApiError(400, "Identificador no válido");
  return value;
}
function base(scope: ChildScope) {
  id(scope.organizationId);
  return `/licitud/treatments/${id(scope.treatmentId)}/assessments/${id(scope.assessmentId)}/eipd-child/v4`;
}
const opts = (scope: ChildScope) => ({
  token: scope.token,
  organizationId: scope.organizationId,
  cache: "no-store" as const,
});
function validReview(v: ReviewV2, resolution: { id: string }) {
  valid(
    v &&
      uuid.test(v.id) &&
      v.resolution_id?.toLowerCase() === resolution.id.toLowerCase() &&
      uuid.test(v.authority_id) &&
      uuid.test(v.created_by) &&
      outcomes.includes(v.outcome) &&
      typeof v.rationale === "string" &&
      typeof v.review_reference === "string" &&
      typeof v.created_at === "string"
  );
  return v;
}
function validAuthorities(state: ReviewAuthorityState) {
  valid(
    state &&
      uuid.test(state.actor_id) &&
      typeof state.may_designate === "boolean" &&
      Array.isArray(state.authorities) &&
      state.authorities.every(
        (a) =>
          uuid.test(a.id) &&
          uuid.test(a.actor_id) &&
          Number.isInteger(a.revision) &&
          (a.action === "otorgar" || a.action === "revocar")
      )
  );
  return state;
}
const fromV1 = (v: {
  id: string;
  decision: ReviewOutcome;
  rationale: string;
  review_reference: string;
  created_at: string;
  created_by: string;
  policy_snapshot?: { policy_reference?: string };
}): ChildReviewEvent => ({
  id: v.id,
  decision: v.decision,
  rationale: v.rationale,
  review_reference: v.review_reference,
  created_at: v.created_at,
  created_by: v.created_by,
  policy_reference: v.policy_snapshot?.policy_reference ?? "m3-t1-infancia-pruebas-negativas-v1",
});
const fromV2 = (v: ReviewV2): ChildReviewEvent => ({
  id: v.id,
  decision: v.outcome,
  rationale: v.rationale,
  review_reference: v.review_reference,
  created_at: v.created_at,
  created_by: v.created_by,
  policy_reference: v.policy_reference,
});

export const childReviewV2Api = {
  authorities: async (scope: ChildScope) =>
    validAuthorities(
      await apiFetch<ReviewAuthorityState>(base(scope) + "/review-authorities", opts(scope))
    ),
  designate: async (
    scope: ChildScope,
    p: {
      actor_id: string;
      expected_revision: number;
      action: "otorgar" | "revocar";
      faculty_reference: string;
      evidence_reference: string;
    }
  ) =>
    apiFetch<ReviewAuthority>(base(scope) + "/review-authorities", {
      ...opts(scope),
      method: "POST",
      body: { data_kind: "ficticios", ...p },
    }),
  state: async (scope: ChildScope, resolution: ChildResolution) => {
    const value = await apiFetch<ReviewState>(
      base(scope) + `/resolutions/${id(resolution.id)}/review-state`,
      opts(scope)
    );
    valid(
      value &&
        typeof value.can_review === "boolean" &&
        typeof value.can_favorable === "boolean" &&
        Array.isArray(value.reviews)
    );
    value.reviews.forEach((r) => validReview(r, resolution));
    return value;
  },
  // Revisiones de una versión: las de la política anterior y las de la V2, en orden de fecha.
  events: async (scope: ChildScope, resolution: ChildResolution) => {
    const [v1, state] = await Promise.all([
      childEipdApi.reviews(scope, resolution),
      childReviewV2Api.state(scope, resolution).catch(() => null),
    ]);
    return [...v1.map(fromV1), ...(state?.reviews ?? []).map(fromV2)].sort((a, b) =>
      a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0
    );
  },
  record: async (
    scope: ChildScope,
    resolution: ChildResolution,
    outcome: ReviewOutcome,
    rationale: string,
    reference: string,
    requestId: string = newRequestId()
  ) => {
    if (!outcomes.includes(outcome) || !rationale.trim() || !reference.trim())
      throw new ApiError(400, "Resultado, fundamento y referencia requeridos");
    const state = await childReviewV2Api.state(scope, resolution);
    if (!state.authority_id || !state.can_review)
      throw new ApiError(403, state.blocked_reason ?? "No tienes la facultad de revisión");
    const saved = validReview(
      await apiFetch<ReviewV2>(base(scope) + `/resolutions/${id(resolution.id)}/reviews-v2`, {
        ...opts(scope),
        method: "POST",
        body: {
          data_kind: "ficticios",
          request_id: requestId,
          authority_id: state.authority_id,
          outcome,
          rationale,
          review_reference: reference,
        },
      }),
      resolution
    );
    valid(saved.outcome === outcome);
    return fromV2(saved);
  },
};
export { fromV1 as childReviewFromV1 };
