// Descarga del informe para el cliente como un solo archivo HTML autónomo: estilos dentro del
// archivo, sin scripts, sin imágenes ni cargas externas (una política de contenido lo impide),
// con el mismo contenido que la pantalla. Todo texto se escapa. No registra la emisión: la huella
// identifica el contenido del informe, no deja constancia de quién lo emitió.
import { globalDrivers, globalResidual } from "@/lib/licitud/residual-check";
import { formatDateTime } from "@/lib/licitud/format-date";
import type { ClientReport } from "@/lib/api/client-report";
import {
  basisSummary,
  documentState,
  hasFollowUp,
  kindMarks,
  level,
  measureState,
  outcome,
  pendingPoints,
  personLabel,
  type Tone,
} from "./report-labels";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
const e = escapeHtml;
const chip = (text: string, tone: Tone = "") =>
  `<span class="chip ${tone ? `chip-${tone}` : ""}">${e(text)}</span>`;
const table = (label: string, head: string[], rows: string[][]) =>
  `<table aria-label="${e(label)}"><thead><tr>${head
    .map((h) => `<th scope="col">${e(h)}</th>`)
    .join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
const outcomeCell = (o: { outcome: string; at: string } | null) =>
  o ? `${e(outcome(o.outcome))} (${e(formatDateTime(o.at))})` : "Sin registrar";

const css = `
body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;background:#fff}
main{max-width:60rem;margin:0 auto;padding:1.5rem}
h1{font-size:1.6rem;margin:.2rem 0}h2{font-size:1.2rem;margin:1.6rem 0 .5rem}
table{border-collapse:collapse;width:100%;font-size:.9rem;margin:.4rem 0}
th,td{border:1px solid #cbd5e1;padding:.4rem .5rem;text-align:left;vertical-align:top}th{background:#f1f5f9}
.banner{border:2px solid #d97706;background:#fffbeb;color:#451a03;padding:.6rem .8rem;font-weight:600;margin-bottom:1rem}
.note{border:1px solid #d97706;background:#fffbeb;color:#451a03;padding:.6rem .8rem;margin:.6rem 0}
.chip{display:inline-block;border:1px solid #94a3b8;background:#f1f5f9;border-radius:.25rem;padding:0 .4rem;font-weight:600}
.chip-ok{border-color:#15803d;background:#f0fdf4;color:#14532d}
.chip-warn{border-color:#d97706;background:#fffbeb;color:#451a03}
.chip-bad{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}
.chip-info{border-color:#1d4ed8;background:#eff6ff;color:#172554}
ul,ol{padding-left:1.2rem}.small{font-size:.85rem;color:#334155}
footer{margin-top:2rem;border-top:1px solid #cbd5e1;padding-top:.8rem}
@media print{.banner,.note{break-inside:avoid}}
`;

function documentsSection(r: ClientReport) {
  const items = r.documents
    .map((d) => {
      const s = documentState(d);
      return `<li><strong>${e(d.label)}:</strong> ${chip(s.label, s.tone)}</li>`;
    })
    .join("");
  return `<section aria-label="Estado por documento"><h2>Estado por documento</h2><ul>${items}</ul></section>`;
}
function versionsSection(r: ClientReport) {
  const registered = r.documents.filter((d) => d.latest_version);
  const valuation = r.risk_section?.valuation;
  const eipd = r.documents.find((d) => d.key === "eipd");
  const parts = [`<h2>Versiones que respalda este informe</h2>`];
  parts.push(
    registered.length === 0
      ? `<p>Aún no hay versiones registradas.</p>`
      : table(
          "Versiones registradas",
          ["Documento", "Versión", "Registrada", "Por", "Última revisión", "Última decisión"],
          registered.map((d) => [
            e(d.label),
            e(d.latest_version?.version),
            e(formatDateTime(d.latest_version?.at)),
            e(personLabel(d.latest_version?.by)),
            outcomeCell(d.latest_review),
            outcomeCell(d.latest_decision),
          ])
        )
  );
  const lines: string[] = [];
  if (valuation)
    lines.push(
      `Valoración de riesgos: revisión ${e(valuation.revision)}, guardada el ${e(
        formatDateTime(valuation.saved_at)
      )}. ${valuation.current ? chip("Vigente", "ok") : chip("No vigente", "warn")}`
    );
  lines.push(
    `Generado el ${e(formatDateTime(r.generated_at))} por ${e(personLabel(r.generated_by))}.`
  );
  parts.push(`<ul>${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`);
  if (eipd?.draft_changes === "con_cambios")
    parts.push(
      `<div class="note">Incluye cambios del borrador posteriores a la última versión de la EIPD: esos cambios no están en ninguna versión registrada.</div>`
    );
  if (eipd?.draft_changes === "no_comparable")
    parts.push(
      `<div class="note">No se pudo comparar el borrador de la EIPD con su última versión; no se afirma que coincidan.</div>`
    );
  return `<section aria-label="Versiones que respalda este informe">${parts.join("")}</section>`;
}
function treatmentSection(r: ClientReport) {
  const t = r.treatment;
  const sensitive = t.categories.some((c) => c.is_sensitive);
  return `<section aria-label="Tratamiento"><h2>Tratamiento</h2><p>${e(t.purpose)}</p><p>Rol: ${e(
    t.organization_role ?? "Sin registrar"
  )} · Categorías: ${e(t.categories.map((c) => c.name).join(", ") || "Sin registrar")}${
    sensitive ? " (incluye datos sensibles)" : ""
  } · Titulares: ${e(t.subjects.join(", ") || "Sin registrar")}</p></section>`;
}
function basisSection(r: ClientReport) {
  const pending = r.readiness.issues.length;
  return `<section aria-label="Base de licitud"><h2>Base de licitud</h2><p>${e(basisSummary(r.basis))}</p>${pending > 0 ? `<p>${e(pendingPoints(pending))}</p>` : ""}</section>`;
}
function risksSection(r: ClientReport) {
  const section = r.risk_section;
  if (!section || section.risks.length === 0) return "";
  const value = { risks: section.risks };
  const global = globalResidual(value);
  const drivers = globalDrivers(value);
  const valuation = section.valuation;
  const byId = new Map(valuation?.risks.map((x) => [x.risk_id, x]));
  const origin = `Origen: «Valoración» es lo guardado en Valorar riesgos${
    valuation ? ` (revisión ${e(valuation.revision)})` : ""
  }; «Documento» es lo declarado en la EIPD. ${
    valuation
      ? valuation.current
        ? chip("Valoración vigente", "ok")
        : chip("Valoración no vigente", "warn")
      : chip("Sin valoración guardada")
  }`;
  const withFollowUp = hasFollowUp(section.risks);
  const rows = section.risks.map((risk, i) => {
    const v = risk.risk_id ? byId.get(risk.risk_id) : undefined;
    return [
      `<strong>${e(risk.risk_id ?? `Riesgo ${i + 1}`)}</strong> ${e(risk.description ?? "")}`,
      e(level(v?.inherent)),
      e(level(v?.projected)),
      e(level(v?.residual)),
      risk.inherent_level ? e(level(risk.inherent_level)) : "—",
      risk.residual_level ? e(level(risk.residual_level)) : "Sin concluir",
      ...(withFollowUp ? [e(risk.residual_follow_up ?? "—")] : []),
    ];
  });
  const globalLine = global
    ? `<p><strong>Conclusión residual global: ${e(level(global))}.</strong> Es el nivel más alto entre los riesgos (${e(
        drivers.map((d) => `${d.riskId}: ${d.reason}`).join("; ")
      )}).</p>`
    : "";
  return `<section aria-label="Valores de riesgo"><h2>Valores de riesgo</h2><p class="small">${origin}</p>${table(
    "Valores de riesgo por riesgo",
    [
      "Riesgo",
      "Inherente (valoración)",
      "Previsto (valoración)",
      "Residual (valoración)",
      "Inherente (documento)",
      "Conclusión residual (documento)",
      ...(withFollowUp ? ["Seguimiento"] : []),
    ],
    rows
  )}${globalLine}</section>`;
}
function measuresSection(r: ClientReport) {
  const measures = r.risk_section?.measures ?? [];
  if (measures.length === 0) return "";
  return `<section aria-label="Medidas"><h2>Medidas</h2>${table(
    "Medidas del documento",
    ["Medida", "Estado", "Riesgos que atiende"],
    measures.map((m, i) => [
      `<strong>${e(m.measure_id ?? `Medida ${i + 1}`)}</strong> ${e(m.description ?? "")}`,
      e(measureState(m.implemented)),
      e(m.risk_ids.join(", ") || "—"),
    ])
  )}</section>`;
}
function eventsSection(r: ClientReport) {
  const body =
    r.events.length === 0
      ? `<p>Todavía no hay versiones, revisiones ni decisiones registradas.</p>`
      : `<ol>${r.events
          .map(
            (ev) =>
              `<li>${kindMarks[ev.kind]} ${e(formatDateTime(ev.at))} · ${e(ev.text)} · ${e(
                personLabel(ev.by)
              )}</li>`
          )
          .join("")}</ol>`;
  return `<section aria-label="Registros del expediente"><h2>Registros del expediente</h2>${body}</section>`;
}

/** Huella SHA-256 (hex) del contenido del informe tal como lo entregó el servidor. */
export async function reportDigest(report: ClientReport): Promise<string | null> {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(report));
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

export function buildReportHtml(report: ClientReport, digest: string | null): string {
  const name = report.treatment.name;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(`Informe para el cliente · ${name}`)}</title>
<style>${css}</style>
</head>
<body>
<main>
<div class="banner" role="note">Datos no verificados · Esto no acredita cumplimiento</div>
<h1>Informe para el cliente</h1>
<p><strong>${e(name)}</strong> · Activación: ${chip("No disponible en esta etapa")}</p>
${report.organization_name ? `<p>Organización: ${e(report.organization_name)}</p>` : ""}
${documentsSection(report)}
${versionsSection(report)}
${treatmentSection(report)}
${basisSection(report)}
${risksSection(report)}
${measuresSection(report)}
${eventsSection(report)}
<footer>
<div class="note" role="note">Esto no acredita cumplimiento. Informe documental con datos no verificados, armado desde lo registrado; no es una opinión jurídica.</div>
<p class="small">${
    digest
      ? `Huella del contenido (SHA-256): <code>${e(digest)}</code>. Identifica el contenido de este informe; no registra su emisión.`
      : "Huella del contenido no disponible en este navegador. Este informe no registra su emisión."
  }</p>
</footer>
</main>
</body>
</html>
`;
}

/** Nombre de archivo seguro: tratamiento, expediente y fecha. */
export function reportFileName(report: ClientReport): string {
  const full = report.treatment.name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Hasta 40 caracteres, cortando en el límite de una palabra (nunca a mitad de una).
  const cut = full.slice(0, 41).lastIndexOf("-");
  const slug =
    (full.length <= 40 ? full : cut > 0 ? full.slice(0, cut) : full.slice(0, 40)) || "expediente";
  return `informe-${slug}-${report.assessment_id.slice(0, 8)}-${report.generated_at.slice(0, 10)}.html`;
}
