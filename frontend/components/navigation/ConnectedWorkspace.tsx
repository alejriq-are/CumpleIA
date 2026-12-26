"use client";
import { requiresSignIn } from "@/lib/auth/session";
import { SessionRecovery } from "./SessionRecovery";
import { Fragment, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { api, type OrganizationMembershipOut } from "@/lib/api/client";
import { licitudApi } from "@/lib/api/licitud";
import type { Applicability } from "@/lib/api/navigation";
import { AutodiagnosticoWorkspace } from "@/components/autodiagnostico/AutodiagnosticoWorkspace";
import { RatWorkspace } from "@/components/rat/RatWorkspace";
import { TreatmentGeneralForm } from "@/components/rat/TreatmentGeneralForm";
import { LicitudWorkspace, sessionToken } from "@/components/licitud/LicitudWorkspace";
import { ClientReportList } from "@/components/informe/ClientReportList";
import { OrganizacionForm } from "@/components/organizacion/OrganizacionForm";
import { MainModules } from "./PrototypeMenus";
import { PoliciesPreview } from "./PoliciesPreview";
import { EvidencePreview } from "./EvidencePreview";
import { ConnectedPendingSummary } from "./ConnectedPendingSummary";
import type { WorkUnit } from "./work-units";
import { PrototypeDrawer } from "./PrototypeDrawer";
import { FooterActionsProvider, PageActionBar } from "./FooterActions";
import { CajaPlegable } from "./CajaPlegable";
import { FictionDeclarationProvider, FictionRibbonCheckbox } from "./FictionDeclaration";
import { OrganizationMembers } from "@/components/organizacion/OrganizationMembers";
import { OrganizationExpedienteFunctions } from "@/components/organizacion/OrganizationExpedienteFunctions";
import { SessionIdentity, roleNames, type SessionPerson } from "./SessionIdentity";
import { ConnectedContextSummary, type SelectedEvaluation } from "./ConnectedContextSummary";
import { ConnectedAssessment } from "./ConnectedAssessment";
import { SectionStepBar } from "./SectionStepBar";
import { SectionSaverProvider } from "./section-savers";
import { ConnectedContext, type WorkContext } from "./ConnectedContext";
import {
  encodeWork,
  appliedContextLocation,
  changesWorkContext,
  navigationReadError,
  parseWork,
  paneKey,
  ratSections,
  eipdSections,
  type WorkLocation,
} from "./connected-navigation";
import { modules, type ModuleId } from "./prototype-data";
import type { StageProgress } from "@/lib/licitud/stage-progress";
import { availabilityReason, type AvailabilityReadState } from "./connected-availability";
import {
  connectedDestinations,
  connectedDestinationLabel,
  savedDocumentSections,
} from "./connected-destinations";
import "./navigation-prototype.css";
import "./connected-navigation.css";

// Un clic simple navega dentro de la aplicación; con modificadores se deja al navegador.
function plainClick(event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

type Item = { id: string; label: string; step?: number };
type Group = {
  label: string;
  items: Item[];
  /** Destino al abrir la etapa, si no es el primer ítem (Versiones registradas abre en EIPD). */
  entry?: Item;
  reason?: string | null;
  availabilityLabel?: string;
  progress?: StageProgress | null;
};
function contextKey(v: WorkContext) {
  return `${v.organizationId}:${v.treatmentId}:${v.assessmentId}`;
}
function ConnectedDiagnostic({
  organization,
  location,
  go,
  onSections,
  onPending,
}: {
  organization: OrganizationMembershipOut;
  location: WorkLocation;
  go: (v: WorkLocation) => void;
  onSections: (org: string, items: Item[]) => void;
  onPending: (key: string, dirty: boolean) => void;
}) {
  const sections = useCallback(
    (items: Item[]) => onSections(organization.id, items),
    [organization.id, onSections]
  );
  const pending = useCallback(
    (v: boolean) => onPending(`diagnostico:${organization.id}`, v),
    [organization.id, onPending]
  );
  return (
    <AutodiagnosticoWorkspace
      organizaciones={[organization]}
      onPending={pending}
      navigation={{
        section: location.section,
        go: (id) => go({ ...location, section: id }),
        onSections: sections,
      }}
    />
  );
}
function memoryKey(v: WorkLocation) {
  return `${v.organizationId}:${v.module}:${v.module === "licitud" ? v.assessmentId : v.module === "rat" ? v.treatmentId : ""}`;
}
type ConnectedWorkspaceProps = {
  organizations: OrganizationMembershipOut[];
  currentUser?: SessionPerson | null;
};
// El proveedor reúne el guardado de cada formulario para la barra común de secciones.
export function ConnectedWorkspace(props: ConnectedWorkspaceProps) {
  return (
    <FictionDeclarationProvider>
      <SectionSaverProvider>
        <FooterActionsProvider>
          <ConnectedWorkspaceView {...props} />
        </FooterActionsProvider>
      </SectionSaverProvider>
    </FictionDeclarationProvider>
  );
}
function ConnectedWorkspaceView({ organizations, currentUser }: ConnectedWorkspaceProps) {
  const first: WorkLocation = {
    organizationId: organizations[0]?.id ?? "",
    treatmentId: "",
    assessmentId: "",
    module: "panel",
    section: "resumen",
    step: 0,
  };
  const [location, setLocation] = useState(first);
  const [panes, setPanes] = useState<Record<string, WorkLocation>>({});
  const router = useRouter();
  const [exitOpen, setExitOpen] = useState(false);
  const exitTrigger = useRef<HTMLElement | null>(null);
  const exitResolve = useRef<((v: boolean) => void) | null>(null);
  const [menu, setMenu] = useState(false);
  const [sections, setSections] = useState(false);
  // Etapa elegida en la barra sin cambiar de sección (p. ej. una etapa no disponible).
  const [pickedGroup, setPickedGroup] = useState<string | null>(null);
  const [context, setContext] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const [notice, setNotice] = useState("");
  const [workUnits, setWorkUnits] = useState<Record<string, WorkUnit>>({});
  const updateWorkUnit = useCallback(
    (unit: WorkUnit) =>
      setWorkUnits((prev) => {
        const old = prev[unit.id];
        return old?.state.status === unit.state.status &&
          old?.state.pending === unit.state.pending &&
          JSON.stringify(old.location) === JSON.stringify(unit.location) &&
          JSON.stringify(old.destination) === JSON.stringify(unit.destination)
          ? prev
          : { ...prev, [unit.id]: unit };
      }),
    []
  );
  const [ratPending, setRatPending] = useState<Record<string, Record<string, boolean>>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [availabilityRefresh, setAvailabilityRefresh] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState<Record<string, StageProgress | null>>({});
  const [availability, setAvailability] = useState<Record<string, AvailabilityReadState>>({});
  const [scope, setScope] = useState<Record<string, Applicability>>({});
  const [diagnosticSections, setDiagnosticSections] = useState<Record<string, Item[]>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, SelectedEvaluation>>({});
  const [scopeReturn, setScopeReturn] = useState<WorkLocation | null>(null);
  const [last, setLast] = useState<WorkLocation | null>(null);
  const content = useRef<HTMLElement>(null);
  const current = useRef(location);
  current.current = location;
  const sequence = useRef(0);
  const restoredHash = useRef<string | null>(null);
  const validationTarget = useRef<WorkLocation | null>(null);
  const rememberedLocations = useRef<Record<string, WorkLocation>>({});

  const updatePending = useCallback(
    (key: string, value: boolean) =>
      setPending((prev) => (prev[key] === value ? prev : { ...prev, [key]: value })),
    []
  );
  const updateScope = useCallback(
    (key: string, value: Applicability) => setScope((prev) => ({ ...prev, [key]: value })),
    []
  );
  const updateProgress = useCallback(
    (key: string, value: StageProgress | null) =>
      setProgress((prev) =>
        prev[key]?.done === value?.done && prev[key]?.total === value?.total
          ? prev
          : { ...prev, [key]: value }
      ),
    []
  );
  const updateAvailability = useCallback((key: string, value: AvailabilityReadState) => {
    setAvailability((prev) =>
      prev[key]?.loading === value.loading && prev[key]?.error === value.error
        ? prev
        : { ...prev, [key]: value }
    );
  }, []);
  const updateDiagnostic = useCallback(
    (orgId: string, items: Item[]) =>
      setDiagnosticSections((prev) => ({ ...prev, [orgId]: items })),
    []
  );
  const go = useCallback(
    (next: WorkLocation, replace = false) => {
      if (!organizations.some((v) => v.id === next.organizationId)) return;
      sequence.current += 1;
      setValidating(false);
      // Una etapa bloqueada elegida solo explica; cualquier navegación debe cerrarla, aunque
      // la ubicación no cambie (p. ej. volver a «Preparar» estando ya en su primera sección).
      setPickedGroup(null);
      rememberedLocations.current[memoryKey(next)] = next;
      setLocation(next);
      setMenu(false);
      setSections(false);
      setError("");
      validationTarget.current = null;
      setNotice("");
      if (next.module !== "panel") setLast(next);
      setPanes((prev) => ({ ...prev, [paneKey(next)]: next }));
      restoredHash.current = encodeWork(next);
      window.history[
        replace || window.location.hash === encodeWork(next) ? "replaceState" : "pushState"
      ](null, "", encodeWork(next));
      requestAnimationFrame(() => {
        if (!content.current) return;
        const header = content.current.closest(".min-w-0")?.querySelector("header");
        content.current.style.scrollMarginTop = `${(header?.getBoundingClientRect().height ?? 140) + 8}px`;
        content.current.focus({ preventScroll: true });
        content.current.scrollIntoView({ block: "start" });
        const node = content.current;
        window.setTimeout(() => {
          if (node.isConnected && document.activeElement === document.body)
            node.focus({ preventScroll: true });
        }, 60);
      });
    },
    [organizations]
  );
  const validate = useCallback(
    async (next: WorkLocation, replace = true, refreshConditional = false) => {
      const version = ++sequence.current;
      validationTarget.current = next;
      setAuthRequired(false);
      setValidating(true);
      setError("");
      if (
        !parseWork(encodeWork(next)) ||
        !organizations.some((v) => v.id === next.organizationId)
      ) {
        setError("No tienes acceso a la organización solicitada.");
        setValidating(false);
        return false;
      }
      try {
        if (next.treatmentId) {
          const token = await sessionToken();
          const t = await api.rat.getTreatment(token, next.organizationId, next.treatmentId);
          if (version !== sequence.current) return;
          if (t.id !== next.treatmentId)
            throw new Error("La respuesta del tratamiento no corresponde al contexto solicitado.");
          setNames((p) => ({ ...p, [next.treatmentId]: t.name }));
          if (next.assessmentId) {
            const a = await licitudApi.get(
              { token, organizationId: next.organizationId, treatmentId: next.treatmentId },
              next.assessmentId
            );
            if (version !== sequence.current) return;
            if (
              a.id !== next.assessmentId ||
              a.organization_id !== next.organizationId ||
              a.treatment_id !== next.treatmentId
            )
              throw new Error(
                "La respuesta de la evaluación no corresponde al contexto solicitado."
              );
            setEvaluations((p) => ({
              ...p,
              [next.assessmentId]: {
                purpose: a.purpose_snapshot,
                version: a.version,
                status: a.status,
              },
            }));
          }
        }
        if (version === sequence.current) {
          if (refreshConditional && next.module === "licitud" && next.assessmentId) {
            const key = contextKey(next);
            setAvailabilityRefresh((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
          }
          go(next, replace);
          return true;
        }
        return false;
      } catch (e) {
        if (version === sequence.current) {
          setError(navigationReadError(e, "No se pudo abrir el contexto autorizado."));
          setAuthRequired(requiresSignIn(e));
        }
        return false;
      } finally {
        if (version === sequence.current) setValidating(false);
      }
    },
    [go, organizations]
  );
  useEffect(() => {
    const restore = () => {
      const hash = window.location.hash;
      if (restoredHash.current === hash) return;
      restoredHash.current = hash;
      const parsed = parseWork(hash);
      if (parsed) void validate(parsed);
      else if (window.location.hash) setError("El enlace de navegación no es válido.");
    };
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [validate]);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1199px)");
    // Al ocultarse la barra el navegador puede quitar el foco antes de avisar del cambio de
    // ancho; por eso se recuerda si el último foco estaba dentro de ella.
    let inBar = false;
    const track = (event: Event) => {
      inBar = !!(event.target as HTMLElement | null)?.closest?.(".connected-desktop-sections");
    };
    document.addEventListener("focusin", track);
    document.addEventListener("pointerdown", track);
    const resize = () => {
      const active = document.activeElement;
      const focusedGroup =
        active?.closest(".connected-desktop-sections") ||
        (inBar && (!active || active === document.body));
      if (mobile.matches && focusedGroup)
        document.getElementById("connected-sections-trigger")?.focus();
      if (
        !mobile.matches &&
        document.getElementById("connected-sections-panel")?.getClientRects().length
      ) {
        setSections(false);
        requestAnimationFrame(() => {
          const bar = document.querySelector(".connected-desktop-sections");
          (
            bar?.querySelector<HTMLElement>('.connected-section-tabs a[aria-current="page"]') ??
            bar?.querySelector<HTMLElement>(
              'a[aria-current="page"], button[aria-current="page"]'
            ) ??
            bar?.querySelector<HTMLElement>("a, button")
          )?.focus();
        });
      }
    };
    mobile.addEventListener("change", resize);
    return () => {
      mobile.removeEventListener("change", resize);
      document.removeEventListener("focusin", track);
      document.removeEventListener("pointerdown", track);
    };
  }, []);
  useEffect(() => {
    setPickedGroup(null);
  }, [
    location.module,
    location.section,
    location.step,
    location.treatmentId,
    location.assessmentId,
  ]);
  const legacyUnits: WorkUnit[] = [];
  for (const [id, dirty] of Object.entries(pending)) {
    if (!dirty) continue;
    const entry = Object.values(panes).find(
      (v) =>
        (v.module === "diagnostico" && id === `diagnostico:${v.organizationId}`) ||
        (v.module === "organizacion" && id === `org:${v.organizationId}`) ||
        (v.module === "rat" && v.section === "nuevo" && id === `rat-new:${v.organizationId}`) ||
        (v.module === "licitud" && id === `create:${paneKey(v)}`)
    );
    if (!entry || id.startsWith("rat:")) continue;
    const label = id.startsWith("diagnostico:")
      ? "Cuestionario de autodiagnóstico"
      : id.startsWith("org:")
        ? "Datos de la organización"
        : id.startsWith("rat-new:")
          ? "Nueva actividad de tratamiento"
          : "Creación de evaluación";
    legacyUnits.push({
      id,
      label,
      location:
        entry.module === "diagnostico"
          ? {
              ...entry,
              section: (diagnosticSections[entry.organizationId] ?? []).some(
                (item) => item.id === entry.section
              )
                ? entry.section
                : (diagnosticSections[entry.organizationId]?.[0]?.id ?? "cuestionario"),
              step: 0,
            }
          : entry,
      origin: "form",
      state: { pending: true, status: "edited" },
    });
  }
  for (const [key, sections] of Object.entries(ratPending)) {
    const entry = panes[key];
    if (!entry) continue;
    for (const [section, dirty] of Object.entries(sections)) {
      if (dirty)
        legacyUnits.push({
          id: `${key}:${section}`,
          label: `RAT · ${ratSections.find(([id]) => id === section)?.[1] ?? section}`,
          location: { ...entry, section },
          origin: "form",
          state: { pending: true, status: "edited" },
        });
    }
  }
  const pendingUnits = [
    ...Object.values(workUnits).filter((unit) => unit.state.pending),
    ...legacyUnits,
  ];
  const anyPending = pendingUnits.length > 0;
  function describePending(unit: WorkUnit) {
    const v = unit.location;
    const organization =
      organizations.find((item) => item.id === v.organizationId)?.name ??
      "Organización seleccionada";
    const scoped = ["rat", "licitud"].includes(v.module);
    const evaluation = v.module === "licitud" ? evaluations[v.assessmentId] : undefined;
    return [
      `Organización: ${organization}`,
      scoped && v.treatmentId ? `Tratamiento: ${names[v.treatmentId] ?? v.treatmentId}` : "",
      evaluation
        ? `Finalidad: ${evaluation.purpose} · Evaluación n.º ${evaluation.version} · ${evaluation.status}`
        : v.module === "licitud" && v.assessmentId
          ? `Evaluación: ${v.assessmentId} (detalle sin consultar)`
          : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function confirmExit() {
    exitTrigger.current = document.activeElement as HTMLElement;
    if (!anyPending) return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      exitResolve.current = resolve;
      setExitOpen(true);
    });
  }
  const cancelExit = useCallback(() => {
    setExitOpen(false);
    exitResolve.current?.(false);
    exitResolve.current = null;
    requestAnimationFrame(() => exitTrigger.current?.focus());
  }, []);
  function acceptExit() {
    setExitOpen(false);
    exitResolve.current?.(true);
    exitResolve.current = null;
  }
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (anyPending) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyPending]);
  const selected = scope[contextKey(location)];
  const readState = availability[contextKey(location)];
  const eipdReason = availabilityReason(selected, readState, "eipd");
  const infanciaReason = availabilityReason(selected, readState, "infancia");
  const diagnosticItems = diagnosticSections[location.organizationId] ?? [];
  const groups: Group[] =
    location.module === "documentos" || location.module === "evidencia"
      ? [
          {
            label: "Maqueta",
            items: Object.entries(connectedDestinations[location.module]).map(([id, label]) => ({
              id,
              label,
            })),
          },
        ]
      : location.module === "rat"
        ? [
            {
              label: "Inventario",
              items: [
                { id: "catalogo", label: connectedDestinations.rat.catalogo },
                { id: "nuevo", label: connectedDestinations.rat.nuevo },
              ],
            },
            ...(location.treatmentId
              ? [
                  {
                    label: "Actividad de tratamiento",
                    items: ratSections.map(([id, label]) => ({ id, label })),
                  },
                ]
              : []),
          ]
        : location.module === "diagnostico"
          ? [
              {
                label: "Cuestionario",
                items: diagnosticItems.length
                  ? diagnosticItems
                  : [{ id: "cuestionario", label: connectedDestinations.diagnostico.cuestionario }],
              },
              {
                label: "Resultados e informe",
                items: [{ id: "resultados", label: connectedDestinations.diagnostico.resultados }],
              },
            ]
          : location.module === "organizacion"
            ? [
                {
                  label: "Datos de la organización",
                  items: [{ id: "resumen", label: connectedDestinations.organizacion.resumen }],
                },
                {
                  label: "Personas y roles",
                  items: [{ id: "personas", label: connectedDestinations.organizacion.personas }],
                },
                {
                  label: "Facultades sobre los documentos",
                  items: [
                    { id: "facultades", label: connectedDestinations.organizacion.facultades },
                  ],
                },
              ]
            : location.module === "licitud"
              ? [
                  ...(location.assessmentId
                    ? [
                        {
                          label: "Resumen",
                          items: [{ id: "resumen", label: connectedDestinations.licitud.resumen }],
                        },
                      ]
                    : []),
                  {
                    label: "Preparar",
                    progress: location.assessmentId ? progress[contextKey(location)] : null,
                    items: [
                      { id: "catalogo", label: connectedDestinations.licitud.catalogo },
                      ...(location.assessmentId
                        ? [
                            { id: "alcance", label: connectedDestinations.licitud.alcance },
                            {
                              id: "aplicabilidad",
                              label: connectedDestinations.licitud.aplicabilidad,
                            },
                          ]
                        : []),
                    ],
                  },
                  // Los tres documentos van al mismo nivel, con el nombre del documento.
                  ...(location.assessmentId
                    ? [
                        {
                          label: connectedDestinations.licitud.base,
                          items: [{ id: "base", label: connectedDestinations.licitud.base }],
                        },
                        {
                          label: "EIPD",
                          availabilityLabel: "EIPD · Bloqueada",
                          reason: eipdReason,
                          items: eipdReason
                            ? []
                            : eipdSections.map((label, step) => ({ id: "eipd", label, step })),
                        },
                        {
                          label: "Infancia y adolescencia",
                          availabilityLabel: "Infancia y adolescencia · Bloqueada",
                          reason: infanciaReason,
                          items: infanciaReason
                            ? []
                            : [
                                { id: "infancia", label: connectedDestinations.licitud.infancia },
                                { id: "preparar", label: connectedDestinations.licitud.preparar },
                              ],
                        },
                        {
                          label: connectedDestinations.licitud.anexos,
                          items: [{ id: "anexos", label: connectedDestinations.licitud.anexos }],
                        },
                      ]
                    : []),
                  ...(location.assessmentId
                    ? [
                        {
                          label: connectedDestinations.licitud.revisar,
                          entry: { id: "revisar", label: "Versiones EIPD", step: 0 },
                          items: savedDocumentSections.map(({ label, step }) => ({
                            id: "revisar",
                            label,
                            step,
                          })),
                        },
                        {
                          label: "Historial y descargas",
                          items: [
                            { id: "historial", label: connectedDestinations.licitud.historial },
                          ],
                        },
                      ]
                    : []),
                ]
              : [];
  function changeModule(module: ModuleId) {
    const remembered = rememberedLocations.current[memoryKey({ ...location, module })];
    go(
      remembered ?? {
        ...location,
        module,
        section:
          module === "licitud"
            ? location.assessmentId
              ? "resumen"
              : "catalogo"
            : module === "rat"
              ? "catalogo"
              : module === "diagnostico"
                ? "cuestionario"
                : module === "documentos"
                  ? "referencias"
                  : "resumen",
        step: 0,
      }
    );
  }
  function section(item: Item) {
    go({ ...location, section: item.id, step: item.step ?? 0 });
  }
  // Etapa no disponible elegida en la barra: el área de trabajo explica por qué y cómo
  // habilitarla, en lugar de dejar la pantalla anterior.
  const unavailable = pickedGroup
    ? groups.find((g) => g.label === pickedGroup && g.reason && !g.items.length)
    : undefined;
  // Recorrido lineal de una evaluación: las mismas secciones de la barra, sin el catálogo
  // y con una sola entrada de Versiones registradas.
  const walk: Item[] = groups
    .filter((group) => !group.reason)
    .flatMap((group) => group.items)
    .filter((item) => item.id !== "catalogo" && (item.id !== "revisar" || (item.step ?? 0) === 0));
  async function apply(value: WorkContext) {
    const applied = await validate(appliedContextLocation(location, value), false);
    if (applied) setContext(false);
  }
  const cancelPendingOpen = useCallback(() => {
    sequence.current += 1;
    validationTarget.current = null;
    setValidating(false);
    setError("");
  }, []);
  async function openPending(unit: WorkUnit) {
    const target = unit.destination ?? unit.location;
    return (await validate(target, false, true)) === true;
  }
  async function intercept(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest("a");
    if (
      !a ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      a.target === "_blank" ||
      a.hasAttribute("download")
    )
      return;
    const u = new URL(a.href, window.location.href);
    if (u.origin !== window.location.origin) return;
    const match = u.pathname.match(/^\/dashboard\/(rat|licitud)(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (!match) {
      if (anyPending) {
        e.preventDefault();
        e.stopPropagation();
        if (await confirmExit()) router.push(u.pathname + u.search + u.hash);
      }
      return;
    }
    e.preventDefault();
    const organizationId = u.searchParams.get("organizationId") ?? location.organizationId;
    const targetModule = match[1] as ModuleId;
    const tid = match[2];
    const aid = match[3];
    if (!tid) {
      go({ ...location, module: targetModule, section: "catalogo", step: 0 });
      return;
    }
    if (tid === "nuevo") {
      go({ ...location, module: "rat", section: "nuevo", step: 0 });
      return;
    }
    const next = {
      organizationId,
      treatmentId: tid,
      assessmentId:
        aid ??
        (targetModule === "rat" &&
        tid === location.treatmentId &&
        organizationId === location.organizationId
          ? location.assessmentId
          : ""),
      module: targetModule,
      section: targetModule === "rat" ? "general" : aid ? "resumen" : "aplicabilidad",
      step: 0,
    };
    await validate(next, false);
  }
  const activeKey = paneKey(location);
  function locationLabel(v: WorkLocation) {
    return connectedDestinationLabel(v, diagnosticSections[v.organizationId]);
  }
  const displayTitle = locationLabel(location);
  const moduleTitle =
    modules.find((item) => item.id === location.module)?.title ?? "Espacio de trabajo";
  useEffect(() => {
    document.title = `${displayTitle} · ${moduleTitle} | CumpleIA`;
  }, [displayTitle, moduleTitle]);
  const isCurrent = (item: Item) =>
    item.id === location.section && (item.step ?? 0) === location.step;
  // Etapa mostrada: la elegida a mano o la que contiene la sección actual.
  const activeGroup =
    groups.find((g) => g.label === pickedGroup) ??
    groups.find((g) => g.items.some(isCurrent)) ??
    groups[0];
  function contextLabel(value: WorkLocation) {
    const organization = organizations.find((item) => item.id === value.organizationId);
    const parts = [`Organización: ${organization?.name ?? "Organización seleccionada"}`];
    if (["rat", "licitud"].includes(value.module) && value.treatmentId) {
      parts.push(`Tratamiento: ${names[value.treatmentId] ?? "Tratamiento seleccionado"}`);
    }
    if (value.module === "licitud" && value.assessmentId) {
      parts.push(
        `Finalidad y evaluación: ${evaluations[value.assessmentId] ? `${evaluations[value.assessmentId].purpose} · evaluación n.º ${evaluations[value.assessmentId].version} · ${evaluations[value.assessmentId].status}` : "Evaluación seleccionada"}`
      );
    }
    return parts.join(" · ");
  }
  const list = (
    <nav aria-label="Secciones del espacio conectado" className="connected-sections">
      {groups.map((group) => (
        <div
          key={group.label}
          className="connected-sections-group"
          data-current-stage={group === activeGroup ? "true" : undefined}
        >
          {/* «Resumen» y «Resumen de la evaluación» eran el mismo destino: se muestra solo el botón. */}
          {(group.reason || group.items.length !== 1 || group.label !== "Resumen") && (
            <h3>{group.reason ? group.availabilityLabel : group.label}</h3>
          )}
          {group.progress && (
            <p className="connected-sections-progress">
              {group.progress.done} de {group.progress.total} secciones con datos guardados
            </p>
          )}
          {group.reason && (
            <div className="connected-availability-reason">
              <p>{group.reason}</p>
              <button
                onClick={() =>
                  section({
                    id: "aplicabilidad",
                    label: connectedDestinations.licitud.aplicabilidad,
                  })
                }
              >
                Ir a Determinar aplicabilidad
              </button>
            </div>
          )}
          {group.items.map((item) => (
            <button
              key={`${item.id}:${item.step ?? 0}`}
              aria-current={isCurrent(item) ? "page" : undefined}
              onClick={() => section(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
  const closeSections = useCallback(() => {
    setSections(false);
    requestAnimationFrame(() => document.getElementById("connected-sections-trigger")?.focus());
  }, []);
  const closeContext = useCallback(() => {
    sequence.current += 1;
    setValidating(false);
    setContext(false);
    requestAnimationFrame(() => document.getElementById("connected-context-trigger")?.focus());
  }, []);
  return (
    <div className="prototype-app connected-app">
      <p className="prototype-demo">
        Espacio conectado al servidor · Pruebas con datos ficticios · Confirmación y activación EIPD
        bloqueadas.
        <FictionRibbonCheckbox /> <SignOutButton beforeSignOut={confirmExit} />
      </p>
      <div className="prototype-layout">
        <MainModules
          module={location.module}
          navigationLabel="Módulos del espacio de trabajo"
          previews
          drawerId="connected-menu-panel"
          go={changeModule}
          expanded={menu}
          setExpanded={setMenu}
          notify={setNotice}
          account={
            currentUser
              ? {
                  name: currentUser.full_name?.trim() || currentUser.email,
                  role: (() => {
                    const role = organizations.find(
                      (item) => item.id === location.organizationId
                    )?.role;
                    return role ? (roleNames[role] ?? "Rol no identificado") : undefined;
                  })(),
                }
              : undefined
          }
        />
        <div className="min-w-0">
          <header className="prototype-top">
            <div className="connected-toolbar">
              <button
                id="prototype-menu-trigger"
                aria-label="Abrir menú"
                aria-haspopup="dialog"
                aria-expanded={menu}
                aria-controls="connected-menu-panel"
                className="connected-menu-trigger"
                onClick={() => {
                  setSections(false);
                  setContext(false);
                  setMenu(true);
                }}
              >
                ☰ Menú
              </button>
              {groups.length > 0 && (
                <button
                  id="connected-sections-trigger"
                  aria-haspopup="dialog"
                  aria-expanded={sections}
                  aria-controls="connected-sections-panel"
                  onClick={() => {
                    setMenu(false);
                    setContext(false);
                    setSections(true);
                  }}
                >
                  Secciones
                </button>
              )}
              <span data-testid="connected-destination" className="min-w-0 flex-1 truncate">
                {modules.find((v) => v.id === location.module)?.title === displayTitle
                  ? displayTitle
                  : `${modules.find((v) => v.id === location.module)?.title} › ${displayTitle}`}
              </span>
              <button
                id="connected-context-trigger"
                aria-haspopup="dialog"
                aria-expanded={context}
                aria-controls="connected-context-panel"
                onClick={() => {
                  setMenu(false);
                  setSections(false);
                  setContext(true);
                }}
              >
                Cambiar contexto
              </button>
            </div>
            <div className="px-4 pb-3 text-sm">
              <ConnectedContextSummary
                key={`${location.module}:${contextKey(location)}`}
                organization={
                  organizations.find((item) => item.id === location.organizationId)?.name ??
                  "Organización seleccionada"
                }
                treatment={
                  ["rat", "licitud"].includes(location.module) && location.treatmentId
                    ? (names[location.treatmentId] ?? "Tratamiento seleccionado")
                    : undefined
                }
                assessmentSelected={location.module === "licitud" && !!location.assessmentId}
                evaluation={evaluations[location.assessmentId]}
                currentUser={currentUser}
                organizationRole={
                  organizations.find((item) => item.id === location.organizationId)?.role
                }
              />
              <ConnectedPendingSummary
                units={pendingUnits}
                describe={describePending}
                currentDescription={contextLabel(location)}
                destinationLabel={(unit) => locationLabel(unit.destination ?? unit.location)}
                destinationContext={(unit) => contextLabel(unit.destination ?? unit.location)}
                changesContext={(unit) =>
                  changesWorkContext(location, unit.destination ?? unit.location)
                }
                openUnit={openPending}
                busy={validating}
                error={error}
                cancelOpen={cancelPendingOpen}
              />
            </div>
            <div className="connected-desktop-sections">
              <nav aria-label="Etapas del módulo" className="connected-stage-tabs">
                {groups.map((g) => {
                  const first = g.entry ?? g.items[0];
                  const current = g === activeGroup;
                  const label =
                    g.reason || !first
                      ? (g.availabilityLabel ?? g.label)
                      : g.items.length === 1
                        ? first.label
                        : g.label;
                  if (g.reason || !first)
                    return (
                      <button
                        key={g.label}
                        type="button"
                        aria-current={current ? "page" : undefined}
                        onClick={() => setPickedGroup(g.label)}
                      >
                        {label}
                      </button>
                    );
                  return (
                    <Fragment key={g.label}>
                      <a
                        href={encodeWork({ ...location, section: first.id, step: first.step ?? 0 })}
                        aria-current={current ? "page" : undefined}
                        aria-describedby={g.progress ? "connected-stage-progress-text" : undefined}
                        onClick={(event) => {
                          if (!plainClick(event)) return;
                          event.preventDefault();
                          section(first);
                        }}
                      >
                        {label}
                        {g.progress && (
                          <span aria-hidden="true" className="connected-stage-progress">
                            {g.progress.done}/{g.progress.total}
                          </span>
                        )}
                      </a>
                      {g.progress && (
                        <span id="connected-stage-progress-text" hidden>
                          {g.progress.done} de {g.progress.total} secciones con datos guardados
                        </span>
                      )}
                    </Fragment>
                  );
                })}
              </nav>
              {activeGroup && !activeGroup.reason && activeGroup.items.length > 1 && (
                <nav
                  aria-label={`Secciones de ${activeGroup.label}`}
                  className="connected-section-tabs"
                >
                  {activeGroup.items.map((item) => (
                    <a
                      key={`${item.id}:${item.step ?? 0}`}
                      href={encodeWork({ ...location, section: item.id, step: item.step ?? 0 })}
                      aria-current={isCurrent(item) ? "page" : undefined}
                      onClick={(event) => {
                        if (!plainClick(event)) return;
                        event.preventDefault();
                        section(item);
                      }}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          </header>
          {validating && !context && (
            <p role="status" className="m-4 rounded bg-blue-50 p-4">
              Consultando evaluación y contexto autorizado…
            </p>
          )}
          {error && !context && (
            <div className="m-4 space-y-3 rounded bg-red-50 p-4 text-red-800">
              <p role="alert">{error}</p>
              <SessionRecovery required={authRequired} />
              {validationTarget.current &&
                (organizations.length > 0 &&
                !organizations.some((o) => o.id === validationTarget.current?.organizationId) ? (
                  // La organización pedida no está entre las de esta persona (p. ej. fue quitada):
                  // reintentar no puede resolverlo; se ofrece volver a la suya.
                  <button className="rounded border p-3" onClick={() => go(first)}>
                    Ir a mi organización
                  </button>
                ) : (
                  <button
                    className="rounded border p-3"
                    disabled={validating}
                    onClick={() => {
                      if (validationTarget.current)
                        void validate(validationTarget.current, true, true);
                    }}
                  >
                    Reintentar apertura
                  </button>
                ))}
            </div>
          )}
          {location.module === "diagnostico" && (
            <p className="px-4 py-2 text-sm">
              El Autodiagnóstico se guarda por organización; no pertenece a una evaluación de
              licitud.
            </p>
          )}
          <main
            ref={content}
            tabIndex={-1}
            aria-labelledby="connected-work-title"
            className="prototype-work"
            data-availability={unavailable ? "true" : undefined}
            onClickCapture={intercept}
          >
            {unavailable && (
              <AvailabilityPanel
                group={unavailable}
                onDetermine={() => {
                  setPickedGroup(null);
                  section({
                    id: "aplicabilidad",
                    label: connectedDestinations.licitud.aplicabilidad,
                  });
                }}
              />
            )}
            {location.module !== "panel" && (
              <h1 id="connected-work-title" className="sr-only">
                Área de trabajo: {displayTitle}
              </h1>
            )}
            {location.module === "panel" && (
              <div className="space-y-6">
                <h1 id="connected-work-title" className="text-2xl font-bold">
                  Panel principal
                </h1>
                <p>
                  Trabaja con la información de tu organización guardada en el servidor. La
                  selección de contexto es independiente en cada ventana.
                </p>
                {last && (
                  <button
                    className="max-w-full rounded bg-blue-800 p-3 text-left text-white"
                    onClick={() => go(last)}
                  >
                    <span className="block font-semibold">Continuar en {locationLabel(last)}</span>
                    <span className="mt-1 block text-sm">{contextLabel(last)}</span>
                  </button>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  {modules
                    .filter((v) => v.id !== "panel")
                    .map((v) => (
                      <div key={v.id} className="rounded-xl border bg-white">
                        <button
                          aria-disabled={(v.upcoming && !v.preview) || undefined}
                          className="w-full rounded-xl p-5 text-left"
                          onClick={() =>
                            v.upcoming && !v.preview
                              ? setNotice(`${v.title}: próximamente.`)
                              : changeModule(v.id)
                          }
                        >
                          <strong>{v.title}</strong>
                          <p>
                            {v.preview
                              ? "Ver maqueta →"
                              : v.upcoming
                                ? "Próximamente"
                                : "Abrir módulo →"}
                          </p>
                        </button>
                        {v.upcoming && !v.preview && notice === `${v.title}: próximamente.` && (
                          <p
                            role="status"
                            className="mx-5 mb-5 rounded border border-blue-200 bg-blue-50 p-3 text-sm"
                          >
                            Esta función aún no está disponible. Puedes abrir otro módulo desde este
                            panel.
                          </p>
                        )}
                      </div>
                    ))}
                </div>
                <ClientReportList organizationId={location.organizationId} token={sessionToken} />
                <Link href="/dashboard/maqueta" className="text-blue-800 underline">
                  Consultar maqueta de referencia
                </Link>
              </div>
            )}
            {Object.entries(panes).map(([key, entry]) => {
              const here = key === activeKey;
              const v = here ? location : entry;
              const organization = organizations.find((o) => o.id === v.organizationId);
              if (!organization) return null;
              const readOnly = !["owner", "admin", "editor"].includes(organization.role);
              const permissionHelpId = `connected-permissions-${key.replaceAll(":", "-")}`;
              const organizationReadOnly = !["owner", "admin"].includes(organization.role);
              return (
                <div key={key} hidden={!here} data-work-pane={key}>
                  {v.module === "diagnostico" && (
                    <ConnectedDiagnostic
                      organization={organization}
                      location={v}
                      go={go}
                      onSections={updateDiagnostic}
                      onPending={updatePending}
                    />
                  )}
                  {v.module === "rat" && (
                    <>
                      {scopeReturn &&
                        scopeReturn.organizationId === v.organizationId &&
                        scopeReturn.treatmentId === v.treatmentId && (
                          <div className="mb-4 space-y-2 rounded border border-blue-200 bg-blue-50 p-4">
                            <p>
                              Estás revisando el RAT para una evaluación existente. Guarda cada
                              sección modificada aquí; después vuelve a comparar el alcance
                              asociado. No se crea otra evaluación ni se copian sus borradores.
                            </p>
                            <button
                              type="button"
                              className="rounded border border-blue-400 bg-white p-3 font-semibold text-blue-900"
                              onClick={() => go(scopeReturn)}
                            >
                              Volver a revisar alcance de la misma evaluación
                            </button>
                          </div>
                        )}
                      {readOnly && (
                        <p
                          id={permissionHelpId}
                          className="mb-4 rounded border border-blue-200 bg-blue-50 p-3"
                        >
                          Tu rol permite solo consulta del RAT; no puedes crear ni modificar
                          actividades de tratamiento.
                        </p>
                      )}
                      {/* El rol solo consulta no edita el RAT, pero sí puede consultar las versiones
                          registradas (el servidor lo permite con `view_content`). Un fieldset
                          deshabilitado apaga también los botones de consulta, por eso esa sección
                          queda fuera del bloqueo; registrar versiones lo decide cada pantalla. */}
                      <fieldset
                        disabled={readOnly && v.section !== "versiones"}
                        aria-describedby={readOnly ? permissionHelpId : undefined}
                      >
                        <div hidden={!["catalogo", "resumen"].includes(v.section)}>
                          <RatWorkspace organizaciones={[organization]} />
                        </div>
                        {v.section === "nuevo" && (
                          <TreatmentGeneralForm
                            organizaciones={[organization]}
                            initialOrganizationId={organization.id}
                            onPending={(value) =>
                              updatePending(`rat-new:${v.organizationId}`, value)
                            }
                            onCreated={(id) =>
                              void validate({
                                ...v,
                                treatmentId: id,
                                section: "general",
                                assessmentId: "",
                              })
                            }
                          />
                        )}{" "}
                        {v.treatmentId && v.section !== "nuevo" && (
                          <div hidden={["catalogo", "nuevo", "resumen"].includes(v.section)}>
                            <TreatmentGeneralForm
                              organizaciones={[organization]}
                              initialOrganizationId={organization.id}
                              treatmentId={v.treatmentId}
                              activeSection={v.section}
                              onPendingSections={(value) =>
                                setRatPending((prev) =>
                                  JSON.stringify(prev[key]) === JSON.stringify(value)
                                    ? prev
                                    : { ...prev, [key]: value }
                                )
                              }
                              onPending={(value) =>
                                updatePending(`rat:${v.organizationId}:${v.treatmentId}`, value)
                              }
                            />
                          </div>
                        )}
                      </fieldset>
                    </>
                  )}
                  {v.module === "licitud" && (
                    <>
                      <div hidden={!!v.assessmentId && v.section !== "catalogo"}>
                        <LicitudWorkspace
                          organizaciones={[organization]}
                          initialTreatmentId={v.treatmentId}
                          workingDescription={contextLabel(v)}
                          onCreationPending={(value) =>
                            updateWorkUnit({
                              id: `create:${key}`,
                              label: "Creación de evaluación (sin registrar)",
                              destination: { ...v, section: "catalogo", step: 0 },
                              location: {
                                ...v,
                                treatmentId: value.treatmentId,
                                assessmentId: "",
                                section: "catalogo",
                                step: 0,
                              },
                              origin: "form",
                              state: {
                                pending: value.pending,
                                status: value.pending ? "edited" : "not_loaded",
                              },
                            })
                          }
                        />
                      </div>
                      {v.assessmentId && (
                        <div hidden={["catalogo"].includes(v.section)}>
                          <ConnectedAssessment
                            active={here}
                            canManageFunctions={!organizationReadOnly}
                            onEditRat={(section) => {
                              setScopeReturn({
                                ...v,
                                module: "licitud",
                                section: "alcance",
                                step: 0,
                              });
                              go({ ...v, module: "rat", section, step: 0 });
                            }}
                            availabilityRefresh={availabilityRefresh[contextKey(v)] ?? 0}
                            location={v}
                            name={organization.name}
                            readOnly={readOnly}
                            go={go}
                            onScope={updateScope}
                            onAvailability={updateAvailability}
                            onProgress={updateProgress}
                            onWorkUnit={updateWorkUnit}
                            onPending={updatePending}
                          />
                        </div>
                      )}
                    </>
                  )}
                  {v.module === "documentos" && <PoliciesPreview section={v.section} />}
                  {v.module === "evidencia" && <EvidencePreview section={v.section} />}
                  {v.module === "organizacion" && (
                    <FooterActionsProvider>
                      {organizationReadOnly && (
                        <p
                          id={permissionHelpId}
                          className="mb-4 rounded border border-blue-200 bg-blue-50 p-3"
                        >
                          Tu rol permite consultar los datos de la organización, pero no
                          modificarlos.
                        </p>
                      )}
                      {/* Las dos pestañas se conservan montadas (la inactiva se oculta con una clase):
                          los datos sin guardar y las acciones del pie sobreviven al cambio de pestaña. */}
                      <div
                        data-testid="box-organizacion"
                        className={v.section === "resumen" ? undefined : "hidden"}
                      >
                        <div className="mb-4">
                          <SessionIdentity person={currentUser} role={organization.role} compact />
                        </div>
                        <fieldset
                          disabled={organizationReadOnly}
                          aria-describedby={organizationReadOnly ? permissionHelpId : undefined}
                        >
                          <OrganizacionForm
                            organizacion={organization}
                            readOnly={organizationReadOnly}
                            onPending={(value) => updatePending(`org:${organization.id}`, value)}
                          />
                        </fieldset>
                      </div>
                      <div
                        data-testid="box-personas"
                        className={v.section === "personas" ? undefined : "hidden"}
                      >
                        <OrganizationMembers
                          organizationId={organization.id}
                          canView={!organizationReadOnly}
                          currentProfileId={currentUser?.id}
                          currentRole={organization.role}
                        />
                      </div>
                      <div
                        data-testid="box-facultades"
                        className={v.section === "facultades" ? undefined : "hidden"}
                      >
                        <OrganizationExpedienteFunctions
                          organizationId={organization.id}
                          canManage={!organizationReadOnly}
                          initialTreatmentId={v.treatmentId || undefined}
                          initialAssessmentId={v.assessmentId || undefined}
                        />
                      </div>
                      <PageActionBar
                        label="Acciones de Mi organización"
                        hint="Los datos de la organización se guardan aquí; las personas, sus roles y sus facultades se gestionan en sus pestañas."
                      />
                    </FooterActionsProvider>
                  )}
                </div>
              );
            })}
            {location.module === "licitud" && location.assessmentId && walk.length > 0 && (
              <SectionStepBar
                items={walk}
                current={{
                  id: location.section,
                  step: location.section === "revisar" ? 0 : location.step,
                }}
                onGo={section}
              />
            )}
          </main>
        </div>
      </div>
      <PrototypeDrawer
        open={exitOpen}
        label="Salir del espacio de trabajo"
        className="prototype-sections-drawer"
        close={cancelExit}
      >
        <h2 className="text-xl font-bold">Hay cambios sin guardar</h2>
        <p className="my-4">
          Si sales, se perderán los borradores de esta visita que no hayas guardado en el servidor.
        </p>
        <button className="mr-3 rounded border p-3" onClick={cancelExit}>
          Continuar editando
        </button>
        <button className="rounded bg-blue-800 p-3 text-white" onClick={acceptExit}>
          Salir sin guardar
        </button>
      </PrototypeDrawer>
      <PrototypeDrawer
        open={sections}
        id="connected-sections-panel"
        label="Secciones del módulo"
        className="prototype-sections-drawer"
        close={closeSections}
      >
        <h2 className="text-xl font-bold">Secciones del módulo</h2>
        <button className="prototype-drawer-close" onClick={closeSections}>
          Cerrar secciones
        </button>
        {list}
      </PrototypeDrawer>
      <PrototypeDrawer
        open={context}
        id="connected-context-panel"
        label="Contexto de trabajo"
        className="prototype-sections-drawer"
        close={closeContext}
      >
        <h2 className="mb-4 text-xl font-bold">Contexto de trabajo</h2>
        {context && (
          <ConnectedContext
            organizations={organizations}
            current={location}
            pendingCount={pendingUnits.length}
            currentDescription={contextLabel(location)}
            describeDestination={(value) => locationLabel(appliedContextLocation(location, value))}
            applying={validating}
            applyError={error}
            applyAuthRequired={authRequired}
            apply={(value) => void apply(value)}
            cancel={closeContext}
          />
        )}
      </PrototypeDrawer>
    </div>
  );
}

const availabilityAbout: Record<string, string> = {
  EIPD: "Aquí se completa la EIPD (evaluación de impacto): tratamiento y alcance, necesidad y proporcionalidad, riesgos, medidas, referencias y riesgo residual.",
  "Infancia y adolescencia":
    "Aquí se documenta el análisis de infancia y adolescencia cuando el tratamiento involucra a niños, niñas o adolescentes.",
};
function AvailabilityPanel({
  group,
  onDetermine,
}: {
  group: { label: string; availabilityLabel?: string; reason?: string | null };
  onDetermine: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [group.label]);
  return (
    <section
      aria-labelledby="connected-availability-title"
      className="connected-availability-panel"
      data-testid="availability-panel"
    >
      <p className="connected-availability-chip">Bloqueada hasta determinar la aplicabilidad</p>
      <h2 id="connected-availability-title" ref={heading} tabIndex={-1}>
        {group.availabilityLabel ?? group.label}
      </h2>
      <p>{availabilityAbout[group.label]}</p>
      <p role="status">{group.reason}</p>
      <p>Mientras tanto no hay nada que completar aquí y no se pierde ningún dato.</p>
      <button type="button" onClick={onDetermine}>
        Ir a Determinar aplicabilidad
      </button>
    </section>
  );
}
