"use client";
import { useHasSaveBar, useSectionSaver } from "@/components/navigation/section-savers";
import { useWorkState, type WorkReporter } from "@/components/navigation/work-unit-state";
import type { RiskEvaluation, Annex } from "@/lib/api/assessment-support";
import { eipdStepLabels } from "@/lib/licitud/eipd-steps";
import { documentLabels } from "@/lib/licitud/document-labels";
import { useEffect, useId, useRef, useState } from "react";
import { documentFields } from "@/lib/licitud/eipd-document";
import { ApiError } from "@/lib/api/client";
import {
  eipdDraftApi,
  editableEipd,
  type EipdValue,
  type EipdDiagnostic,
  type EipdDraftRow,
} from "@/lib/api/eipd-draft";
import { EipdPendingContent } from "./EipdPendingContent";
import { EipdVersions } from "./EipdVersions";
import { DocumentCapabilities } from "./DocumentCapabilities";
import { SaveFeedback } from "./SaveFeedback";
import { EipdDocumentFields, EipdDocumentView, EipdSteps, eipdGroups } from "./EipdDocumentFields";
import { sessionToken } from "./LicitudWorkspace";
import { useClearWhenHidden } from "@/components/navigation/useClearWhenHidden";
export function EipdDraftEditor({
  externalNavigation = false,
  supportPanelId,
  organizationId,
  treatmentId,
  assessmentId,
  readOnly,
  token = sessionToken,
  refreshVersion = 0,
  onDirty,
  onWorkState,
  onSaved,
  onLoaded,
  valuation,
  annexes,
  step = 0,
  onStepChange,
}: {
  externalNavigation?: boolean;
  supportPanelId?: string;
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  readOnly: boolean;
  token?: () => Promise<string>;
  refreshVersion?: number;
  onDirty?: (dirty: boolean) => void;
  onWorkState?: WorkReporter;
  onSaved?: (row: EipdDraftRow) => void;
  onLoaded?: (row: EipdDraftRow) => void;
  valuation?: RiskEvaluation | null;
  annexes?: Annex[];
  step?: number;
  onStepChange?: (step: number) => void;
}) {
  const editionHelpId = useId();
  const referenceHelpId = useId();
  const editingHelpId = useId();
  const [localStep, setLocalStep] = useState(0);
  const activeStep = onStepChange ? step : localStep;
  const changeStep = onStepChange ?? setLocalStep;
  const ratingStep = activeStep === 3;
  const [row, setRow] = useState<EipdDraftRow | null>(null);
  const [doc, setDoc] = useState<EipdValue>({ schema_version: 1 });
  const [baseline, setBaseline] = useState("");
  const [diagnostic, setDiagnostic] = useState<EipdDiagnostic | null>(null);
  const [busy, setBusy] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const [versionPending, setVersionPending] = useState(false);
  const [versionLock, setVersionLock] = useState(false);
  const running = useRef(false),
    alive = useRef(false),
    generation = useRef(0);
  const dirty = Boolean(row && JSON.stringify(doc) !== baseline);
  useWorkState(onWorkState, {
    loaded: !!row,
    loading: !row && busy,
    saving: !!row && busy,
    dirty: dirty || versionPending,
    saved: !!message,
    error: !!error,
    uncertain,
  });
  useEffect(() => {
    onDirty?.(dirty || busy || uncertain || versionPending);
  }, [dirty, busy, uncertain, versionPending, onDirty]);
  useEffect(() => {
    let active = true;
    alive.current = true;
    setRow(null);
    setError("");
    setBusy(true);
    (async () => {
      try {
        const scope = { organizationId, treatmentId, token: await token() };
        const loaded = await eipdDraftApi.load(scope, assessmentId);
        if (
          loaded.id !== assessmentId ||
          loaded.organization_id !== organizationId ||
          loaded.treatment_id !== treatmentId ||
          !Object.hasOwn(loaded, "eipd_resolution_assessment")
        )
          throw new Error("Scope incompatible");
        const editable = editableEipd(loaded.eipd_resolution_assessment);
        if (active) {
          setRow(loaded);
          onLoaded?.(loaded);
          setDoc(editable);
          setBaseline(JSON.stringify(editable));
        }
      } catch {
        if (active)
          setError(
            "No se pudo cargar un documento EIPD válido. Revisa sesión y permisos; no se habilita el guardado."
          );
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => {
      active = false;
      alive.current = false;
    };
  }, [organizationId, treatmentId, assessmentId, token, onLoaded]);
  useEffect(() => {
    let active = true;
    const request = ++generation.current;
    setDiagnostic(null);
    (async () => {
      try {
        const value = await eipdDraftApi.diagnostic(
          { organizationId, treatmentId, token: await token() },
          assessmentId
        );
        if (active && request === generation.current) setDiagnostic(value);
      } catch {
        /* La falta de diagnóstico no se interpreta como suficiencia. */
      }
    })();
    return () => {
      active = false;
    };
  }, [organizationId, treatmentId, assessmentId, token, refreshVersion]);
  useEffect(() => {
    if (dirty) setMessage("");
  }, [dirty]);
  async function save(): Promise<boolean> {
    if (
      running.current ||
      busy ||
      uncertain ||
      versionLock ||
      readOnly ||
      row?.status !== "borrador"
    )
      return false;
    running.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    setDiagnostic(null);
    const request = ++generation.current;
    try {
      const scope = { organizationId, treatmentId, token: await token() };
      const saved = await eipdDraftApi.save(scope, assessmentId, doc);
      if (!alive.current) return true;
      const value = editableEipd(saved.eipd_resolution_assessment);
      setRow(saved);
      setDoc(value);
      setBaseline(JSON.stringify(value));
      setMessage("Borrador EIPD guardado en servidor. No constituye una evaluación aprobada.");
      onSaved?.(saved);
      try {
        const ready = await eipdDraftApi.diagnostic(scope, assessmentId);
        if (alive.current && request === generation.current) setDiagnostic(ready);
      } catch {
        if (alive.current)
          setError(
            "El borrador se guardó, pero el diagnóstico no está disponible. No se acredita preparación."
          );
      }
      return true;
    } catch (cause) {
      if (alive.current) {
        const unknown = !(cause instanceof ApiError) || cause.status >= 500 || cause.status === 408;
        setUncertain(unknown);
        setError(
          unknown
            ? "Resultado incierto del guardado EIPD. Conservamos los campos; consulta la EIPD guardada antes de reintentar."
            : `Guardado EIPD rechazado. ${cause.message} Conservamos los cambios para corregirlos.`
        );
      }
      return false;
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }
  const disabled = readOnly || row?.status !== "borrador" || busy || uncertain || versionLock;
  const hasBar = useHasSaveBar();
  useSectionSaver(
    "eipd:1-borrador",
    !readOnly && row?.status === "borrador"
      ? {
          dirty,
          busy,
          canSave: !disabled,
          reason: uncertain
            ? "El resultado del guardado anterior es incierto. Consulta la EIPD guardada antes de volver a guardar."
            : versionLock
              ? "Hay un registro de versión en curso. Espera a que termine."
              : undefined,
          save,
        }
      : null
  );
  const editingHelp = !row
    ? error
      ? "La consulta no está disponible; no se puede comprobar la edición."
      : "Espera la consulta del documento antes de editar."
    : readOnly
      ? "Tu rol permite consultar este documento, pero no editarlo ni guardarlo."
      : row?.status !== "borrador"
        ? "Este documento solo puede editarse mientras la evaluación está en borrador."
        : busy
          ? "Guardando el documento. Espera antes de continuar editando."
          : uncertain
            ? "El resultado del guardado es incierto. Conservamos tus campos; consulta el estado antes de volver a guardar."
            : "";
  const rootRef = useClearWhenHidden<HTMLElement>(() => setMessage(""));
  return (
    <section
      ref={rootRef}
      aria-label="Documento EIPD en borrador"
      aria-owns={ratingStep ? supportPanelId : undefined}
      className="space-y-4 rounded border p-4"
    >
      <h2 className="text-xl font-semibold">
        {externalNavigation ? eipdStepLabels[activeStep] : "Documentar EIPD"}
      </h2>
      {externalNavigation && (
        <p className="font-medium text-blue-900">
          Paso {activeStep + 1} de {eipdStepLabels.length} · Completar EIPD
        </p>
      )}
      <p>
        Este formulario documenta análisis y evidencias de prueba. Abrirlo no determina que una EIPD
        sea obligatoria. La confirmación y la activación permanecen bloqueadas.
      </p>
      {!dirty && (
        <p role="note">
          {row
            ? "Documento EIPD cargado del servidor. Los pendientes jurídicos no se resuelven al guardar."
            : error
              ? "Consulta del documento EIPD no disponible."
              : "Cargando documento EIPD…"}
        </p>
      )}
      {!externalNavigation && (
        <EipdSteps step={activeStep} onChange={changeStep} supportPanelId={supportPanelId} />
      )}
      {!row && error && <SaveFeedback error={error} />}
      {ratingStep && dirty && (
        <p className="rounded border border-amber-400 bg-amber-50 p-3">
          Guarda los cambios del documento desde su sección antes de guardar la valoración. Los
          campos se conservan al navegar.
        </p>
      )}
      <div hidden={ratingStep}>
        <EipdVersions
          organizationId={organizationId}
          treatmentId={treatmentId}
          assessmentId={assessmentId}
          token={token}
          canRegister={!readOnly && row?.status === "borrador" && !dirty && !busy && !uncertain}
          canCopy={!readOnly && row?.status === "borrador" && !busy && !uncertain}
          blockedReason={
            readOnly
              ? "Tu rol permite consultar versiones; no registrarlas."
              : row?.status !== "borrador"
                ? "La evaluación no está en borrador; solo se permite consultar versiones."
                : dirty
                  ? "Guarda los cambios del borrador antes de preparar el registro."
                  : uncertain
                    ? "Comprueba primero el resultado del guardado del borrador."
                    : undefined
          }
          sourceRevision={baseline + String(refreshVersion)}
          summary={activeStep !== eipdStepLabels.length - 1}
          onShowVersions={() => changeStep(eipdStepLabels.length - 1)}
          onPending={setVersionPending}
          onLock={setVersionLock}
          draftDirty={dirty}
          onCopy={(value) => {
            setDoc(value);
            setPreview(false);
            setMessage("");
          }}
          trailing={
            <>
              {!ratingStep && (
                <DocumentCapabilities
                  object={
                    row
                      ? `Borrador EIPD general · evaluación n.º ${row.version}`
                      : "Documento EIPD general sin consultar"
                  }
                  actions={[
                    {
                      action: "Editar y guardar borrador",
                      state: !row ? "pending" : disabled ? "blocked" : "available",
                      reason:
                        editingHelp ||
                        "Actualiza este documento; no crea una versión documental registrada.",
                    },
                    {
                      action: "Registrar revisión o decisión documental",
                      state: "available",
                      reason:
                        "Se hace sobre una versión ya registrada, en Versiones registradas. Esta pantalla solo edita el borrador.",
                    },
                    {
                      action: "Confirmar o activar EIPD",
                      state: "soon",
                      reason:
                        "Guardar el borrador o registrar una versión no confirma ni activa la EIPD.",
                    },
                  ]}
                />
              )}
              <section
                hidden={ratingStep}
                aria-label="Diagnóstico del documento EIPD"
                className="space-y-2 rounded border p-3"
              >
                <h3 className="font-semibold">Pendientes del contenido guardado</h3>
                {!diagnostic ? (
                  <p>Diagnóstico no disponible. No se presume que el documento esté preparado.</p>
                ) : (
                  <>
                    {!diagnostic.rat_context_current && (
                      <p>
                        El contexto RAT cambió o no puede verificarse. Revisa las diferencias antes
                        de continuar.
                      </p>
                    )}
                    <p>
                      {diagnostic.eipd_resolution
                        ? diagnostic.eipd_resolution.result === "completo"
                          ? "Campos documentales evaluados como completos; falta revisión jurídica y no habilita EIPD."
                          : "El documento conserva faltantes o requiere revisión."
                        : "No hay un diagnóstico general aplicable a este documento; revisa los requisitos específicos, incluido infancia cuando corresponda."}
                    </p>
                    {diagnostic.eipd_resolution && (
                      <EipdPendingContent
                        issues={diagnostic.eipd_resolution.issues}
                        saved={row?.eipd_resolution_assessment ?? {}}
                        onComplete={(root) => {
                          const target = eipdGroups.findIndex((group) => group.keys.includes(root));
                          if (target >= 0) changeStep(target);
                        }}
                      />
                    )}
                  </>
                )}
                <p>
                  Activación EIPD: bloqueada. Los niveles de la valoración son orientativos y
                  requieren revisión humana; no equivalen a aprobación jurídica.
                </p>
              </section>
            </>
          }
        >
          {row && (
            <form
              hidden={ratingStep}
              className="space-y-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
            >
              {editingHelp && (
                <p id={editingHelpId} className="rounded border bg-blue-50 p-3">
                  {editingHelp}
                </p>
              )}
              <fieldset
                disabled={disabled}
                aria-describedby={editingHelp ? editingHelpId : undefined}
                className="space-y-3"
              >
                <legend>
                  {readOnly || row?.status !== "borrador"
                    ? "Documento de consulta"
                    : "Documento editable"}{" "}
                  · evaluación n.º {row.version}
                </legend>
                <label className="block">
                  Referencia del documento EIPD
                  <input
                    aria-label="Referencia del documento EIPD"
                    aria-describedby={referenceHelpId}
                    className="block w-full rounded border p-2"
                    value={String(doc.document_reference ?? "")}
                    onChange={(e) =>
                      setDoc((value) => ({ ...value, document_reference: e.target.value || null }))
                    }
                  />
                </label>
                <p id={referenceHelpId} className="text-sm text-slate-700">
                  Referencia manual para reconocer el documento. Ejemplo ficticio:
                  SIMULADA-EIPD-001. No es el identificador ni la secuencia de versión del servidor;
                  no es obligatoria para guardar este borrador.
                </p>
                <label className="block">
                  {documentLabels.edition}
                  <input
                    aria-label={documentLabels.edition}
                    aria-describedby={editionHelpId}
                    className="block w-full rounded border p-2"
                    value={String(doc.document_version ?? "")}
                    onChange={(e) =>
                      setDoc((value) => ({ ...value, document_version: e.target.value || null }))
                    }
                  />
                </label>
                <p id={editionHelpId} className="text-sm">
                  {documentLabels.editionHelp}
                </p>
                <p className="text-sm">
                  {hasBar ? "Guardar" : "Guardar borrador EIPD"} actualiza este documento de la
                  evaluación seleccionada; no registra otra versión ni una revisión documental.
                </p>
                <EipdDocumentFields
                  value={doc}
                  onChange={(value) => {
                    setDoc(value);
                    setMessage("");
                  }}
                  guided
                  activeStep={activeStep}
                  valuation={valuation}
                />
                <label className="block">
                  Notas del borrador EIPD (opcional)
                  <textarea
                    aria-label="Notas del borrador EIPD (opcional)"
                    className="block w-full rounded border p-2"
                    value={String(doc.notes ?? "")}
                    onChange={(e) =>
                      setDoc((value) => ({ ...value, notes: e.target.value || null }))
                    }
                  />
                </label>
                <p className="text-sm text-slate-700">
                  {hasBar ? "Guardar" : "Guardar borrador EIPD"} conserva los campos de los siete
                  pasos en el servidor. Puedes guardar un análisis incompleto; consulta sus
                  pendientes en el diagnóstico.
                </p>
                <SaveFeedback
                  error={error}
                  message={message}
                  busy={busy}
                  dirty={dirty}
                  dirtyMessage="EIPD: cambios sin guardar; se conservan al navegar entre secciones y pestañas."
                />

                <button
                  type="button"
                  aria-expanded={preview}
                  className="rounded border px-4 py-2"
                  onClick={() => setPreview(!preview)}
                >
                  Ver vista previa EIPD
                </button>
                {!readOnly && row?.status === "borrador" && !hasBar && (
                  <button type="submit" className="rounded bg-blue-800 px-4 py-2 text-white">
                    {busy ? "Guardando EIPD…" : "Guardar borrador EIPD"}
                  </button>
                )}
              </fieldset>
              {preview && (
                <aside
                  className="space-y-2 rounded border border-blue-300 bg-blue-50 p-3"
                  aria-label="Vista previa del borrador EIPD"
                >
                  <p role="note">
                    {dirty
                      ? "Vista previa de tu borrador: incluye ediciones pendientes que aún no están guardadas en el servidor."
                      : "Vista previa del borrador cargado: no hay ediciones pendientes."}{" "}
                    Abrir esta vista no guarda ni registra una versión.
                  </p>
                  <EipdDocumentView
                    value={doc}
                    expanded
                    valuation={dirty ? null : valuation}
                    annexes={annexes}
                  />
                  <button
                    type="button"
                    className="rounded border border-blue-300 bg-blue-50 px-4 py-2"
                    onClick={() => {
                      setPreview(false);
                      document
                        .querySelector<HTMLInputElement>(
                          'input[aria-label="Referencia del documento EIPD"]'
                        )
                        ?.focus();
                    }}
                  >
                    Volver a editar borrador
                  </button>
                  <button
                    type="submit"
                    disabled={disabled}
                    className="rounded bg-blue-800 px-4 py-2 text-white"
                  >
                    Guardar borrador EIPD desde vista previa
                  </button>
                  <p>
                    Guardar actualiza el borrador. La revisión formal y cualquier decisión posterior
                    son acciones separadas.
                  </p>
                </aside>
              )}
            </form>
          )}
        </EipdVersions>
      </div>
    </section>
  );
}
