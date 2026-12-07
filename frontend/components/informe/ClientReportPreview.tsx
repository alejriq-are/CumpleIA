"use client";

// Maqueta del informe para el cliente (organización y consultor). Solo lectura: no guarda, no
// emite, no exporta ni usa IA. Muestra, con datos ficticios, cómo se vería un informe armado por
// reglas a partir de los registros del expediente, con los valores de riesgo y su origen.
import { useId, useState } from "react";
import { globalDrivers, globalResidual, residualLevelLabels } from "@/lib/licitud/residual-check";
import { reportFiles, type ReportFile, type ReportRisk } from "@/lib/maqueta/informe-data";
import {
  Chip,
  MaquetaRibbon,
  Notice,
  PreviewHeading,
  Table,
  chooserClass,
  previewDate,
  shortHash,
  type Tone,
} from "@/components/navigation/MaquetaParts";

const level = (value?: string | null) =>
  value ? (residualLevelLabels[value] ?? value) : "Sin resolver";
const reviewLabels = {
  favorable: ["Favorable", "ok"],
  requiere_cambios: ["Requiere cambios", "warn"],
  no_continuar: ["No continuar", "bad"],
} as const;
const decisionLabels = {
  acepta: ["Acepta", "ok"],
  requiere_cambios: ["Requiere cambios", "warn"],
  rechaza: ["Rechaza", "bad"],
} as const;
const kindMarks = { registro: "●", revision: "◆", decision: "■" } as const;

/** Estado del expediente según lo registrado; nunca afirma más de lo que hay. */
export function fileState(file: ReportFile): { key: string; label: string; tone: Tone } {
  const e = file.eipd;
  if (e.state === "sin_documento") return { key: "preparacion", label: "En preparación", tone: "" };
  if (e.decision === "acepta")
    return { key: "aceptado", label: "Aceptado por la organización", tone: "ok" };
  if (e.decision || e.review === "requiere_cambios" || e.review === "no_continuar")
    return { key: "cambios", label: "Con cambios pedidos", tone: "warn" };
  if (e.review === "favorable")
    return { key: "revisado", label: "Revisado, falta decisión", tone: "info" };
  return { key: "registrado", label: "Versión registrada, sin revisar", tone: "info" };
}
function documentValue(risks: ReportRisk[]) {
  return {
    risks: risks.map((r) => ({
      risk_id: r.id,
      inherent_level: r.document.inherent,
      residual_level: r.document.residual,
    })),
  };
}
function summaryLines(file: ReportFile): string[] {
  const e = file.eipd;
  const lines = [
    `${file.treatment.replace("[FICTICIO] ", "")}: base de licitud «${file.basis}» (${file.basisStatus.toLowerCase()}).`,
  ];
  if (e.state === "sin_documento") {
    lines.push("Aún no hay un documento EIPD registrado.");
    return lines;
  }
  lines.push(
    `Documento EIPD con versión ${e.version} registrada${e.review ? `; revisión: ${reviewLabels[e.review][0].toLowerCase()}` : "; sin revisión registrada"}${e.decision ? `; decisión: ${decisionLabels[e.decision][0].toLowerCase()}` : "; sin decisión registrada"}.`
  );
  const global = globalResidual(documentValue(e.risks));
  if (global) lines.push(`Conclusión residual global del documento: ${level(global)}.`);
  if (e.valuationCurrent === false)
    lines.push("La valoración de riesgos guardada no está vigente respecto del documento.");
  if (file.pending.length) lines.push(`Hay ${file.pending.length} pendiente(s) por resolver.`);
  return lines;
}

function Summary({ file }: { file: ReportFile }) {
  return (
    <section aria-label="Resumen ejecutivo" className="space-y-2">
      <h3 className="text-lg font-bold">Resumen ejecutivo</h3>
      <ul className="list-disc space-y-1 pl-5">
        {summaryLines(file).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <Notice role="note">
        Resumen armado por reglas a partir de los registros, sin IA. Cuando exista la redacción con
        IA irá aquí, marcada «Generado con IA» y revisada por una persona antes de emitirse.
      </Notice>
    </section>
  );
}
function Versions({ file }: { file: ReportFile }) {
  const e = file.eipd;
  const last = (kind: "revision" | "decision") =>
    [...file.events].reverse().find((ev) => ev.kind === kind);
  const review = last("revision");
  const decision = last("decision");
  return (
    <section aria-label="Versiones que respalda este informe" className="space-y-2">
      <h3 className="text-lg font-bold">Versiones que respalda este informe</h3>
      {file.versions.length === 0 ? (
        <p className="text-sm">Aún no hay versiones registradas.</p>
      ) : (
        <Table label="Versiones registradas" head={["Documento", "Versión", "Registrada", "Por"]}>
          {file.versions.map((v) => (
            <tr key={v.document}>
              <td>{v.document}</td>
              <td>{v.version}</td>
              <td>{previewDate(v.at)}</td>
              <td>{v.by}</td>
            </tr>
          ))}
        </Table>
      )}
      <ul className="space-y-1 text-sm">
        {e.valuationRevision !== undefined && (
          <li>
            Valoración de riesgos: revisión {e.valuationRevision}, guardada el{" "}
            {previewDate(file.valuationSavedAt)}.{" "}
            {e.valuationCurrent ? (
              <Chip tone="ok">Vigente</Chip>
            ) : (
              <Chip tone="warn">No vigente</Chip>
            )}
          </li>
        )}
        <li>
          Última revisión: {review ? `${review.text} (${previewDate(review.at)})` : "sin registrar"}
          .
        </li>
        <li>
          Última decisión:{" "}
          {decision ? `${decision.text} (${previewDate(decision.at)})` : "sin registrar"}.
        </li>
        <li>
          Emitido el {previewDate(file.generatedAt)} por {file.emittedBy}.
        </li>
      </ul>
      {file.draftAfterVersion !== undefined && (
        <Notice tone="warn" role="note">
          Incluye cambios del borrador posteriores a la versión {file.draftAfterVersion} de la EIPD:
          esos cambios no están en ninguna versión registrada.
        </Notice>
      )}
    </section>
  );
}
function RiskValues({ file }: { file: ReportFile }) {
  const e = file.eipd;
  if (!e.risks.length) return null;
  const global = globalResidual(documentValue(e.risks));
  const drivers = globalDrivers(documentValue(e.risks));
  return (
    <section aria-label="Valores de riesgo" className="space-y-2">
      <h3 className="text-lg font-bold">Valores de riesgo</h3>
      <p className="text-sm text-slate-800">
        Origen: «Valoración» es lo guardado en Valorar riesgos (revisión {e.valuationRevision});
        «Documento» es lo declarado en la EIPD.{" "}
        {e.valuationCurrent ? (
          <Chip tone="ok">Valoración vigente</Chip>
        ) : (
          <Chip tone="warn">Valoración no vigente</Chip>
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
        {e.risks.map((r) => (
          <tr key={r.id}>
            <td>
              <strong>{r.id}</strong> {r.description.replace("[FICTICIA] ", "")}
            </td>
            <td>{level(r.valuation.inherent)}</td>
            <td>{level(r.valuation.projected)}</td>
            <td>{level(r.valuation.residual)}</td>
            <td>{r.document.inherent ? level(r.document.inherent) : "—"}</td>
            <td>{r.document.residual ? level(r.document.residual) : "Sin concluir"}</td>
            <td>{r.document.followUp ?? "—"}</td>
          </tr>
        ))}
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
function Timeline({ file }: { file: ReportFile }) {
  return (
    <section aria-label="Registros del expediente" className="space-y-2">
      <h3 className="text-lg font-bold">Registros del expediente</h3>
      {file.events.length === 0 ? (
        <p className="text-sm">Todavía no hay versiones, revisiones ni decisiones registradas.</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {[...file.events].reverse().map((ev) => (
            <li key={ev.at + ev.text}>
              <span aria-hidden="true">{kindMarks[ev.kind]}</span> {previewDate(ev.at)} · {ev.text}{" "}
              · {ev.by}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
function Report({ file }: { file: ReportFile }) {
  const state = fileState(file);
  return (
    <article aria-label={`Informe de ${file.treatment}`} className="space-y-5">
      <header className="space-y-1">
        <h2 className="text-xl font-bold">{file.treatment}</h2>
        <p className="text-sm text-slate-800">
          Estado: <Chip tone={state.tone}>{state.label}</Chip> · Activación:{" "}
          <Chip>No disponible en esta etapa</Chip>
        </p>
      </header>
      <Summary file={file} />
      <Versions file={file} />
      <section aria-label="Tratamiento" className="space-y-1">
        <h3 className="text-lg font-bold">Tratamiento</h3>
        <p className="text-sm">{file.purpose}</p>
        <p className="text-sm">
          Rol: {file.role} · Categorías: {file.categories.join(", ")}
          {file.sensitive ? " (incluye datos sensibles)" : ""} · Titulares:{" "}
          {file.subjects.join(", ")}
        </p>
      </section>
      <section aria-label="Base de licitud" className="space-y-1">
        <h3 className="text-lg font-bold">Base de licitud: lo completado</h3>
        <p className="text-sm">
          {file.basis} · {file.basisStatus}
        </p>
        <ul className="space-y-1 text-sm">
          {file.basisCompleted.map((c) => (
            <li key={c.label}>
              <span aria-hidden="true">{c.done ? "✓" : "○"}</span> {c.label}
              <span className="sr-only">{c.done ? " (completado)" : " (pendiente)"}</span>
            </li>
          ))}
        </ul>
      </section>
      <RiskValues file={file} />
      {file.eipd.measures.length > 0 && (
        <section aria-label="Medidas" className="space-y-2">
          <h3 className="text-lg font-bold">Medidas</h3>
          <Table label="Medidas del documento" head={["Medida", "Estado", "Riesgos que atiende"]}>
            {file.eipd.measures.map((m) => (
              <tr key={m.id}>
                <td>
                  <strong>{m.id}</strong> {m.description.replace("[FICTICIA] ", "")}
                </td>
                <td>{m.status}</td>
                <td>{m.risks.join(", ")}</td>
              </tr>
            ))}
          </Table>
        </section>
      )}
      <Timeline file={file} />
      {file.pending.length > 0 && (
        <section aria-label="Pendientes" className="space-y-1">
          <h3 className="text-lg font-bold">Pendientes</h3>
          <ul className="list-disc pl-5 text-sm">
            {file.pending.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      )}
      <footer className="space-y-1 text-sm text-slate-800">
        <Notice tone="warn" role="note">
          Esto no acredita cumplimiento. Informe documental con datos ficticios, armado desde lo
          registrado; no es una opinión jurídica.
        </Notice>
        <p>Huella del expediente {shortHash(file.hash)}</p>
      </footer>
    </article>
  );
}

const filters = [
  { key: "todos", label: "Todos" },
  { key: "aceptado", label: "Aceptados" },
  { key: "revisado", label: "Revisados" },
  { key: "cambios", label: "Con cambios pedidos" },
  { key: "registrado", label: "Registrados" },
  { key: "preparacion", label: "En preparación" },
];
export function ClientReportPreview() {
  const group = useId();
  const [filter, setFilter] = useState("todos");
  const [id, setId] = useState(reportFiles[0].id);
  const list = reportFiles.filter((f) => filter === "todos" || fileState(f).key === filter);
  const current = list.find((f) => f.id === id) ?? list[0];
  return (
    <div className="licitud-ui space-y-4">
      <PreviewHeading title="Informe para el cliente">
        Revisa el estado de los expedientes y abre el informe de cada uno. Lo leen la organización y
        su consultor.
      </PreviewHeading>
      <div role="group" aria-labelledby={group} className="flex flex-wrap gap-2">
        <span id={group} className="sr-only">
          Filtrar expedientes por estado
        </span>
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            className={chooserClass(filter === f.key)}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>
      <Table
        label="Expedientes"
        head={["Tratamiento", "Estado", "Base de licitud", "Versión EIPD", ""]}
      >
        {list.map((f) => {
          const s = fileState(f);
          return (
            <tr key={f.id}>
              <td>{f.treatment.replace("[FICTICIO] ", "")}</td>
              <td>
                <Chip tone={s.tone}>{s.label}</Chip>
              </td>
              <td>{f.basis}</td>
              <td>{f.eipd.version ?? "—"}</td>
              <td>
                <button
                  type="button"
                  className={chooserClass(current?.id === f.id)}
                  aria-label={`Abrir informe de ${f.treatment.replace("[FICTICIO] ", "")}`}
                  onClick={() => setId(f.id)}
                >
                  Abrir informe
                </button>
              </td>
            </tr>
          );
        })}
      </Table>
      {list.length === 0 && <p>No hay expedientes en este estado.</p>}
      {current && <Report file={current} />}
      <MaquetaRibbon />
    </div>
  );
}
