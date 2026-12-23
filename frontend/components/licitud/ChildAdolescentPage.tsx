"use client";
import type { WorkReporter } from "@/components/navigation/work-unit-state";
import { preparePilot, type PilotForm } from "@/lib/api/pilot-preparation";
import type { Dossier } from "@/lib/api/mvp-dossier";
import { MvpDossierPanel } from "./MvpDossierPanel";
import { loadMvpDossier } from "@/lib/api/mvp-dossier";
import { useCallback, useState } from "react";
import { OrganizationAcceptancePanel } from "./OrganizationAcceptancePanel";
import { organizationAcceptanceApi } from "@/lib/api/organization-acceptance";
import { ChildEipdHistory } from "./ChildEipdHistory";
import { childReviewV2Api, type ReviewOutcome } from "@/lib/api/child-review-v2";
import { childEipdApi, type ChildResolution, type ResolutionDraft } from "@/lib/api/child-eipd";
import { ChildAdolescentEditor } from "./ChildAdolescentEditor";
import { childApi, type ChildDocument } from "@/lib/api/child-adolescent";
import { sessionToken } from "./LicitudWorkspace";
import type { FlowTab } from "./AssessmentFlow";
export function ChildAdolescentPage({
  regionPrefix = "licitud-child",
  organizationId,
  treatmentId,
  assessmentId,
  readOnly,
  view,
  editorVisible = true,
  preparationVisible = true,
  reviewVisible = true,
  onResolutionHistory,
  onView,
  refreshVersion = 0,
  onSaved,
  onDirty,
  onWorkState,
  onOpenAssessmentSection,
  onManageFunctions,
  onPreparationState,
  preparationBlocked = false,
  onDocumentPending,
  token = sessionToken,
}: {
  regionPrefix?: string;
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  readOnly: boolean;
  view?: FlowTab;
  editorVisible?: boolean;
  preparationVisible?: boolean;
  reviewVisible?: boolean;
  onResolutionHistory?: (hasRecords: boolean | null) => void;
  onView?: (view: FlowTab) => void;
  refreshVersion?: number;
  onSaved?: () => void;
  onDirty?: (dirty: boolean) => void;
  onWorkState?: WorkReporter;
  onOpenAssessmentSection?: (section: "alcance" | "base") => void;
  onManageFunctions?: () => void;
  onPreparationState?: WorkReporter;
  preparationBlocked?: boolean;
  onDocumentPending?: (pending: boolean) => void;
  token?: () => Promise<string>;
}) {
  const scope = useCallback(async () => {
    return { organizationId, treatmentId, assessmentId, token: await token() };
  }, [organizationId, treatmentId, assessmentId, token]);
  const pilot = useCallback(
    async (packet: Dossier, form: PilotForm) => preparePilot(await scope(), packet, form),
    [scope]
  );
  const dossier = useCallback(async () => {
    // Invalida paquetes observados cuando cambia material guardado.
    void refreshVersion;
    return loadMvpDossier(await scope());
  }, [scope, refreshVersion]);
  const load = useCallback(async () => childApi.load(await scope()), [scope]);
  const save = useCallback(
    async (doc: ChildDocument | null) => childApi.save(await scope(), doc),
    [scope]
  );
  const readiness = useCallback(async () => childApi.readiness(await scope()), [scope]);
  const history = useCallback(async () => {
    void refreshVersion;
    onResolutionHistory?.(null);
    const current = await scope();
    const [assessment, policy, resolutions] = await Promise.all([
      childApi.load(current),
      childEipdApi.policy(current),
      childEipdApi.list(current),
    ]);
    onResolutionHistory?.(resolutions.length > 0);
    return { status: assessment.status, policy, resolutions, context: assessment };
  }, [scope, refreshVersion, onResolutionHistory]);
  const createResolution = useCallback(
    async (draft: ResolutionDraft) => childEipdApi.create(await scope(), draft),
    [scope]
  );
  const loadReviews = useCallback(
    async (resolution: ChildResolution) => childReviewV2Api.events(await scope(), resolution),
    [scope]
  );
  const createReview = useCallback(
    async (
      resolution: ChildResolution,
      decision: ReviewOutcome,
      rationale: string,
      reference: string
    ) => childReviewV2Api.record(await scope(), resolution, decision, rationale, reference),
    [scope]
  );
  const reviewAccess = useCallback(
    async (resolution: ChildResolution) => {
      const state = await childReviewV2Api.state(await scope(), resolution);
      return {
        canReview: state.can_review,
        canFavorable: state.can_favorable,
        reason: state.can_review
          ? ""
          : (state.blocked_reason ??
            "No tienes la facultad de revisión de Infancia en este expediente. Quien administra la organización puede otorgarla en Mi organización → Facultades sobre los documentos."),
      };
    },
    [scope]
  );
  const [acceptanceRefresh, setAcceptanceRefresh] = useState(0);
  const acceptanceRecorded = useCallback(() => setAcceptanceRefresh((n) => n + 1), []);
  const loadAcceptances = useCallback(
    async (resolution: ChildResolution) =>
      organizationAcceptanceApi.events(await scope(), resolution),
    [scope]
  );
  const organizationAcceptance = useCallback(
    (resolution: ChildResolution, historyReadOnly: boolean) => (
      <AcceptanceForResolution
        key={resolution.id}
        readOnly={readOnly || historyReadOnly}
        scope={scope}
        resolution={resolution}
        guided={view !== undefined}
        onManageFunctions={onManageFunctions}
        onRecorded={acceptanceRecorded}
      />
    ),
    [readOnly, scope, view, acceptanceRecorded, onManageFunctions]
  );
  return (
    <div key={`${organizationId}:${treatmentId}:${assessmentId}`} className="space-y-6">
      <div id={`${regionPrefix}-downloads`} hidden={view !== undefined && view !== "historial"}>
        <MvpDossierPanel load={dossier} prepare={readOnly ? undefined : pilot} />
      </div>
      <div
        id={`${regionPrefix}-editor`}
        hidden={view !== undefined && (view !== "completar" || !editorVisible)}
      >
        <h2 className="text-xl font-semibold">Infancia y adolescencia · cuando corresponda</h2>
        <ChildAdolescentEditor
          key={`${organizationId}:${treatmentId}:${assessmentId}`}
          load={load}
          save={save}
          readiness={readiness}
          readOnly={readOnly}
          refreshVersion={refreshVersion}
          onSaved={onSaved}
          onDirty={onDirty}
          onWorkState={onWorkState}
          onOpenAssessmentSection={onOpenAssessmentSection}
        />
      </div>
      <div
        id={`${regionPrefix}-history`}
        hidden={
          view !== undefined &&
          (view === "revisar" ? !reviewVisible : view !== "completar" || !preparationVisible)
        }
      >
        <ChildEipdHistory
          load={history}
          create={createResolution}
          reviews={loadReviews}
          review={createReview}
          reviewAccess={reviewAccess}
          readOnly={readOnly}
          organizationAcceptance={organizationAcceptance}
          acceptances={loadAcceptances}
          acceptanceRefresh={acceptanceRefresh}
          view={view === "completar" ? "prepare" : view ? "review" : "all"}
          openLatest={view !== undefined}
          onPrepare={() => {
            if (!preparationBlocked) onView?.("completar");
          }}
          onRecorded={() => {
            onSaved?.();
            onView?.("revisar");
          }}
          preparationBlocked={preparationBlocked}
          onPending={onDocumentPending}
          onWorkState={onPreparationState}
        />
      </div>
    </div>
  );
}

function AcceptanceForResolution({
  scope,
  resolution,
  readOnly,
  guided,
  onManageFunctions,
  onRecorded,
}: {
  scope: () => Promise<import("@/lib/api/child-adolescent").ChildScope>;
  resolution: ChildResolution;
  readOnly: boolean;
  guided?: boolean;
  onManageFunctions?: () => void;
  onRecorded?: () => void;
}) {
  const load = useCallback(
    async () => organizationAcceptanceApi.load(await scope(), resolution),
    [scope, resolution]
  );
  const designate = useCallback(
    async (actor: string, p: import("@/lib/api/organization-acceptance").Designation) =>
      organizationAcceptanceApi.designate(await scope(), actor, p),
    [scope]
  );
  const record = useCallback(
    async (
      actor: string,
      p: {
        authority_id: string;
        decision: import("@/lib/api/organization-acceptance").Acceptance["decision"];
        rationale: string;
        evidence_reference: string;
      }
    ) => {
      const saved = await organizationAcceptanceApi.record(await scope(), resolution, actor, p);
      onRecorded?.();
      return saved;
    },
    [scope, resolution, onRecorded]
  );
  return (
    <OrganizationAcceptancePanel
      documentIdentity={`Versión documental de infancia ${resolution.version} · ${String(resolution.document.document_reference ?? "Sin referencia")}`}
      load={load}
      guided={guided}
      onManageFunctions={onManageFunctions}
      designate={designate}
      record={record}
      readOnly={readOnly}
    />
  );
}
