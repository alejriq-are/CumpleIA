"use client";
import { focusField } from "@/lib/licitud/field-focus";
import { issueLocation, type FieldLocation } from "./field-location";
import { useWorkState, type WorkReporter } from "@/components/navigation/work-unit-state";
import { useEffect, useRef, useState } from "react";
import { useHasSaveBar, useSectionSaver } from "@/components/navigation/section-savers";
import {
  licitudApi,
  legalBases,
  legalBasisHelp,
  type Assessment,
  type SavedBasisDiagnostics,
} from "@/lib/api/licitud";
import { SavedBasisDocumentView } from "./DossierDocumentView";
import { SaveFeedback } from "./SaveFeedback";
import { BaseHelpPanel } from "./BaseHelpPanel";
import { sessionToken } from "./LicitudWorkspace";
import { useClearWhenHidden } from "@/components/navigation/useClearWhenHidden";
import { liaFields } from "@/lib/licitud/lia-fields";
import { minorsNotice, ratIncludesMinors } from "@/lib/licitud/minors";
import {
  ConsentForm,
  LiaForm,
  consentQuestions,
  withRatPurpose,
  type LegalDocument,
} from "./LegalBasisForms";
export function LegalAssessmentEditor({
  organizationId,
  treatmentId,
  assessmentId,
  readOnly,
  token = sessionToken,
  onLoaded,
  onSaved,
  onDirty,
  onWorkState,
  onViewScope,
  annexes,
  onViewAnnexes,
}: {
  organizationId: string;
  treatmentId: string;
  assessmentId: string;
  readOnly: boolean;
  token?: () => Promise<string>;
  onLoaded?: (row: Assessment) => void;
  onSaved?: (row: Assessment) => void;
  onDirty?: (dirty: boolean) => void;
  onWorkState?: WorkReporter;
  onViewScope?: () => void;
  annexes?: { supports_document?: string | null }[] | null;
  onViewAnnexes?: () => void;
}) {
  const [row, setRow] = useState<Assessment | null>(null),
    [basis, setBasis] = useState(""),
    [justification, setJustification] = useState(""),
    [lia, setLia] = useState<LegalDocument | null>(null),
    [consent, setConsent] = useState<LegalDocument | null>(null),
    [consultation, setDiagnostic] = useState<SavedBasisDiagnostics | null>(null),
    [diagnosticError, setDiagnosticError] = useState(""),
    [checking, setChecking] = useState(false),
    [consultedBasis, setConsultedBasis] = useState(""),
    [ruleApplicability, setRuleApplicability] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const running = useRef(false);
  const queryGeneration = useRef(0);
  const [baseline, setBaseline] = useState("");
  const fingerprint = JSON.stringify([basis, justification, lia, consent]);
  const dirty = Boolean(row && baseline && fingerprint !== baseline);
  useWorkState(onWorkState, {
    loaded: !!row,
    loading: !row && !error,
    saving: busy,
    dirty,
    saved: !!message,
    error: !!error,
  });
  useEffect(() => {
    onDirty?.(dirty || busy);
  }, [dirty, busy, onDirty]);
  useEffect(() => {
    let active = true;
    queryGeneration.current += 1;
    setChecking(false);
    setDiagnosticError("");
    setRow(null);
    setError("");
    setMessage("");
    (async () => {
      try {
        const out = await licitudApi.get(
          { token: await token(), organizationId, treatmentId },
          assessmentId
        );
        if (active) {
          setRow(out);
          setBasis(out.legal_basis ?? "");
          setJustification(out.justification ?? "");
          setLia(out.lia_assessment ?? null);
          setConsent(out.consent_assessment ?? null);
          setDiagnostic(null);
          setConsultedBasis("");
          setBaseline(
            JSON.stringify([
              out.legal_basis ?? "",
              out.justification ?? "",
              out.lia_assessment ?? null,
              out.consent_assessment ?? null,
            ])
          );
          onLoaded?.(out);
          // Lectura silenciosa: la aplicabilidad de «No aplica» viene del RAT y no debe
          // exigir pulsar «Consultar diagnóstico guardado». Si falla, el botón sigue valiendo.
          setRuleApplicability({});
          try {
            const result = await licitudApi.basisDiagnostics(
              { token: await token(), organizationId, treatmentId },
              assessmentId
            );
            if (active)
              setRuleApplicability(
                Object.fromEntries(
                  (result.lia?.applicability ?? []).map((a) => [a.field, a.applicability])
                )
              );
          } catch {
            // sin efecto: se conserva el comportamiento por consulta manual
          }
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "No se pudo cargar la evaluación.");
      }
    })();
    return () => {
      active = false;
      queryGeneration.current += 1;
    };
  }, [organizationId, treatmentId, assessmentId, token, onLoaded]);
  const selectedConsent = basis === "consentimiento_art12";
  const diagnostic =
    consultation && consultedBasis === basis
      ? selectedConsent
        ? consultation.consent
        : consultation.lia
      : null;
  const savedDocument =
    consultation && consultedBasis === basis
      ? selectedConsent
        ? consultation.consent_document
        : consultation.lia_document
      : null;
  const currentDocument = selectedConsent ? consent : lia;
  const matchesConsultation = JSON.stringify(currentDocument) === JSON.stringify(savedDocument);
  const disabled = readOnly || row?.status !== "borrador" || busy;
  function save(e: React.FormEvent) {
    e.preventDefault();
    void saveNow();
  }
  async function saveNow(): Promise<boolean> {
    if (!row || disabled || running.current) return false;
    running.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const out = await licitudApi.save(
        { token: await token(), organizationId, treatmentId },
        assessmentId,
        {
          legal_basis: basis || null,
          justification: justification || null,
          // La descripción de la finalidad es la del RAT: no se escribe a mano.
          ...(basis === "interes_legitimo_art13d" && lia
            ? {
                lia_assessment: row.purpose_snapshot
                  ? withRatPurpose(lia, row.purpose_snapshot)
                  : lia,
              }
            : {}),
          ...(basis === "consentimiento_art12" && consent ? { consent_assessment: consent } : {}),
        }
      );
      setRow(out);
      if (basis === "interes_legitimo_art13d") setLia(out.lia_assessment ?? null);
      if (basis === "consentimiento_art12") setConsent(out.consent_assessment ?? null);
      setBaseline(
        JSON.stringify([
          out.legal_basis ?? "",
          out.justification ?? "",
          out.lia_assessment ?? null,
          out.consent_assessment ?? null,
        ])
      );
      setDiagnostic(null);
      setConsultedBasis("");
      onSaved?.(out);
      setMessage(
        "Borrador guardado. Los cambios se guardaron correctamente en el servidor. La evaluación continúa en borrador, pendiente de revisión jurídica."
      );
      return true;
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "No se pudo guardar.") +
          " Conservamos tus cambios en esta pestaña. Si la respuesta fue incierta, verifica el estado del servidor en otra pestaña antes de volver a guardar."
      );
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  const hasBar = useHasSaveBar();
  useSectionSaver(
    "base",
    !readOnly && row?.status === "borrador"
      ? { dirty, busy, canSave: !disabled, save: saveNow }
      : null
  );
  const rootRef = useClearWhenHidden<HTMLElement>(() => setMessage(""));
  return (
    <section ref={rootRef} className="space-y-4 rounded border p-4">
      <h2 className="text-xl font-semibold">Evaluación y fundamento</h2>
      {!row && error && <SaveFeedback error={error} />}
      {row ? (
        <form onSubmit={save} className="space-y-4">
          <p>
            {row.purpose_snapshot} — evaluación n.º {row.version} ({row.status})
          </p>
          <p>Contenido cargado del servidor. Guardar no equivale a aprobación jurídica.</p>
          <p>
            Prueba con datos ficticios. Esta pantalla guarda borradores; no confirma ni activa EIPD.
          </p>
          <section
            aria-label="Última base y fundamento consultados en el servidor"
            className="space-y-3 rounded border border-blue-200 bg-white p-4"
          >
            {dirty && (
              <p className="rounded border border-amber-300 bg-amber-50 p-3">
                Tienes cambios sin guardar. El resumen conserva lo consultado en el servidor; tus
                ediciones están en el formulario de abajo.
              </p>
            )}
            <details open={hasBar ? undefined : true} className="space-y-3">
              <summary className="cursor-pointer text-lg font-semibold">
                Última base y fundamento consultados en el servidor
              </summary>
              <p>
                Evaluación n.º {row.version} · {row.status}. Este resumen muestra lo cargado al
                abrir la evaluación o después de guardar en esta pestaña. No incluye ediciones
                pendientes ni se actualiza automáticamente con cambios de otras pestañas.
              </p>
              <dl className="space-y-2">
                <div>
                  <dt className="font-semibold">Base de licitud propuesta guardada</dt>
                  <dd>
                    {legalBases.find(([key]) => key === row.legal_basis)?.[1] ??
                      "Pendiente de definir"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold">Fundamento guardado</dt>
                  <dd className="whitespace-pre-wrap break-words">
                    {row.justification || "Sin fundamento registrado."}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold">Formularios conservados en esta evaluación</dt>
                  <dd>
                    Consentimiento:{" "}
                    {row.consent_assessment ? "Guardado" : "Sin formulario guardado"}.
                  </dd>
                  <dd>LIA: {row.lia_assessment ? "Guardado" : "Sin formulario guardado"}.</dd>
                </div>
              </dl>
              <p className="text-sm">
                Guardar una base propuesta y su fundamento no aprueba la evaluación.
              </p>
            </details>
          </section>
          <label className="block">
            Base de licitud propuesta
            <select
              className="block w-full rounded border p-2"
              disabled={disabled}
              aria-label="Base de licitud propuesta"
              aria-describedby="legal-basis-help"
              value={basis}
              onChange={(e) => {
                setBasis(e.target.value);
                setMessage("");
              }}
            >
              <option value="">Pendiente de definir</option>
              {legalBases.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <p id="legal-basis-help" className="text-sm" aria-live="polite">
            {legalBasisHelp[basis] ?? "Revisa la base propuesta y su fundamento antes de guardar."}
          </p>
          <BaseHelpPanel basis={basis} />
          {(() => {
            const notice = minorsNotice(basis, row.rat_context_snapshot);
            if (!notice) return null;
            return (
              <p
                role="note"
                aria-label="Aviso sobre datos de menores"
                className={
                  notice.tone === "warning"
                    ? "rounded border border-amber-300 bg-amber-50 p-3 text-sm"
                    : "rounded border border-blue-200 bg-blue-50 p-3 text-sm"
                }
              >
                {notice.text}
              </p>
            );
          })()}
          {(basis === "interes_legitimo_art13d" || basis === "consentimiento_art12") && (
            <p className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">
              {basis === "consentimiento_art12"
                ? "Seleccionar Consentimiento y guardar el formulario registra tu análisis. No acredita por sí solo un consentimiento válido ni implica que la evaluación esté aprobada."
                : "Seleccionar una base y guardar el formulario registra tu análisis. No implica que la evaluación esté aprobada."}
            </p>
          )}
          <label className="block">
            Fundamento
            <textarea
              className="block w-full rounded border p-2"
              disabled={disabled}
              aria-label="Fundamento"
              value={justification}
              onChange={(e) => {
                setJustification(e.target.value);
                setMessage("");
              }}
            />
          </label>
          <p>
            Guardar actualiza la base y su formulario activo. Los cambios de un formulario inactivo
            se conservan en esta pestaña: vuelve a seleccionarlo y guarda para persistirlos.
          </p>
          {basis === "interes_legitimo_art13d" && (
            <LiaForm
              value={lia ?? { schema_version: 1 }}
              applicability={
                diagnostic
                  ? Object.fromEntries(
                      (diagnostic?.applicability ?? []).map((a) => [a.field, a.applicability])
                    )
                  : ruleApplicability
              }
              disabled={disabled}
              purpose={row?.purpose_snapshot || undefined}
              onViewScope={onViewScope}
              annexes={annexes}
              onViewAnnexes={onViewAnnexes}
              onChange={(v) => {
                setLia(v);
                setMessage("");
              }}
            />
          )}
          {basis === "consentimiento_art12" && (
            <ConsentForm
              value={consent ?? { schema_version: 1 }}
              disabled={disabled}
              includesMinors={ratIncludesMinors(row.rat_context_snapshot)}
              annexes={annexes}
              onViewAnnexes={onViewAnnexes}
              onChange={(v) => {
                setConsent(v);
                setMessage("");
              }}
            />
          )}
          {(basis === "consentimiento_art12" || basis === "interes_legitimo_art13d") && (
            <section
              className="space-y-3 rounded border bg-blue-50 p-4"
              aria-label="Diagnóstico del formulario guardado"
            >
              <h3 className="font-semibold">Diagnóstico del formulario guardado</h3>
              <p>
                Consulta lo guardado en el servidor. No analiza las ediciones pendientes ni guarda
                el formulario. Un resultado documental completo no constituye aprobación jurídica.
              </p>
              <button
                type="button"
                disabled={busy || checking}
                className="rounded border border-blue-400 bg-white p-2 disabled:opacity-50"
                onClick={async () => {
                  const generation = ++queryGeneration.current;
                  setChecking(true);
                  setDiagnosticError("");
                  try {
                    const result = await licitudApi.basisDiagnostics(
                      { token: await token(), organizationId, treatmentId },
                      assessmentId
                    );
                    if (generation !== queryGeneration.current) return;
                    setDiagnostic(result);
                    setConsultedBasis(basis);
                  } catch (e) {
                    if (generation !== queryGeneration.current) return;
                    setDiagnostic(null);
                    setDiagnosticError(
                      e instanceof Error ? e.message : "No se pudo consultar el diagnóstico."
                    );
                  } finally {
                    if (generation === queryGeneration.current) setChecking(false);
                  }
                }}
              >
                {checking ? "Consultando…" : "Consultar diagnóstico guardado"}
              </button>
              {dirty && (
                <p>
                  Hay cambios pendientes. Puedes consultar lo guardado sin perderlos; no se incluyen
                  en el diagnóstico hasta que guardes el formulario correspondiente.
                </p>
              )}
              {diagnosticError && (
                <p role="alert">
                  No se pudo consultar el diagnóstico. {diagnosticError} El resultado de guardado no
                  cambia.
                </p>
              )}
              {diagnostic && (
                <div role="status">
                  <p className="font-semibold">
                    {selectedConsent ? "Consentimiento" : "LIA"}: diagnóstico del contenido guardado
                  </p>
                  <p>Finalidad guardada en esta evaluación: {consultation?.purpose_snapshot}</p>
                  {!selectedConsent && (
                    <p>
                      El diagnóstico LIA utiliza la finalidad y los datos asociados a esta
                      evaluación. Si modificaste el inventario RAT después, esos cambios solo se
                      incluyen cuando actualizas el alcance de esta evaluación desde Alcance del
                      RAT.
                    </p>
                  )}
                  {consultation?.legal_basis !== basis && (
                    <p>
                      La base propuesta que está guardada como seleccionada es:{" "}
                      {legalBases.find(([key]) => key === consultation?.legal_basis)?.[1] ??
                        "Pendiente de definir"}
                      . Este formulario se conserva para consulta, pero consultarlo no cambia esa
                      selección ni aprueba la evaluación.
                    </p>
                  )}
                  {!matchesConsultation && (
                    <p className="rounded border border-amber-300 bg-amber-50 p-2">
                      Tu formulario difiere del contenido consultado. El diagnóstico corresponde
                      únicamente a las respuestas guardadas: guarda el borrador y vuelve a
                      consultarlo para actualizarlo. Puedes ver lo que se analizó más abajo.
                    </p>
                  )}
                  <p>
                    Estado documental:{" "}
                    {(
                      {
                        completo: "Completo",
                        incompleto: "Incompleto",
                        requiere_revision: "Requiere revisión",
                      } as Record<string, string>
                    )[diagnostic.result] ?? diagnostic.result}
                  </p>
                  <DiagnosticIssues
                    issues={diagnostic.issues}
                    kind={selectedConsent ? "consent" : "lia"}
                  />
                  {!matchesConsultation && (
                    <details className="rounded border bg-white p-3">
                      <summary>Ver las respuestas guardadas que se analizaron</summary>
                      {savedDocument ? (
                        <SavedBasisDocumentView
                          value={{
                            purpose_snapshot: consultation?.purpose_snapshot,
                            legal_basis: basis,
                            ...(selectedConsent
                              ? { consent_assessment: savedDocument }
                              : { lia_assessment: savedDocument }),
                          }}
                        />
                      ) : (
                        <p>No hay formulario guardado para esta base.</p>
                      )}
                    </details>
                  )}
                </div>
              )}
            </section>
          )}
          <SaveFeedback
            error={error}
            message={message}
            busy={busy}
            dirty={dirty}
            dirtyMessage="Cambios sin guardar. Se conservan al cambiar de pestaña; guarda antes de preparar un documento."
          />
          {row.status !== "borrador" || readOnly ? (
            <p>Consulta de solo lectura.</p>
          ) : (
            !hasBar && (
              <button
                className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
                disabled={busy}
              >
                {busy ? "Guardando…" : "Guardar borrador"}
              </button>
            )
          )}
        </form>
      ) : (
        !error && <p role="status">Cargando evaluación…</p>
      )}
    </section>
  );
}

const issueMessages: Record<string, string> = {
  campo_obligatorio: "Falta completar este campo",
  tipo_evidencia_vacio: "Falta identificar el tipo de evidencia",
  respuesta_no_aplicable: "Revisar la respuesta conservada: este campo no aplica",
  respuesta_revision: "Respuesta que requiere revisión",
  finalidad_distinta: "La finalidad difiere del alcance de la evaluación",
  medida_incompleta: "Completa la medida y el impacto que mitiga",
  decision_revision: "La conclusión requiere revisión",
  conclusion_incoherente:
    "La conclusión «se cumplen» no es coherente con las respuestas: revisa las preguntas omitidas, pendientes o desfavorables",
  pregunta_omitida: "Falta responder",
  respuesta_pendiente: "Pendiente de analizar",
  respuesta_desfavorable: "Respuesta que requiere revisión",
  no_aplica_invalido: "No aplica requiere revisión",
  aplicabilidad_sin_resolver: "Falta determinar la aplicabilidad",
  expediente_ausente: "No hay formulario guardado",
};

const issueText = (code: string) =>
  issueMessages[code] ?? "Revisar este antecedente y su fundamento";

/** Hallazgos del diagnóstico por sección y pregunta, con enlace a la pregunta del formulario. */
function DiagnosticIssues({
  issues,
  kind,
}: {
  issues: { field: string; code: string }[];
  kind: "consent" | "lia";
}) {
  const located = issues
    .map((issue) => ({ issue, loc: issueLocation(kind, issue.field) }))
    .filter((item): item is { issue: { field: string; code: string }; loc: FieldLocation } =>
      Boolean(item.loc)
    )
    .sort((x, y) => x.loc.code.localeCompare(y.loc.code));
  const general = issues.filter((issue) => !issueLocation(kind, issue.field));
  const sections = [...new Set(located.map((item) => item.loc.section))];
  return (
    <div className="space-y-2">
      {sections.map((section) => (
        <section key={section} aria-label={`Hallazgos de ${section}`}>
          <h5 className="font-semibold">{section}</h5>
          <ul className="list-disc pl-5">
            {located
              .filter((item) => item.loc.section === section)
              .map(({ issue, loc }, i) => (
                <li key={i}>
                  {loc.code} · {loc.label}: {issueText(issue.code)}{" "}
                  <button
                    type="button"
                    className="rounded border border-blue-400 px-2 py-0.5 text-sm text-blue-800 underline"
                    onClick={() => focusField(loc.code)}
                  >
                    Ir a {loc.code}
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {general.length > 0 && (
        <ul className="list-disc pl-5">
          {general.map((issue, i) => (
            <li key={i}>
              {issue.field === "consent_assessment"
                ? "Formulario de consentimiento"
                : "Antecedente del formulario"}
              : {issueText(issue.code)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
