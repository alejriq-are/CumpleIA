"use client";

// Versiones registradas del RAT: fotos completas e inmutables de la actividad, con motivo. Se
// registran a mano (el historial automático de cambios está en otra sección).
import { useCallback, useEffect, useState } from "react";
import { VersionJourney } from "@/components/licitud/VersionJourney";
import { PersonName } from "@/components/organizacion/PersonName";
import { RatVersionDecisions } from "@/components/rat/RatVersionDecisions";
import { RatVersionReviews } from "@/components/rat/RatVersionReviews";
import type { JourneyStep } from "@/lib/licitud/version-journey";
import {
  api,
  type TreatmentVersionOut,
  type TreatmentVersionPreview,
  type TreatmentVersionSummary,
} from "@/lib/api/client";
import { sessionToken } from "@/lib/auth/session";
import { fieldLabels, itemLabel, show, statusLabels } from "./TreatmentHistorySection";

const sectionLabels: [string, string][] = [
  ["finalidades", "Finalidades"],
  ["categorias_datos", "Categorías de datos"],
  ["titulares_datos", "Titulares"],
  ["fuentes_datos", "Fuentes"],
  ["sistemas", "Sistemas"],
  ["proveedores", "Proveedores"],
  ["transferencias", "Transferencias internacionales"],
];
const detailLabels: Record<string, string> = {
  purpose: "Finalidad",
  is_primary: "Principal",
  category_name: "Categoría",
  category_code: "Código",
  is_sensitive: "Dato sensible",
  includes_children: "Incluye niños",
  includes_adolescents: "Incluye adolescentes",
  is_vulnerable_group: "Grupo vulnerable",
  source_type: "Tipo de fuente",
  description: "Descripción",
  is_public_source: "Fuente pública",
  nombre: "Nombre",
  name: "Nombre",
  provider: "Proveedor",
  hosting_location: "Lugar de alojamiento",
  hosting_country: "País de alojamiento",
  is_international: "Internacional",
  relationship_type: "Relación",
  has_data_access: "Accede a los datos",
  has_contract: "Tiene contrato",
  contract_reference: "Referencia del contrato",
  engagement_object: "Objeto del encargo",
  engagement_duration: "Duración",
  has_subprocessors: "Tiene subencargados",
  destination_country: "País de destino",
  recipient_name: "Destinatario",
  adequacy_status: "Adecuación",
  notes: "Notas",
};
const hiddenKeys = new Set(["vendor_id", "system_id", "sort_order"]);

const when = new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" });

function VersionSummaryView({
  organizationId,
  version,
}: {
  organizationId: string;
  version: TreatmentVersionOut;
}) {
  const b = version.bundle;
  return (
    <div className="space-y-3">
      <dl className="space-y-2">
        <div>
          <dt className="font-semibold">Registrada</dt>
          <dd>
            {when.format(new Date(version.created_at))} ·{" "}
            <PersonName organizationId={organizationId} id={version.created_by} />
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Motivo</dt>
          <dd className="whitespace-pre-wrap break-words">{version.reason}</dd>
        </div>
        <div>
          <dt className="font-semibold">Estado de la actividad</dt>
          <dd>{statusLabels[b.estado] ?? b.estado}</dd>
        </div>
        {sectionLabels.map(([key, label]) => (
          <div key={key}>
            <dt className="font-semibold">{label}</dt>
            <dd>
              {(b.secciones[key] ?? []).length === 0
                ? "Sin registros"
                : (b.secciones[key] ?? []).map(itemLabel).join("; ")}
            </dd>
          </div>
        ))}
      </dl>
      <details>
        <summary className="min-h-11 cursor-pointer rounded-md border border-blue-300 bg-blue-50 px-3 py-2 font-semibold text-blue-900">
          Ver documento completo de esta versión
        </summary>
        <div className="mt-3 space-y-4">
          <dl className="space-y-2">
            {Object.entries(fieldLabels).map(([key, label]) => (
              <div key={key}>
                <dt className="font-semibold">{label}</dt>
                <dd className="whitespace-pre-wrap break-words">{show(b.actividad[key])}</dd>
              </div>
            ))}
          </dl>
          {sectionLabels.map(([key, label]) => (
            <section key={key} aria-label={label}>
              <h4 className="font-semibold">{label}</h4>
              {(b.secciones[key] ?? []).length === 0 ? (
                <p>Sin registros</p>
              ) : (
                <ul className="space-y-2">
                  {(b.secciones[key] ?? []).map((item, index) => (
                    <li key={index} className="rounded border border-gray-200 p-2">
                      <dl className="space-y-1">
                        {Object.entries(item)
                          .filter(
                            ([k, v]) => !hiddenKeys.has(k) && v !== null && v !== "" && v !== false
                          )
                          .map(([k, v]) => (
                            <div key={k}>
                              <dt className="inline font-medium">
                                {detailLabels[k] ?? k.replaceAll("_", " ")}:
                              </dt>{" "}
                              <dd className="inline">{show(v)}</dd>
                            </div>
                          ))}
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}

export function TreatmentVersionsSection({
  organizationId,
  treatmentId,
  active,
  dirty,
  canRegister = true,
}: {
  organizationId: string;
  treatmentId: string;
  active: boolean;
  dirty: boolean;
  // Registrar una versión exige `register_document` (Editor, Administrador o Propietario). Quien
  // solo consulta ve las versiones, pero no el botón para registrar.
  canRegister?: boolean;
}) {
  const [versions, setVersions] = useState<TreatmentVersionSummary[] | null>(null);
  const [selected, setSelected] = useState<TreatmentVersionOut | null>(null);
  const [preview, setPreview] = useState<TreatmentVersionPreview | null>(null);
  const [reason, setReason] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // Paso de la versión que se está viendo y campos de revisión o decisión sin registrar.
  const [tab, setTab] = useState<Exclude<JourneyStep["key"], "confirmacion">>("registro");
  const [reviewPending, setReviewPending] = useState(false);
  const [decisionPending, setDecisionPending] = useState(false);
  const locked = reviewPending || decisionPending;
  // El RAT se revisa por actividad: no hay evaluación, por eso `assessmentId` va vacío.
  const scope = useCallback(
    async () => ({
      token: await sessionToken(),
      organizationId,
      treatmentId,
      assessmentId: "",
    }),
    [organizationId, treatmentId]
  );

  const load = useCallback(async () => {
    const token = await sessionToken();
    setVersions(await api.rat.treatmentVersions(token, organizationId, treatmentId));
  }, [organizationId, treatmentId]);

  useEffect(() => {
    if (!active) return;
    setError("");
    void load().catch(() => setError("No se pudieron cargar las versiones. Intenta de nuevo."));
  }, [active, load]);

  async function open(id: string) {
    setError("");
    try {
      const token = await sessionToken();
      setSelected(await api.rat.treatmentVersion(token, organizationId, treatmentId, id));
      setTab("registro");
    } catch {
      setError("No se pudo abrir la versión.");
    }
  }
  async function startRegistering() {
    setError("");
    setMessage("");
    try {
      const token = await sessionToken();
      setPreview(await api.rat.previewTreatmentVersion(token, organizationId, treatmentId));
    } catch {
      setError("No se pudo preparar el registro. Intenta de nuevo.");
    }
  }
  async function register() {
    if (!preview || busy || !reason.trim()) return;
    setBusy(true);
    setError("");
    try {
      const token = await sessionToken();
      const saved = await api.rat.registerTreatmentVersion(token, organizationId, treatmentId, {
        request_id: requestId,
        expected_source_hash: preview.source_hash,
        expected_latest_version: preview.latest_version,
        reason: reason.trim(),
      });
      setMessage(`Versión ${saved.version} registrada.`);
      setPreview(null);
      setReason("");
      setRequestId(crypto.randomUUID());
      setSelected(saved);
      setTab("registro");
      await load();
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "No se pudo registrar la versión. Consulta de nuevo e intenta otra vez."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Versiones registradas del RAT" className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Versiones registradas del RAT</h2>
      <p className="text-sm text-gray-600">
        Una versión es una copia fechada e inmutable de esta actividad, con el motivo del registro.
        La actividad sigue siendo editable; las versiones ya registradas no cambian.
      </p>
      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded border border-green-200 bg-green-50 p-3 text-green-800">
          {message}
        </p>
      )}

      {!canRegister ? (
        <p className="rounded border border-blue-200 bg-blue-50 p-3 text-sm">
          Registrar una versión requiere el rol Editor, Administrador o Propietario. Con tu rol
          puedes consultar las versiones registradas y su historial.
        </p>
      ) : !preview ? (
        <button
          type="button"
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          onClick={() => void startRegistering()}
        >
          Registrar nueva versión
        </button>
      ) : (
        <div className="space-y-3 rounded border border-blue-200 bg-blue-50 p-4">
          <h3 className="font-semibold">Registrar la versión {preview.latest_version + 1}</h3>
          <p className="text-sm">
            Se registra lo que está guardado ahora en la actividad.
            {dirty && " Tienes cambios sin guardar: no se incluirán hasta que los guardes."}
          </p>
          <label className="block font-medium">
            Motivo de la versión *
            <textarea
              className="mt-1 block w-full rounded border p-2 font-normal"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !reason.trim()}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              onClick={() => void register()}
            >
              {busy ? "Registrando…" : "Registrar versión"}
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg border border-gray-400 bg-white px-4 py-2 text-sm font-medium"
              onClick={() => setPreview(null)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {versions === null && !error && <p role="status">Cargando versiones…</p>}
      {versions && versions.length === 0 && <p>Aún no hay versiones registradas.</p>}
      {versions && versions.length > 0 && (
        <ul className="space-y-2" aria-label="Versiones del RAT">
          {[...versions].reverse().map((v) => (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={selected?.id === v.id}
                disabled={locked && selected?.id !== v.id}
                className={`w-full rounded border p-3 text-left disabled:opacity-50 ${
                  selected?.id === v.id ? "border-blue-700 bg-blue-50" : "border-gray-300 bg-white"
                }`}
                onClick={() => void open(v.id)}
              >
                <span className="font-semibold">Abrir versión {v.version}</span>
                <span className="block text-sm text-gray-600">
                  {when.format(new Date(v.created_at))} · {v.reason}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {locked && (
        <p>
          Termina o descarta los campos pendientes de revisión o decisión antes de cambiar de
          versión.
        </p>
      )}
      {selected && (
        <article
          aria-label={`Versión ${selected.version} del RAT`}
          className="space-y-3 rounded border border-gray-200 bg-white p-4"
        >
          <h3 className="text-base font-semibold">Versión {selected.version} consultada</h3>
          <VersionJourney
            kind="rat"
            versionId={selected.id}
            registeredAt={selected.created_at}
            scope={scope}
            targets={{
              registro: "rat-version-registro",
              revision: "rat-version-revision",
              decision: "rat-version-decision",
            }}
            selected={tab}
            onSelect={(key) => key !== "confirmacion" && setTab(key)}
          />
          <div
            id="rat-version-registro"
            role="tabpanel"
            aria-labelledby="journey-tab-registro"
            tabIndex={-1}
            hidden={tab !== "registro"}
          >
            <VersionSummaryView organizationId={organizationId} version={selected} />
          </div>
          <div
            id="rat-version-revision"
            role="tabpanel"
            aria-labelledby="journey-tab-revision"
            tabIndex={-1}
            hidden={tab !== "revision"}
          >
            <RatVersionReviews
              key={`review-${selected.id}`}
              versionId={selected.id}
              versionNumber={selected.version}
              scope={scope}
              onPending={setReviewPending}
            />
          </div>
          <div
            id="rat-version-decision"
            role="tabpanel"
            aria-labelledby="journey-tab-decision"
            tabIndex={-1}
            hidden={tab !== "decision"}
          >
            <RatVersionDecisions
              key={`decision-${selected.id}`}
              versionId={selected.id}
              versionNumber={selected.version}
              scope={scope}
              onPending={setDecisionPending}
            />
          </div>
        </article>
      )}
    </section>
  );
}
