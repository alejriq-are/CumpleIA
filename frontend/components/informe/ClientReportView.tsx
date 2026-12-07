"use client";

// Informe para el cliente con los registros reales del expediente. Solo lectura: no guarda, no
// emite ni decide nada. Cada documento muestra su propio estado registrado (EIPD, Base y
// fundamento, Infancia) y nunca se afirma más de lo que hay.
import { globalDrivers, globalResidual, residualLevelLabels } from "@/lib/licitud/residual-check";
import { formatDateTime } from "@/lib/licitud/format-date";
import type {
  ClientReport,
  ReportDocument,
  ReportDocumentState,
  ReportPerson,
} from "@/lib/api/client-report";
import { Chip, Notice, Table, type Tone } from "@/components/navigation/MaquetaParts";

const level = (value?: string | null) =>
  value ? (residualLevelLabels[value] ?? value) : "Sin resolver";
const outcomeLabels: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  no_continuar: "No continuar",
  desfavorable: "Desfavorable",
  acepta: "Acepta",
  rechaza: "Rechaza",
};
const outcome = (value: string) => outcomeLabels[value] ?? value.replaceAll("_", " ");
const outcomeTone = (value: string): Tone =>
  ["favorable", "acepta"].includes(value)
    ? "ok"
    : ["no_continuar", "desfavorable", "rechaza"].includes(value)
      ? "bad"
      : "warn";
const kindMarks = { registro: "●", revision: "◆", decision: "■" } as const;

/** Nombre (si existe) y correo; si no hay ninguno, se dice. */
export function personLabel(person: ReportPerson | null | undefined): string {
  if (!person) return "Persona no identificada";
  if (person.name && person.email) return `${person.name} (${person.email})`;
  return person.name ?? person.email ?? "Persona no identificada";
}

/** Estado de un documento según lo registrado; nunca afirma más de lo que hay. */
export function documentState(doc: ReportDocument): { label: string; tone: Tone } {
  const states: Record<ReportDocumentState, () => { label: string; tone: Tone }> = {
    sin_version: () => ({ label: "Sin versión registrada", tone: "" }),
    version_registrada: () => ({ label: "Versión registrada, sin revisar", tone: "info" }),
    con_revision: () => ({
      label: `Revisión: ${outcome(doc.latest_review?.outcome ?? "sin dato").toLowerCase()}, falta decisión`,
      tone: outcomeTone(doc.latest_review?.outcome ?? ""),
    }),
    con_decision: () => ({
      label: `Decisión: ${outcome(doc.latest_decision?.outcome ?? "sin dato").toLowerCase()}`,
      tone: outcomeTone(doc.latest_decision?.outcome ?? ""),
    }),
  };
  return states[doc.state]();
}

function Documents({ report }: { report: ClientReport }) {
  return (
    <section aria-label="Estado por documento" className="space-y-2">
      <h3 className="text-lg font-bold">Estado por documento</h3>
      <ul className="space-y-1">
        {report.documents.map((doc) => {
          const state = documentState(doc);
          return (
            <li key={doc.key} data-document={doc.key} className="text-sm">
              <strong>{doc.label}:</strong> <Chip tone={state.tone}>{state.label}</Chip>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
function Versions({ report }: { report: ClientReport }) {
  const registered = report.documents.filter((d) => d.latest_version);
  const valuation = report.risk_section?.valuation;
  const eipd = report.documents.find((d) => d.key === "eipd");
  return (
    <section aria-label="Versiones que respalda este informe" className="space-y-2">
      <h3 className="text-lg font-bold">Versiones que respalda este informe</h3>
      {registered.length === 0 ? (
        <p className="text-sm">Aún no hay versiones registradas.</p>
      ) : (
        <Table
          label="Versiones registradas"
          head={["Documento", "Versión", "Registrada", "Por", "Última revisión", "Última decisión"]}
        >
          {registered.map((d) => (
            <tr key={d.key}>
              <td>{d.label}</td>
              <td>{d.latest_version?.version}</td>
              <td>{formatDateTime(d.latest_version?.at)}</td>
              <td>{personLabel(d.latest_version?.by)}</td>
              <td>
                {d.latest_review
                  ? `${outcome(d.latest_review.outcome)} (${formatDateTime(d.latest_review.at)})`
                  : "Sin registrar"}
              </td>
              <td>
                {d.latest_decision
                  ? `${outcome(d.latest_decision.outcome)} (${formatDateTime(d.latest_decision.at)})`
                  : "Sin registrar"}
              </td>
            </tr>
          ))}
        </Table>
      )}
      <ul className="space-y-1 text-sm">
        {valuation && (
          <li>
            Valoración de riesgos: revisión {valuation.revision}, guardada el{" "}
            {formatDateTime(valuation.saved_at)}.{" "}
            {valuation.current ? (
              <Chip tone="ok">Vigente</Chip>
            ) : (
              <Chip tone="warn">No vigente</Chip>
            )}
          </li>
        )}
        <li>
          Emitido el {formatDateTime(report.generated_at)} por {personLabel(report.generated_by)}.
        </li>
      </ul>
      {eipd?.draft_changes === "con_cambios" && (
        <Notice tone="warn" role="note">
          Incluye cambios del borrador posteriores a la última versión de la EIPD: esos cambios no
          están en ninguna versión registrada.
        </Notice>
      )}
      {eipd?.draft_changes === "no_comparable" && (
        <Notice tone="warn" role="note">
          No se pudo comparar el borrador de la EIPD con su última versión; no se afirma que
          coincidan.
        </Notice>
      )}
    </section>
  );
}
function RiskValues({ report }: { report: ClientReport }) {
  const section = report.risk_section;
  if (!section || section.risks.length === 0) return null;
  const value = { risks: section.risks };
  const global = globalResidual(value);
  const drivers = globalDrivers(value);
  const valuation = section.valuation;
  const byId = new Map(valuation?.risks.map((r) => [r.risk_id, r]));
  return (
    <section aria-label="Valores de riesgo" className="space-y-2">
      <h3 className="text-lg font-bold">Valores de riesgo</h3>
      <p className="text-sm text-slate-800">
        Origen: «Valoración» es lo guardado en Valorar riesgos
        {valuation ? ` (revisión ${valuation.revision})` : ""}; «Documento» es lo declarado en la
        EIPD.{" "}
        {valuation ? (
          valuation.current ? (
            <Chip tone="ok">Valoración vigente</Chip>
          ) : (
            <Chip tone="warn">Valoración no vigente</Chip>
          )
        ) : (
          <Chip>Sin valoración guardada</Chip>
        )}
      </p>
      <Table
        label="Valores de riesgo por riesgo"
        head={[
          "Riesgo",
          "Inherente (valoración)",
          "Previsto (valoración)",
          "Residual (valoración)",
          "Inherente (documento)",
          "Conclusión residual (documento)",
          "Seguimiento",
        ]}
      >
        {section.risks.map((r, i) => {
          const v = r.risk_id ? byId.get(r.risk_id) : undefined;
          return (
            <tr key={r.risk_id ?? `sin-id-${i}`}>
              <td>
                <strong>{r.risk_id ?? `Riesgo ${i + 1}`}</strong> {r.description ?? ""}
              </td>
              <td>{level(v?.inherent)}</td>
              <td>{level(v?.projected)}</td>
              <td>{level(v?.residual)}</td>
              <td>{r.inherent_level ? level(r.inherent_level) : "—"}</td>
              <td>{r.residual_level ? level(r.residual_level) : "Sin concluir"}</td>
              <td>{r.residual_follow_up ?? "—"}</td>
            </tr>
          );
        })}
      </Table>
      {global && (
        <p role="note" aria-label="Conclusión residual global" className="text-sm">
          <strong>Conclusión residual global: {level(global)}.</strong> Es el nivel más alto entre
          los riesgos ({drivers.map((d) => `${d.riskId}: ${d.reason}`).join("; ")}).
        </p>
      )}
    </section>
  );
}
function Measures({ report }: { report: ClientReport }) {
  const measures = report.risk_section?.measures ?? [];
  if (measures.length === 0) return null;
  return (
    <section aria-label="Medidas" className="space-y-2">
      <h3 className="text-lg font-bold">Medidas</h3>
      <Table label="Medidas del documento" head={["Medida", "Estado", "Riesgos que atiende"]}>
        {measures.map((m, i) => (
          <tr key={m.measure_id ?? `sin-id-${i}`}>
            <td>
              <strong>{m.measure_id ?? `Medida ${i + 1}`}</strong> {m.description ?? ""}
            </td>
            <td>{m.implemented ?? "—"}</td>
            <td>{m.risk_ids.join(", ") || "—"}</td>
          </tr>
        ))}
      </Table>
    </section>
  );
}
function Events({ report }: { report: ClientReport }) {
  return (
    <section aria-label="Registros del expediente" className="space-y-2">
      <h3 className="text-lg font-bold">Registros del expediente</h3>
      {report.events.length === 0 ? (
        <p className="text-sm">Todavía no hay versiones, revisiones ni decisiones registradas.</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {report.events.map((ev, i) => (
            <li key={`${ev.at}-${ev.document}-${i}`}>
              <span aria-hidden="true">{kindMarks[ev.kind]}</span> {formatDateTime(ev.at)} ·{" "}
              {ev.text} · {personLabel(ev.by)}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function ClientReportView({ report }: { report: ClientReport }) {
  const t = report.treatment;
  const sensitive = t.categories.some((c) => c.is_sensitive);
  return (
    <article aria-label={`Informe de ${t.name}`} className="space-y-5">
      <header className="space-y-1">
        <h3 className="text-xl font-bold">{t.name}</h3>
        <p className="text-sm text-slate-800">
          Activación: <Chip>No disponible en esta etapa</Chip>
        </p>
      </header>
      <Documents report={report} />
      <Versions report={report} />
      <section aria-label="Tratamiento" className="space-y-1">
        <h3 className="text-lg font-bold">Tratamiento</h3>
        <p className="text-sm">{t.purpose}</p>
        <p className="text-sm">
          Rol: {t.organization_role ?? "Sin registrar"} · Categorías:{" "}
          {t.categories.map((c) => c.name).join(", ") || "Sin registrar"}
          {sensitive ? " (incluye datos sensibles)" : ""} · Titulares:{" "}
          {t.subjects.join(", ") || "Sin registrar"}
        </p>
      </section>
      <section aria-label="Base de licitud" className="space-y-1">
        <h3 className="text-lg font-bold">Base de licitud</h3>
        <p className="text-sm">
          {report.basis.legal_basis ?? "Sin base registrada"} · Estado: {report.basis.status} ·
          Fundamento {report.basis.justification_present ? "escrito" : "sin escribir"}
        </p>
        {report.readiness.issues.length > 0 && (
          <p className="text-sm">
            Hay {report.readiness.issues.length} punto(s) por completar en la evaluación.
          </p>
        )}
      </section>
      <RiskValues report={report} />
      <Measures report={report} />
      <Events report={report} />
      <footer className="space-y-1 text-sm text-slate-800">
        <Notice tone="warn" role="note">
          Esto no acredita cumplimiento. Informe documental con datos no verificados, armado desde
          lo registrado; no es una opinión jurídica.
        </Notice>
        <p>
          {report.can_emit
            ? "Tienes la función de revisar o decidir en este expediente: puedes emitir este informe."
            : `No puedes emitir este informe: ${report.emit_blocked_reason ?? "falta la función de revisar o decidir"}. Puedes leerlo.`}
        </p>
      </footer>
    </article>
  );
}
