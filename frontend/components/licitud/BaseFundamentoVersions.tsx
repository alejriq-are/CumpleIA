"use client";
import { VersionPicker } from "./VersionPicker";
import {
  FooterAction,
  footerButtonClass as footerButton,
} from "@/components/navigation/FooterActions";
import { useFictionDeclaration } from "@/components/navigation/FictionDeclaration";
import { formatDateTime } from "@/lib/licitud/format-date";
import { PersonName } from "@/components/organizacion/PersonName";

import { VersionJourney } from "./VersionJourney";
import { notifyVersionsChanged, versionsChangedEvent } from "@/lib/licitud/version-journey";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api/client";
import type { Annex } from "@/lib/api/assessment-support";
import type { VersionScope } from "@/lib/api/eipd-versions";
import { SavedBasisDocumentView, ValueView } from "./DossierDocumentView";
import { BaseFundamentoRequirements } from "./BaseFundamentoRequirements";
import { EipdVersionDecisions } from "./EipdVersionDecisions";
import { BaseFundamentoReviews } from "./BaseFundamentoReviews";
import { documentDisclosureClass, documentNavigationButtonClass as button } from "./document-focus";
import {
  baseVersionPath,
  OperationFeedback,
  RequestRecovery,
  useBaseOperation,
  useBasePending,
  useBaseRequest,
} from "./BaseFundamentoOperation";
import type {
  BaseMaterial,
  Requirement,
  BasePreview,
  BaseVersion,
  BaseVersionItem,
} from "./BaseFundamentoVersionTypes";

type ScopeProps = {
  scope: () => Promise<VersionScope>;
  onPending: (value: boolean) => void;
};
type RegisterRequest = {
  request_id: string;
  data_kind: "ficticios";
  expected_source_hash: string;
  expected_latest_version: number;
  reason: string;
  annex_ids: string[];
};

function matchesMaterial(value: BaseMaterial | undefined, scope: VersionScope) {
  return (
    value?.document_type === "base_fundamento" &&
    value.saved_assessment?.organization_id === scope.organizationId &&
    value.saved_assessment?.treatment_id === scope.treatmentId &&
    value.saved_assessment?.id === scope.assessmentId &&
    Array.isArray(value.diagnostic?.findings) &&
    Array.isArray(value.diagnostic.criteria) &&
    Array.isArray(value.diagnostic.coverage_pending) &&
    Array.isArray(value.annexes)
  );
}

function BaseMaterialView({
  material,
  requirements,
}: {
  material: BaseMaterial;
  requirements: Requirement[];
}) {
  const primary = material.primary_form;
  const standard = primary?.kind === "consent_assessment" || primary?.kind === "lia_assessment";
  return (
    <div className="space-y-3">
      <section aria-label="Diagnóstico documental conservado" className="space-y-2">
        <h4 className="font-semibold">Diagnóstico documental conservado</h4>
        <BaseFundamentoRequirements material={material} requirements={requirements} />
        {material.diagnostic.coverage_pending.length > 0 && (
          <p>Cobertura pendiente del piloto: {material.diagnostic.coverage_pending.join(", ")}.</p>
        )}
      </section>
      <SavedBasisDocumentView
        value={{
          ...material.saved_assessment,
          ...material.alternatives,
          ...(standard && primary ? { [primary.kind]: primary.content } : {}),
        }}
      />
      {primary && !standard && (
        <details>
          <summary className={documentDisclosureClass}>Consultar formulario principal</summary>
          <ValueView value={primary.content} />
        </details>
      )}
      <details>
        <summary className={documentDisclosureClass}>Consultar alcance RAT conservado</summary>
        <ValueView value={material.saved_assessment.rat_context_snapshot} />
      </details>
      {material.annexes.length > 0 && (
        <section aria-label="Respaldos seleccionados">
          <h4 className="font-semibold">Respaldos seleccionados</h4>
          <ul className="list-disc break-words pl-5">
            {material.annexes.map((a) => (
              <li key={a.id}>
                {a.reference} · versión {a.version} · revisión {a.revision} · SHA-256 {a.sha256}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function BaseFundamentoRegister({
  scope,
  onPending,
  blocked,
  annexes,
  savedRevision,
}: ScopeProps & {
  blocked: boolean;
  annexes: Annex[];
  savedRevision: number;
}) {
  const [preview, setPreview] = useState<{ value: BasePreview; revision: number } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [declared, setDeclared, fictionShared] = useFictionDeclaration();
  const [reviewed, setReviewed] = useState(false);
  const [registered, setRegistered] = useState<BaseVersion | null>(null);
  const op = useBaseOperation();
  const { busy, run, setNotice } = op;
  const request = useBaseRequest<RegisterRequest, BaseVersion>(
    scope,
    (s) => ({ post: baseVersionPath(s), receipt: baseVersionPath(s) + "/requests/" }),
    (value, body) => {
      const saved = preview?.value.bundle.saved_assessment;
      if (
        !saved ||
        value?.request_id !== body.request_id ||
        value.source_hash !== body.expected_source_hash ||
        value.version !== body.expected_latest_version + 1 ||
        value.reason !== body.reason ||
        value.assessment_id !== saved.id ||
        value.organization_id !== saved.organization_id ||
        value.treatment_id !== saved.treatment_id ||
        value.bundle?.document_type !== "base_fundamento"
      ) {
        throw new Error("Respuesta incompatible. Consulta el resultado de la solicitud.");
      }
      setRegistered(value);
      notifyVersionsChanged("base", value.assessment_id);
      setReason("");
      setDeclared(false);
      setReviewed(false);
      setSelected([]);
      setPreview(null);
      setNotice(`Versión de Base y fundamento ${value.version} registrada en el servidor.`);
    },
    () => {
      setPreview(null);
      setReviewed(false);
    }
  );
  const dirty = !!reason.trim() || (declared && !fictionShared) || reviewed || selected.length > 0;
  useBasePending(busy || dirty || !!request.pending, onPending);
  const validPreview = preview && (preview.revision === savedRevision || request.pending);
  async function prepare() {
    const s = await scope();
    const query = new URLSearchParams(selected.map((id) => ["annex_ids", id]));
    const value = await apiFetch<BasePreview>(
      baseVersionPath(s) + "/preview" + (query.size ? "?" + query : ""),
      {
        ...s,
        cache: "no-store",
      }
    );
    if (
      !matchesMaterial(value?.bundle, s) ||
      typeof value.source_hash !== "string" ||
      !Number.isSafeInteger(value.latest_version) ||
      !Array.isArray(value.favorable_requirements)
    ) {
      throw new Error("Vista previa incompatible. Vuelve a consultar.");
    }
    setPreview({ value, revision: savedRevision });
    setReviewed(false);
  }

  return (
    <section
      aria-label="Registrar versión de Base y fundamento"
      className="space-y-3 rounded border p-4"
    >
      <h3 className="font-semibold">Registrar versión de Base y fundamento</h3>
      <p>
        Guarda el borrador antes de preparar la versión. Puedes conservar una propuesta incompleta o
        pendiente de definir.
      </p>
      {blocked && <p>Guarda los cambios de la evaluación y los anexos antes de registrar.</p>}
      {annexes.length > 0 && (
        <fieldset className="space-y-2" disabled={busy || !!request.pending}>
          <legend>Respaldos guardados que se incorporarán</legend>
          {annexes.map((a) => (
            <label key={a.id} className="block break-words">
              <input
                type="checkbox"
                checked={selected.includes(a.id)}
                onChange={(e) => {
                  setSelected((ids) =>
                    e.target.checked ? [...ids, a.id] : ids.filter((id) => id !== a.id)
                  );
                  setPreview(null);
                  setReviewed(false);
                }}
              />{" "}
              {a.reference} · versión {a.version} · {a.filename}
            </label>
          ))}
        </fieldset>
      )}
      <button
        type="button"
        className={button}
        disabled={busy || blocked || !!request.pending}
        onClick={() => void run(prepare)}
      >
        Preparar registro de Base y fundamento
      </button>
      <OperationFeedback error={op.error} notice={op.notice} />
      {registered && (
        <p>
          Consulta la versión {registered.version} en Versiones registradas → Evaluación de licitud
          guardada.
        </p>
      )}
      {preview && !validPreview && (
        <p>El borrador guardado cambió. Prepara una vista previa nueva.</p>
      )}
      {validPreview && preview && (
        <form
          id="base-fundamento-register-form"
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (blocked || busy || request.pending || !reason.trim() || !declared || !reviewed)
              return;
            const body: RegisterRequest = {
              request_id: crypto.randomUUID(),
              data_kind: "ficticios",
              expected_source_hash: preview.value.source_hash,
              expected_latest_version: preview.value.latest_version,
              reason: reason.trim(),
              annex_ids: selected,
            };
            void run(() => request.send(body));
          }}
        >
          <details open>
            <summary className={documentDisclosureClass}>
              Vista previa del contenido guardado
            </summary>
            <p>Próxima versión prevista {preview.value.latest_version + 1}.</p>
            <BaseMaterialView
              material={preview.value.bundle}
              requirements={preview.value.favorable_requirements}
            />
          </details>
          <fieldset disabled={busy || !!request.pending} className="min-w-0 space-y-2">
            <label className="block">
              Motivo del registro
              <textarea
                className="block w-full rounded border p-2"
                required
                maxLength={4000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {!fictionShared && (
              <label className="block">
                <input
                  type="checkbox"
                  required
                  checked={declared}
                  onChange={(e) => setDeclared(e.target.checked)}
                />{" "}
                Declaro datos ficticios para esta versión
              </label>
            )}
            <label className="block">
              <input
                type="checkbox"
                required
                checked={reviewed}
                onChange={(e) => setReviewed(e.target.checked)}
              />{" "}
              Revisé el contenido guardado y sus pendientes
            </label>
            <FooterAction
              formId="base-fundamento-register-form"
              className={button}
              barClassName={footerButton}
              disabled={
                busy || !!request.pending || blocked || !reason.trim() || !declared || !reviewed
              }
            >
              Registrar versión documental de Base y fundamento
            </FooterAction>
          </fieldset>
        </form>
      )}
      {dirty && !request.pending && (
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={() => {
            setSelected([]);
            setReason("");
            setDeclared(false);
            setReviewed(false);
            setPreview(null);
          }}
        >
          Descartar preparación del registro
        </button>
      )}
      {request.pending && (
        <RequestRecovery
          busy={busy}
          missing={request.missing}
          recover={() => void run(request.recover)}
          retry={() => {
            const body = request.pending;
            if (body && !blocked) void run(() => request.send(body));
          }}
        />
      )}
    </section>
  );
}

export function BaseFundamentoHistory({
  scope,
  onPending,
  savedEvaluation,
  openLatest = false,
}: ScopeProps & { savedEvaluation?: ReactNode; openLatest?: boolean }) {
  const [items, setItems] = useState<BaseVersionItem[] | null>(null);
  const [detail, setDetail] = useState<BaseVersion | null>(null);
  // Paso de la versión que se está viendo: Registro, Revisión o Decisión.
  const [tab, setTab] = useState<"registro" | "revision" | "decision" | "confirmacion">("registro");
  const [reviewPending, setReviewPending] = useState(false);
  const [decisionPending, setDecisionPending] = useState(false);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const op = useBaseOperation();
  const { busy, run } = op;
  useBasePending(busy || reviewPending || decisionPending, onPending);

  async function history(): Promise<BaseVersionItem[]> {
    const s = await scope();
    const value = await apiFetch<BaseVersionItem[]>(baseVersionPath(s), {
      ...s,
      cache: "no-store",
    });
    if (!Array.isArray(value)) throw new Error("No se pudo verificar la lista de versiones.");
    const list = [...value].reverse();
    setItems(list);
    return list;
  }
  async function open(item: BaseVersionItem, focus = true) {
    const s = await scope();
    const value = await apiFetch<BaseVersion>(baseVersionPath(s) + "/" + item.id, {
      ...s,
      cache: "no-store",
    });
    if (
      value?.id !== item.id ||
      value.version !== item.version ||
      !matchesMaterial(value.bundle, s) ||
      !Array.isArray(value.favorable_requirements)
    ) {
      throw new Error("No se pudo verificar la versión solicitada.");
    }
    setDetail(value);
    setTab("registro");
    if (focus) requestAnimationFrame(() => detailHeading.current?.focus());
  }
  // Si se registra una versión mientras esta lista ya está cargada (o abierta en su última
  // versión), se vuelve a consultar sola; si nunca se consultó, sigue el botón «Consultar».
  const reloadOnRegister = useRef<() => void>(() => undefined);
  reloadOnRegister.current = () => {
    if (!items && !openLatest) return;
    void run(async () => {
      const list = await history();
      if (openLatest && list[0]) await open(list[0], false);
    });
  };
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ kind?: string; assessmentId?: string }>).detail;
      if (detail?.kind !== "base") return;
      void scope().then((s) => {
        if (detail.assessmentId === s.assessmentId) reloadOnRegister.current();
      });
    };
    window.addEventListener(versionsChangedEvent, listener);
    return () => window.removeEventListener(versionsChangedEvent, listener);
    // `scope` se recrea en cada dibujo; el oyente usa siempre la versión más reciente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!openLatest || autoOpened.current) return;
    autoOpened.current = true;
    void run(async () => {
      const list = await history();
      if (list[0]) await open(list[0], false);
    });
    // Solo la primera carga: `run`, `history` y `open` se recrean en cada dibujo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openLatest]);
  return (
    <section
      aria-label="Versiones de Base y fundamento"
      className="space-y-3 rounded border border-blue-300 bg-blue-50 p-4"
    >
      <h4 className="font-semibold">Versiones de Base y fundamento</h4>
      <p>
        Consulta la versión exacta antes de revisar. Cada versión conserva su propio diagnóstico y
        su historial.
      </p>
      <button
        ref={historyButton}
        type="button"
        className={button}
        disabled={busy || reviewPending || decisionPending}
        onClick={() => void run(async () => void (await history()))}
      >
        {items
          ? "Actualizar lista de versiones de Base y fundamento"
          : "Consultar versiones de Base y fundamento"}
      </button>
      <OperationFeedback error={op.error} notice={op.notice} />
      {(reviewPending || decisionPending) && (
        <p>
          Termina o descarta los campos pendientes de revisión, decisión o facultad antes de cambiar
          de versión.
        </p>
      )}
      {items?.length === 0 && <p>Todavía no hay versiones registradas de Base y fundamento.</p>}
      {openLatest && items && items.length > 0 && detail && (
        <VersionPicker
          label="Versiones de Base y fundamento registradas"
          versions={items}
          currentId={detail.id}
          disabled={busy || reviewPending || decisionPending}
          buttonLabel={(n) => `Consultar versión de Base y fundamento ${n}`}
          onOpen={(v) => {
            const item = items.find((i) => i.id === v.id);
            if (item) void run(() => open(item, false));
          }}
        />
      )}
      {items && !detail && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="space-y-2 rounded border bg-white p-2">
              <p>
                Versión {item.version} · {formatDateTime(item.created_at)} · {item.reason}
              </p>
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => void run(() => open(item))}
              >
                Consultar versión de Base y fundamento {item.version}
              </button>
            </li>
          ))}
        </ul>
      )}
      {detail && (
        <article className="space-y-3 rounded border bg-white p-3">
          {!openLatest && (
            <button
              type="button"
              className={button}
              disabled={busy || reviewPending || decisionPending}
              onClick={() => {
                setDetail(null);
                historyButton.current?.focus();
              }}
            >
              Volver a versiones de Base y fundamento
            </button>
          )}
          <h4 id="version-registro" tabIndex={-1} ref={detailHeading} className="font-semibold">
            Versión de Base y fundamento {detail.version} consultada
          </h4>
          <p>
            {detail.reason} · Fecha de registro (hora de Chile): {formatDateTime(detail.created_at)}
          </p>
          <p className="break-words">
            Registrada por:{" "}
            <PersonName organizationId={detail.organization_id} id={detail.created_by} />
          </p>
          <VersionJourney
            kind="base"
            versionId={detail.id}
            registeredAt={detail.created_at}
            scope={scope}
            targets={{
              registro: "version-registro-panel",
              revision: "version-revision",
              decision: "version-decision",
            }}
            selected={tab}
            onSelect={setTab}
          />
          <div
            id="version-registro-panel"
            role="tabpanel"
            aria-labelledby="journey-tab-registro"
            tabIndex={-1}
            hidden={tab !== "registro"}
          >
            <h5 className="font-semibold">Evaluación de licitud de la versión {detail.version}</h5>
            <p className="py-2">
              Contenido y diagnóstico conservados en la versión {detail.version}.
            </p>
            <BaseMaterialView
              material={detail.bundle}
              requirements={detail.favorable_requirements}
            />
          </div>
          <div
            id="version-revision"
            role="tabpanel"
            aria-labelledby="journey-tab-revision"
            tabIndex={-1}
            hidden={tab !== "revision"}
          >
            <BaseFundamentoReviews
              key={`review-${detail.id}`}
              version={detail}
              scope={scope}
              onPending={setReviewPending}
            />
          </div>
          <div
            id="version-decision"
            role="tabpanel"
            aria-labelledby="journey-tab-decision"
            tabIndex={-1}
            hidden={tab !== "decision"}
          >
            <EipdVersionDecisions
              key={`decision-${detail.id}`}
              version={detail}
              scope={scope}
              onLock={setDecisionPending}
              documentPath="base-fundamento-versions"
              documentLabel={`Versión de Base y fundamento ${detail.version}`}
              initiallyOpen
            />
          </div>
        </article>
      )}
      {!detail && savedEvaluation}
    </section>
  );
}
