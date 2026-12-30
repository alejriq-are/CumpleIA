"use client";
import { FieldNavigationContext } from "./field-navigation";
import { focusField } from "@/lib/licitud/field-focus";
import { HistoryTimeline } from "./HistoryTimeline";
import { ClientReportPanel } from "@/components/informe/ClientReportPanel";
import { BaseFundamentoHistory, BaseFundamentoRegister } from "./BaseFundamentoVersions";
import { documentDisclosureClass, documentNavigationButtonClass } from "./document-focus";
import type { WorkState } from "@/components/navigation/work-unit-state";
import { useHasSaveBar } from "@/components/navigation/section-savers";
import { eipdStepLabels } from "@/lib/licitud/eipd-steps";
import { AssessmentScopeReview } from "./AssessmentScopeReview";
import { documentLabels } from "@/lib/licitud/document-labels";
import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import type { Assessment } from "@/lib/api/licitud";
import { LegalAssessmentEditor } from "./LegalAssessmentEditor";
import { sessionToken } from "./LicitudWorkspace";
import { EipdDocumentView } from "./EipdDocumentFields";
import { EipdVersions } from "./EipdVersions";
import { EipdDraftEditor } from "./EipdDraftEditor";
import { AssessmentSupportPanel } from "./AssessmentSupportPanel";
import { DossierDocumentView } from "./DossierDocumentView";
import type { Support } from "@/lib/api/assessment-support";
import { ChildAdolescentPage } from "./ChildAdolescentPage";
import { AssessmentSummary } from "./AssessmentSummary";
import { encodeWork } from "@/components/navigation/connected-navigation";
import { ExpedienteFunctions } from "./ExpedienteFunctions";
import { preparationProgress, type StageProgress } from "@/lib/licitud/stage-progress";
import { loadDocumentStatus, type DocumentStatus } from "@/lib/licitud/document-status";
import { savedDocumentSteps } from "@/components/navigation/connected-destinations";
import { DocumentBanner, SavedDocumentSelector } from "./SavedDocumentSelector";
import { RatUsedReference } from "./RatUsedReference";
import { CurrentVersionCard } from "./CurrentVersionCard";
import { LastVersionPanel } from "./LastVersionPanel";
import {
  documentIdentity,
  documentOfSection,
  documentStatusText,
} from "@/lib/licitud/document-identity";
import type { Applicability } from "@/lib/api/navigation";
export type FlowTab = "resumen" | "completar" | "revisar" | "historial";
const tabs: [FlowTab, string][] = [
  ["resumen", "Resumen y siguientes pasos"],
  ["completar", "Completar datos"],
  ["revisar", "Versiones registradas"],
  ["historial", "Historial y descargas"],
];
export type AssessmentLocation = {
  tab: FlowTab;
  section: "alcance" | "base" | "infancia" | "preparar" | "eipd" | "anexos";
  step: number;
};
export function AssessmentFlow({
  organizationId,
  organizationName,
  treatmentId,
  assessmentId,
  readOnly,
  token = sessionToken,
  navigation,
  onPending,
  onPreparation,
  canManageFunctions = false,
  onWorkUnit,
  onAssessmentSaved,
  onEditRat,
  onDetermine,
}: {
  organizationId: string;
  organizationName: string;
  treatmentId: string;
  assessmentId: string;
  readOnly: boolean;
  token?: () => Promise<string>;
  navigation?: {
    location: AssessmentLocation;
    labels?: Partial<Record<FlowTab, string>>;
    go: (v: AssessmentLocation) => void;
    scope: { eipd: boolean; infancia: boolean };
    applicability?: Applicability | null;
  };
  onPending?: (dirty: boolean) => void;
  onPreparation?: (progress: StageProgress | null) => void;
  canManageFunctions?: boolean;
  onWorkUnit?: (kind: string, state: WorkState) => void;
  onAssessmentSaved?: () => void;
  onEditRat?: (section: string) => void;
  onDetermine?: () => void;
}) {
  const hasBar = useHasSaveBar();
  const legalState = useCallback((state: WorkState) => onWorkUnit?.("base", state), [onWorkUnit]);
  const eipdState = useCallback((state: WorkState) => onWorkUnit?.("eipd", state), [onWorkUnit]);
  const childState = useCallback(
    (state: WorkState) => onWorkUnit?.("infancia", state),
    [onWorkUnit]
  );
  const preparationState = useCallback(
    (state: WorkState) => onWorkUnit?.("preparar", state),
    [onWorkUnit]
  );
  const riskState = useCallback(
    (state: WorkState) => onWorkUnit?.("valoracion", state),
    [onWorkUnit]
  );
  const annexState = useCallback((state: WorkState) => onWorkUnit?.("anexos", state), [onWorkUnit]);
  const [localTab, localSetTab] = useState<FlowTab>("resumen");
  const [localSection, localSetSection] = useState<AssessmentLocation["section"]>("alcance");
  const [localStep, localSetStep] = useState(0);
  const flowId = useId();
  const childPrefix = `${flowId}-child`;
  const supportPanelId = `${flowId}-support`;
  const tab = navigation?.location.tab ?? localTab;
  const section = navigation?.location.section ?? localSection;
  const savedDocumentStep =
    navigation &&
    tab === "revisar" &&
    navigation.location.step <= 4 &&
    navigation.location.step !== 1
      ? navigation.location.step
      : 0;
  const eipdStep = navigation?.location.step ?? localStep;
  function setTab(value: FlowTab) {
    if (navigation) navigation.go({ ...navigation.location, tab: value });
    else localSetTab(value);
  }
  function setSection(value: AssessmentLocation["section"]) {
    if (navigation) navigation.go({ ...navigation.location, section: value });
    else localSetSection(value);
  }
  function setEipdStep(value: number) {
    if (navigation) navigation.go({ ...navigation.location, step: value });
    else localSetStep(value);
  }
  const [pendingField, setPendingField] = useState<string | null>(null);
  const [missingField, setMissingField] = useState<string | null>(null);
  const goToField = useCallback(
    (code: string) => {
      setMissingField(null);
      setPendingField(code);
      if (navigation)
        navigation.go({ ...navigation.location, tab: "completar", section: "base", step: 0 });
      else {
        localSetTab("completar");
        localSetSection("base");
      }
    },
    [navigation]
  );
  useEffect(() => {
    if (!pendingField || tab !== "completar" || section !== "base") return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (focusField(pendingField)) {
        window.clearInterval(timer);
        setPendingField(null);
      } else if (tries >= 15) {
        window.clearInterval(timer);
        setMissingField(pendingField);
        setPendingField(null);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [pendingField, tab, section]);
  const [row, setRow] = useState<Assessment | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [scopeDirty, setScopeDirty] = useState(false);
  const scopeState = useCallback(
    (state: WorkState) => onWorkUnit?.("alcance", state),
    [onWorkUnit]
  );
  const [legalDirty, setLegalDirty] = useState(false);
  const [childDirty, setChildDirty] = useState(false);
  const [resolutionHistory, setResolutionHistory] = useState<boolean | null>(null);
  const [documentDirty, setDocumentDirty] = useState(false);
  const [versionReviewDirty, setVersionReviewDirty] = useState(false);
  const [baseRegisterPending, setBaseRegisterPending] = useState(false);
  const [baseReviewPending, setBaseReviewPending] = useState(false);
  const baseScope = async () => ({
    organizationId,
    treatmentId,
    assessmentId,
    token: await token(),
  });
  const [documentStatus, setDocumentStatus] = useState<DocumentStatus[] | null>(null);
  const summaryVisible =
    !!navigation && (tab === "resumen" || tab === "revisar" || tab === "historial");
  useEffect(() => {
    if (!summaryVisible) return;
    let live = true;
    (async () => {
      const found = await loadDocumentStatus(await baseScope());
      if (live) setDocumentStatus(found);
    })().catch(() => live && setDocumentStatus(null));
    return () => {
      live = false;
    };
    // baseScope se recrea en cada render; solo importa cuándo cambian la evaluación o lo guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    summaryVisible,
    savedDocumentStep,
    organizationId,
    treatmentId,
    assessmentId,
    refreshVersion,
  ]);
  const [eipdDirty, setEipdDirty] = useState(false);
  const [supportDirty, setSupportDirty] = useState(false);
  const [support, setSupport] = useState<Support | null>(null);
  const applicabilityForProgress = navigation?.applicability;
  useEffect(() => {
    if (!onPreparation) return;
    onPreparation(
      row
        ? preparationProgress({
            applicability: applicabilityForProgress,
            row,
          })
        : null
    );
  }, [onPreparation, row, applicabilityForProgress]);
  const dirty = scopeDirty || legalDirty || childDirty || eipdDirty;
  const hasUnsaved =
    dirty ||
    documentDirty ||
    supportDirty ||
    versionReviewDirty ||
    baseRegisterPending ||
    baseReviewPending;
  const childRelevant = navigation
    ? navigation.scope.infancia
    : Boolean(
        row?.rat_context_snapshot?.special_regimes?.includes_children ||
        row?.rat_context_snapshot?.special_regimes?.includes_adolescents ||
        row?.child_adolescent_assessment
      );
  const childReviewVisible = childRelevant || resolutionHistory !== false;
  const loaded = useCallback((value: Assessment) => setRow(value), []);
  const saved = useCallback(
    (value?: Assessment) => {
      if (value) setRow(value);
      setRefreshVersion((n) => n + 1);
      onAssessmentSaved?.();
    },
    [onAssessmentSaved]
  );
  const childSaved = useCallback(() => saved(), [saved]);
  useEffect(() => {
    if (navigation) return;
    const change = () => {
      const value = window.location.hash.slice(1);
      if (tabs.some(([key]) => key === value)) localSetTab(value as FlowTab);
    };
    change();
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [navigation]);
  useEffect(() => {
    onPending?.(hasUnsaved);
  }, [hasUnsaved, onPending]);
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);
  function go(next: FlowTab) {
    setTab(next);
    if (!navigation) window.history.replaceState(null, "", `#${next}`);
  }
  // «Ver última versión registrada» va siempre arriba del paso. En Infancia y Preparar el
  // contenido se dibuja más abajo (ChildAdolescentPage), por eso allí se coloca antes de él.
  const lastDocument =
    navigation && tab === "completar" && section !== "eipd" ? documentOfSection(section) : null;
  const lastVersionPanel =
    navigation && lastDocument ? (
      <LastVersionPanel
        document={lastDocument}
        scope={baseScope}
        reloadKey={[organizationId, treatmentId, assessmentId, refreshVersion].join("|")}
        onOpen={() =>
          navigation.go({
            ...navigation.location,
            tab: "revisar",
            step: savedDocumentSteps[lastDocument],
          })
        }
      />
    ) : null;
  return (
    <FieldNavigationContext.Provider value={goToField}>
      <div className="licitud-ui space-y-5 [&_button]:rounded [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50">
        {missingField && (
          <p role="status" className="rounded border border-amber-300 bg-amber-50 p-3">
            No se encontró la pregunta {missingField} en el formulario abierto. En Base y
            fundamento, elige la base de licitud a la que corresponde esa versión.
          </p>
        )}
        {!navigation && (
          <>
            <p className="rounded border border-blue-200 bg-blue-50 p-4">
              Recorrido conectado al servidor · Solo datos ficticios. Guardar y revisar no confirman
              ni activan EIPD.
            </p>
            <aside aria-label="Alcance de la evaluación" className="space-y-2 rounded border p-4">
              <p className="font-semibold">{organizationName}</p>
              <p>Finalidad: {row?.purpose_snapshot ?? "Cargando evaluación…"}</p>
              <p>
                Evaluación {row ? `n.º ${row.version} · ${row.status}` : "pendiente de carga"}.{" "}
                {readOnly && "Tu rol permite solo consulta."}
              </p>
              <p className="text-sm">
                Estás trabajando en la evaluación guardada. Cada resolución documental conserva su
                propia versión y las revisiones que le corresponden.
              </p>
            </aside>
          </>
        )}
        {navigation && readOnly && <p>Tu rol permite solo consulta.</p>}
        <div
          hidden={!!navigation}
          role="tablist"
          aria-label="Recorrido de Bases de licitud"
          className="grid grid-cols-2 gap-2 md:grid-cols-4"
        >
          {tabs.map(([key, label], index) => (
            <button
              type="button"
              key={key}
              id={`${flowId}-tab-${key}`}
              role="tab"
              aria-selected={tab === key}
              aria-controls={`${flowId}-panel-${key}`}
              tabIndex={tab === key ? 0 : -1}
              className={`rounded border p-3 text-left ${tab === key ? "bg-blue-800 font-semibold text-white" : "border-slate-300 bg-white"}`}
              onClick={() => go(key)}
              onKeyDown={(event) => {
                const target =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? tabs.length - 1
                      : event.key === "ArrowRight"
                        ? (index + 1) % tabs.length
                        : event.key === "ArrowLeft"
                          ? (index + tabs.length - 1) % tabs.length
                          : null;
                if (target !== null) {
                  event.preventDefault();
                  go(tabs[target][0]);
                  document.getElementById(`${flowId}-tab-${tabs[target][0]}`)?.focus();
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {hasUnsaved && tab !== "completar" && (
          <p role="status" className="rounded border border-amber-400 bg-amber-50 p-3">
            Hay cambios pendientes de guardar en esta evaluación. Se conservan al navegar; los
            documentos y descargas usan lo guardado en servidor.
          </p>
        )}
        <section
          role={navigation ? "region" : "tabpanel"}
          id={`${flowId}-panel-resumen`}
          aria-labelledby={navigation ? undefined : `${flowId}-tab-resumen`}
          aria-label={navigation ? "Resumen de la evaluación" : undefined}
          hidden={tab !== "resumen"}
          className={navigation ? "space-y-4" : "space-y-4 rounded border p-5"}
        >
          {navigation ? (
            <>
              <AssessmentSummary
                applicability={navigation.applicability}
                scope={navigation.scope}
                row={row}
                annexCount={support ? support.annexes.length : null}
                hasUnsaved={hasUnsaved}
                readOnly={readOnly}
                onDetermine={() => onDetermine?.()}
                onOpen={(value) => navigation.go({ tab: "completar", section: value, step: 0 })}
                onOpenDocuments={() =>
                  navigation.go({ ...navigation.location, tab: "revisar", step: 0 })
                }
                documents={documentStatus}
                onOpenDocument={(key) =>
                  navigation.go({
                    ...navigation.location,
                    tab: "revisar",
                    step: savedDocumentSteps[key],
                  })
                }
              />
              {tab === "resumen" && (
                <ExpedienteFunctions
                  organizationId={organizationId}
                  treatmentId={treatmentId}
                  assessmentId={assessmentId}
                  canManage={canManageFunctions && !readOnly}
                  onChanged={() => setRefreshVersion((n) => n + 1)}
                  mode="summary"
                  manageHref={encodeWork({
                    module: "organizacion",
                    section: "facultades",
                    organizationId,
                    treatmentId,
                    assessmentId,
                    step: 0,
                  })}
                />
              )}
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">Recorrido de esta evaluación</h2>
              <ol className="list-decimal space-y-2 pl-6">
                <li>Revisa el alcance asociado a esta evaluación.</li>
                <li>Completa y guarda base, fundamento y los análisis que correspondan.</li>
                <li>Consulta la versión documental antes de emitir una revisión o decisión.</li>
                <li>Consulta el historial y descarga el paquete del expediente guardado.</li>
              </ol>
              <p>
                {dirty
                  ? "Siguiente paso: guarda los cambios pendientes."
                  : "Siguiente paso: revisa el alcance y completa los análisis pendientes. Guardado no significa aprobación jurídica."}
              </p>
              <button
                type="button"
                className="rounded bg-blue-800 px-4 py-2 text-white"
                onClick={() => go("completar")}
              >
                Ir a completar datos
              </button>
              <p>
                Completa y guarda los datos de esta evaluación. Luego podrás consultar el alcance
                del RAT, la base de licitud y el documento EIPD guardado, si existe. Guardar no
                equivale a aprobar la evaluación.
              </p>
            </>
          )}
        </section>
        <section
          role={navigation ? "region" : "tabpanel"}
          aria-owns={
            !navigation && tab === "completar"
              ? `${childPrefix}-editor ${childPrefix}-history`
              : undefined
          }
          id={`${flowId}-panel-completar`}
          aria-labelledby={navigation ? undefined : `${flowId}-tab-completar`}
          aria-label={navigation ? "Completar datos de la evaluación" : undefined}
          hidden={tab !== "completar"}
          className="space-y-5"
        >
          {section !== "infancia" && section !== "preparar" && lastVersionPanel}
          <nav
            hidden={!!navigation}
            aria-label="Secciones para completar"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                ["alcance", "1. Alcance de la evaluación"],
                ["base", "2. Base y fundamento"],
                ...(childRelevant ? [["infancia", "3. Infancia"]] : []),
              ] as ["alcance" | "base" | "infancia", string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-current={section === key ? "step" : undefined}
                className={section === key ? "bg-blue-800 text-white" : "bg-white"}
                onClick={() => setSection(key)}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className={section === "eipd" ? "bg-blue-800 text-white" : "bg-white"}
              onClick={() => setSection("eipd")}
            >
              Documentar EIPD
            </button>
            <button
              type="button"
              className={section === "anexos" ? "bg-blue-800 text-white" : "bg-white"}
              onClick={() => setSection("anexos")}
            >
              Anexos de respaldo
            </button>
            {childRelevant && (
              <button
                type="button"
                className={section === "preparar" ? "bg-blue-800 text-white" : "bg-white"}
                onClick={() => setSection("preparar")}
              >
                {documentLabels.prepareChild}
              </button>
            )}
          </nav>
          <div hidden={section !== "alcance"}>
            <section aria-label="Alcance RAT asociado" className="space-y-2 rounded border p-4">
              <h2 className="font-semibold">1. Alcance de la evaluación · solo lectura</h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>Finalidad: {row?.purpose_snapshot ?? "Pendiente de carga"}</li>
                <li>
                  Titulares:{" "}
                  {row?.rat_context_snapshot?.data_subjects
                    ?.map((v) => v.category_name)
                    .join(", ") || "Consulta el alcance guardado del expediente."}
                </li>
                <li>
                  Categorías:{" "}
                  {row?.rat_context_snapshot?.data_categories
                    ?.map((v) => v.category_name)
                    .join(", ") || "Consulta el alcance guardado del expediente."}
                </li>
                <li>
                  Fuentes:{" "}
                  {row?.rat_context_snapshot?.data_sources
                    ?.map((v) => v.description || v.source_type || "Sin descripción")
                    .join("; ") || "Sin fuentes en el contexto asociado."}
                </li>
              </ul>
              <p>
                Este contexto pertenece a la evaluación guardada; no se reemplaza automáticamente al
                editar el RAT.
              </p>
              {!navigation && (
                <Link className="text-blue-800 underline" href="/dashboard/rat">
                  Consultar inventario RAT
                </Link>
              )}
            </section>
            {row && navigation && (
              <AssessmentScopeReview
                row={row}
                readOnly={readOnly}
                token={token}
                onSaved={saved}
                onDirty={setScopeDirty}
                onWorkState={scopeState}
                onEditRat={onEditRat}
                onDetermine={onDetermine}
              />
            )}
            <button
              type="button"
              className="rounded bg-blue-800 px-4 py-2 text-white"
              onClick={() => setSection("base")}
            >
              Continuar a base y fundamento
            </button>
          </div>
          <div hidden={section !== "base"}>
            <h2 className="font-semibold">2. Base y fundamento</h2>
            <LegalAssessmentEditor
              organizationId={organizationId}
              treatmentId={treatmentId}
              assessmentId={assessmentId}
              readOnly={readOnly}
              token={token}
              onLoaded={loaded}
              onSaved={saved}
              onDirty={setLegalDirty}
              onWorkState={legalState}
              onViewScope={() => setSection("alcance")}
              annexes={support ? support.annexes : null}
              onViewAnnexes={() => setSection("anexos")}
            />
            {!readOnly && row?.status === "borrador" && (
              <BaseFundamentoRegister
                key={assessmentId}
                scope={baseScope}
                onPending={setBaseRegisterPending}
                blocked={scopeDirty || legalDirty || supportDirty}
                savedRevision={refreshVersion}
                annexes={support?.annexes ?? []}
              />
            )}
            <p className="text-sm">
              Guarda el borrador para que tus cambios aparezcan en Versiones registradas.
              {childRelevant && " Los análisis de infancia se completan en su sección específica."}
            </p>
          </div>
          <div hidden={section !== "eipd" || (navigation && !navigation.scope.eipd)}>
            <EipdDraftEditor
              externalNavigation={!!navigation}
              supportPanelId={supportPanelId}
              organizationId={organizationId}
              treatmentId={treatmentId}
              assessmentId={assessmentId}
              readOnly={readOnly}
              token={token}
              refreshVersion={refreshVersion}
              onDirty={setEipdDirty}
              onWorkState={eipdState}
              onSaved={saved}
              onLoaded={loaded}
              valuation={support?.risk_evaluation}
              annexes={support?.annexes}
              step={eipdStep}
              onStepChange={setEipdStep}
            />
          </div>
        </section>
        {lastVersionPanel && (section === "infancia" || section === "preparar") && lastVersionPanel}
        <section
          role={navigation ? "region" : "tabpanel"}
          aria-owns={!navigation && tab === "revisar" ? `${childPrefix}-history` : undefined}
          id={`${flowId}-panel-revisar`}
          aria-labelledby={navigation ? undefined : `${flowId}-tab-revisar`}
          aria-label={navigation ? "Versiones registradas de la evaluación" : undefined}
          hidden={tab !== "revisar"}
          className="space-y-3"
        >
          <h2 className="text-xl font-semibold">
            {navigation?.labels?.revisar ?? "Versiones registradas"}
          </h2>
          <p>
            Mira lo guardado; las ediciones pendientes no se incluyen. Abrir un contenido no emite
            una revisión formal.
          </p>
          {navigation && (
            <SavedDocumentSelector
              step={savedDocumentStep}
              onOpen={(step) => navigation.go({ ...navigation.location, tab: "revisar", step })}
            />
          )}
          {navigation && row && (
            <RatUsedReference
              row={row}
              scope={baseScope}
              assessmentId={assessmentId}
              reloadKey={[organizationId, treatmentId, assessmentId, refreshVersion].join("|")}
            />
          )}
          {navigation &&
            (savedDocumentStep === 0 || savedDocumentStep === 2 || savedDocumentStep === 4) && (
              <DocumentBanner
                document={
                  savedDocumentStep === 0 ? "eipd" : savedDocumentStep === 2 ? "base" : "infancia"
                }
                status={documentStatus?.find(
                  (v) =>
                    v.key ===
                    (savedDocumentStep === 0
                      ? "eipd"
                      : savedDocumentStep === 2
                        ? "base"
                        : "infancia")
                )}
              />
            )}
          {navigation &&
            (savedDocumentStep === 0 || savedDocumentStep === 2 || savedDocumentStep === 4) && (
              <CurrentVersionCard
                document={
                  savedDocumentStep === 0 ? "eipd" : savedDocumentStep === 2 ? "base" : "infancia"
                }
                scope={baseScope}
                reloadKey={[organizationId, treatmentId, assessmentId, refreshVersion].join("|")}
              />
            )}
          <div hidden={savedDocumentStep !== 0}>
            <EipdVersions
              organizationId={organizationId}
              treatmentId={treatmentId}
              assessmentId={assessmentId}
              token={token}
              consultationOnly
              openLatest={!!navigation}
              onPending={setVersionReviewDirty}
            />
          </div>
          {row && (
            <>
              <section
                hidden={!!navigation && savedDocumentStep !== 3}
                aria-label="Alcance RAT guardado"
                className="space-y-3 rounded border p-4"
              >
                <h3 className="text-lg font-semibold">Alcance guardado de la evaluación</h3>
                <details open={navigation ? true : undefined}>
                  <summary className={documentDisclosureClass}>Consultar alcance RAT</summary>
                  <DossierDocumentView
                    document={{
                      kind: "rat",
                      status: "disponible",
                      version: 1,
                      coverage: "",
                      content_hash: null,
                      organization_acceptance: "sin_flujo",
                      acceptance_events: [],
                      content: { ...row.rat_context_snapshot, purpose: row.purpose_snapshot },
                    }}
                  />
                </details>
              </section>
              <section
                aria-label="Base y fundamento guardado"
                hidden={!!navigation && savedDocumentStep !== 2}
                className="space-y-3 rounded border p-4"
              >
                <h3 className="text-lg font-semibold">
                  Base de licitud y fundamento
                  {row.legal_basis === "interes_legitimo_art13d" ? " · LIA" : ""} · evaluación n.º{" "}
                  {row.version}
                </h3>
                <BaseFundamentoHistory
                  key={assessmentId}
                  scope={baseScope}
                  onPending={setBaseReviewPending}
                  openLatest={!!navigation}
                  savedEvaluation={
                    <details open={navigation ? true : undefined}>
                      <summary className={documentDisclosureClass}>
                        Consultar evaluación de licitud
                        {row.legal_basis === "interes_legitimo_art13d" ? " y LIA" : ""}
                      </summary>
                      <DossierDocumentView
                        document={{
                          kind: "licitud_lia",
                          status: "disponible",
                          version: row.version,
                          coverage: "",
                          content_hash: null,
                          organization_acceptance: "sin_flujo",
                          acceptance_events: [],
                          content: { ...row },
                        }}
                      />
                    </details>
                  }
                />
              </section>
            </>
          )}

          {savedDocumentStep === 4 && childReviewVisible && (
            <p>
              Elige una resolución y lee su contenido. Revisar deja una observación; decidir por la
              organización requiere facultad vigente. Ninguna acción edita el original.
            </p>
          )}
          {(savedDocumentStep === 2 || savedDocumentStep === 3) && !row && (
            <p>Los antecedentes guardados de esta evaluación no están disponibles.</p>
          )}
        </section>
        <section
          role={navigation ? "region" : "tabpanel"}
          aria-owns={!navigation ? `${childPrefix}-downloads` : undefined}
          id={`${flowId}-panel-historial`}
          aria-labelledby={navigation ? undefined : `${flowId}-tab-historial`}
          aria-label={navigation ? "Historial y descargas de la evaluación" : undefined}
          hidden={tab !== "historial"}
        >
          <h2 className="text-xl font-semibold">
            {navigation?.labels?.historial ?? "Historial y descargas del servidor"}
          </h2>
          <p>
            El paquete del expediente reúne lo guardado. Los cambios pendientes del formulario no se
            incluyen.
          </p>
          {navigation && (
            <ul className="space-y-2" data-testid="historial-documents">
              {(["eipd", "base", "infancia"] as const).map((key) => {
                const id = documentIdentity[key];
                const status = documentStatus?.find((v) => v.key === key);
                return (
                  <li
                    key={key}
                    data-testid={`historial-document-${key}`}
                    className={`rounded border border-l-8 bg-white p-3 ${id.stripe}`}
                  >
                    <span className={`rounded border px-2 py-1 text-sm font-semibold ${id.chip}`}>
                      {id.name}
                    </span>{" "}
                    <span className="text-sm">
                      {status ? documentStatusText(status) : "Consultando versiones registradas…"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {navigation && tab === "historial" && (
            <>
              <HistoryTimeline
                organizationId={organizationId}
                scope={baseScope}
                reloadKey={[organizationId, treatmentId, assessmentId, refreshVersion].join("|")}
              />
              <ClientReportPanel
                key={[organizationId, treatmentId, assessmentId, refreshVersion].join("|")}
                scope={baseScope}
              />
            </>
          )}
        </section>
        <AssessmentSupportPanel
          panelId={supportPanelId}
          organizationId={organizationId}
          treatmentId={treatmentId}
          assessmentId={assessmentId}
          token={token}
          row={row}
          readOnly={readOnly}
          blocked={dirty || !row}
          refreshVersion={refreshVersion}
          mode={
            tab === "completar" && section === "eipd" && eipdStep === 3
              ? "risks"
              : tab === "completar" && section === "anexos"
                ? "annexes"
                : "review"
          }
          hidden={
            !(
              (tab === "revisar" && savedDocumentStep === 0) ||
              (tab === "completar" &&
                ((section === "eipd" && eipdStep === 3) || section === "anexos"))
            )
          }
          onSaved={childSaved}
          onLoaded={setSupport}
          onDirty={setSupportDirty}
          onRiskState={riskState}
          onAnnexState={annexState}
        />
        {!hasBar &&
          navigation &&
          navigation.scope.eipd &&
          tab === "completar" &&
          section === "eipd" && (
            <nav aria-label="Cambiar paso EIPD" className="flex flex-wrap gap-3">
              {eipdStep > 0 && (
                <button
                  type="button"
                  className={documentNavigationButtonClass}
                  onClick={() => setEipdStep(eipdStep - 1)}
                >
                  ← Anterior: {eipdStepLabels[eipdStep - 1]}
                </button>
              )}
              {eipdStep < eipdStepLabels.length - 1 && (
                <button
                  type="button"
                  className={documentNavigationButtonClass}
                  onClick={() => setEipdStep(eipdStep + 1)}
                >
                  Siguiente: {eipdStepLabels[eipdStep + 1]} →
                </button>
              )}
            </nav>
          )}
        <ChildAdolescentPage
          regionPrefix={childPrefix}
          organizationId={organizationId}
          treatmentId={treatmentId}
          assessmentId={assessmentId}
          readOnly={readOnly}
          token={token}
          view={tab}
          editorVisible={section === "infancia" && childRelevant}
          preparationVisible={section === "preparar" && childRelevant}
          reviewVisible={childReviewVisible && (!navigation || savedDocumentStep === 4)}
          onResolutionHistory={setResolutionHistory}
          onView={(next) => {
            if (navigation)
              navigation.go({
                ...navigation.location,
                tab: next,
                section: next === "completar" ? (childRelevant ? "preparar" : "alcance") : section,
                ...(next === "revisar" ? { step: 4 } : {}),
              });
            else {
              if (next === "completar") setSection(childRelevant ? "preparar" : "alcance");
              go(next);
            }
          }}
          refreshVersion={refreshVersion}
          onSaved={childSaved}
          onDirty={setChildDirty}
          onWorkState={childState}
          onOpenAssessmentSection={setSection}
          onManageFunctions={
            navigation && canManageFunctions && !readOnly
              ? () => {
                  window.location.hash = encodeWork({
                    module: "organizacion",
                    section: "facultades",
                    organizationId,
                    treatmentId,
                    assessmentId,
                    step: 0,
                  });
                }
              : undefined
          }
          onPreparationState={preparationState}
          preparationBlocked={dirty || supportDirty || !row || !childRelevant}
          onDocumentPending={setDocumentDirty}
        />
      </div>
    </FieldNavigationContext.Provider>
  );
}
