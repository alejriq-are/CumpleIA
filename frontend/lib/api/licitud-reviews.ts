import { apiFetch } from "./client";

// Espejo de `/licitud/next-reviews` y `/licitud/treatments/{id}/assessments/{id}/next-review`
// (próxima revisión de la base de licitud, por actividad y finalidad).
export type NextReviewItem = {
  series_id: string;
  treatment_id: string;
  treatment_name: string;
  treatment_status: string;
  purpose_text: string;
  /** Día calendario, AAAA-MM-DD. */
  next_review_at: string;
  assessment_id: string;
  assessment_version: number;
  assessment_status: string;
};

export type NextReview = {
  assessment_id: string;
  series_id: string;
  purpose_text: string;
  next_review_at: string | null;
  set_by_id: string | null;
  set_by_name: string | null;
  set_at: string | null;
};

const path = (treatmentId: string, assessmentId: string) =>
  `/licitud/treatments/${encodeURIComponent(treatmentId)}/assessments/${encodeURIComponent(assessmentId)}/next-review`;

export const licitudReviewsApi = {
  list: (token: string, organizationId: string): Promise<NextReviewItem[]> =>
    apiFetch<NextReviewItem[]>("/licitud/next-reviews", {
      token,
      organizationId,
      cache: "no-store",
    }),
  get: (
    token: string,
    organizationId: string,
    treatmentId: string,
    assessmentId: string
  ): Promise<NextReview> =>
    apiFetch<NextReview>(path(treatmentId, assessmentId), {
      token,
      organizationId,
      cache: "no-store",
    }),
  set: (
    token: string,
    organizationId: string,
    treatmentId: string,
    assessmentId: string,
    nextReviewAt: string | null
  ): Promise<NextReview> =>
    apiFetch<NextReview>(path(treatmentId, assessmentId), {
      token,
      organizationId,
      method: "PUT",
      body: { next_review_at: nextReviewAt },
    }),
};
