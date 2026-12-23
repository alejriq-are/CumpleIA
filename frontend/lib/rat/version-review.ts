import type { VersionScope } from "@/lib/api/eipd-versions";

// Revisión y decisión de las versiones registradas del RAT. El circuito es el mismo de Base y
// fundamento, pero las funciones se otorgan por actividad de tratamiento, sin evaluación.
export const ratReviewOutcomes = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  desfavorable: "Desfavorable",
} as const;
export const ratDecisionOutcomes = {
  acepta: "Acepta",
  requiere_cambios: "Requiere cambios",
  rechaza: "Rechaza",
} as const;
export type RatReviewOutcome = keyof typeof ratReviewOutcomes;
export type RatDecisionOutcome = keyof typeof ratDecisionOutcomes;

export type RatObservation = { description: string; responsible: string; due_on: string };
export type RatReview = {
  id: string;
  organization_id: string;
  treatment_id: string;
  version_id: string;
  request_id: string;
  sequence: number;
  previous_id: string | null;
  authority_id: string;
  outcome: RatReviewOutcome;
  reason: string;
  reference: string;
  observations: RatObservation[];
  created_by: string;
  created_at: string;
};
export type RatReviewRequest = {
  request_id: string;
  data_kind: "ficticios";
  authority_id: string;
  expected_previous_id: string | null;
  outcome: RatReviewOutcome;
  reason: string;
  reference: string;
  observations: RatObservation[];
};
export type RatReviewState = {
  organization_id: string;
  treatment_id: string;
  version_id: string;
  reviews: RatReview[];
  authority_id: string | null;
  blocked_reason: string | null;
  can_review: boolean;
  may_manage: boolean;
};

export type RatDecision = {
  id: string;
  organization_id: string;
  treatment_id: string;
  version_id: string;
  request_id: string;
  sequence: number;
  review_id: string | null;
  previous_id: string | null;
  authority_id: string;
  outcome: RatDecisionOutcome;
  reason: string;
  reference: string;
  created_by: string;
  created_at: string;
};
export type RatDecisionRequest = {
  request_id: string;
  data_kind: "ficticios";
  expected_authority_id: string;
  expected_review_id: string | null;
  expected_decision_id: string | null;
  outcome: RatDecisionOutcome;
  reason: string;
  reference: string;
};
export type RatDecisionState = {
  organization_id: string;
  treatment_id: string;
  version_id: string;
  decisions: RatDecision[];
  latest_review_id: string | null;
  authority_id: string | null;
  may_manage: boolean;
  can_decide: boolean;
  can_accept: boolean;
  blocked_reason: string | null;
  acceptance_blocked_reason: string | null;
};

export const ratTreatmentPath = (s: Pick<VersionScope, "treatmentId">) =>
  `/rat/treatments/${encodeURIComponent(s.treatmentId)}`;
export const ratVersionPath = (s: Pick<VersionScope, "treatmentId">, versionId: string) =>
  `${ratTreatmentPath(s)}/versions/${encodeURIComponent(versionId)}`;

type Linked = { organization_id: string; treatment_id: string; version_id: string };
export function belongsTo(value: Linked | null | undefined, s: VersionScope, versionId: string) {
  return (
    value?.version_id === versionId &&
    value.organization_id === s.organizationId &&
    value.treatment_id === s.treatmentId
  );
}
