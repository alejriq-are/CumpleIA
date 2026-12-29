// Informe de la autoevaluación (brechas y plan) como un solo archivo HTML autónomo: estilos dentro
// del archivo, sin scripts, sin imágenes ni cargas externas (una política de contenido lo impide).
// Se abre sin conexión y se imprime desde el navegador. Todo texto se escapa. No registra la
// emisión: la huella identifica el contenido, no deja constancia de quién lo emitió ni cuándo.
import type { CompleteResults, Gap, Risk } from "@/lib/api/autoevaluacion-completa";
import { AVISO_INDICE, COMPLETA } from "./textos";

export type CircuitEntry = {
  outcome: string;
  at: string;
  by: string | null;
  reason: string;
  reference: string;
};
export type CircuitMeta = { reviews: CircuitEntry[]; decisions: CircuitEntry[] };
const OUTCOME: Record<string, string> = {
  favorable: "Favorable",
  requiere_cambios: "Requiere cambios",
  desfavorable: "Desfavorable",
  acepta: "Acepta",
  rechaza: "Rechaza",
};
export type RegisteredMeta = {
  version: number;
  registeredAt: string;
  registeredBy: string | null;
  note: string | null;
  /** Revisión y decisión a la fecha de descarga: queda fuera de la huella de la versión. */
  circuit?: CircuitMeta;
};
export type ReportMeta = {
  organizationName: string | null;
  generatedAt: Date;
  /** Si es una versión registrada: número, fecha, persona y nota (la huella la entrega el servidor). */
  registered?: RegisteredMeta;
};

const RISK_LABEL: Record<Risk, string> = { alto: "Alto", medio: "Medio", bajo: "Bajo" };
const STATUS_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  hecha: "Hecha",
  descartada: "Descartada",
};
const ANSWER_LABEL: Record<string, string> = { no: "No", partial: "Parcial" };

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
const e = escapeHtml;

const dateLabel = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};
const row = (label: string, value: string) =>
  `<div class="row"><dt>${e(label)}</dt><dd>${value}</dd></div>`;
const lastChange = (c: Gap["last_change"]) =>
  c
    ? `${e(new Date(c.at).toLocaleDateString("es-CL"))}${c.by ? ` · ${e(c.by)}` : ""} · Motivo: ${e(c.reason)}`
    : "";

const css = `
body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;background:#fff}
main{max-width:60rem;margin:0 auto;padding:1.5rem}
h1{font-size:1.6rem;margin:.2rem 0}h2{font-size:1.2rem;margin:1.6rem 0 .5rem}
.banner{border:2px solid #d97706;background:#fffbeb;color:#451a03;padding:.6rem .8rem;font-weight:600;margin-bottom:1rem}
.note{border:1px solid #d97706;background:#fffbeb;color:#451a03;padding:.6rem .8rem;margin:.6rem 0}
.chip{display:inline-block;border:1px solid #94a3b8;background:#f1f5f9;border-radius:.25rem;padding:0 .4rem;font-weight:600}
.chip-alto{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}
.chip-medio{border-color:#d97706;background:#fffbeb;color:#451a03}
.chip-bajo{border-color:#1d4ed8;background:#eff6ff;color:#172554}
.gap{border:1px solid #cbd5e1;padding:.6rem .8rem;margin:.6rem 0;break-inside:avoid}
.gap h3{font-size:1rem;margin:.1rem 0 .3rem}
dl{margin:.3rem 0}.row{display:flex;gap:.5rem;margin:.1rem 0}dt{font-weight:600;min-width:10.5rem}dd{margin:0;flex:1}
ul{padding-left:1.2rem}.small{font-size:.85rem;color:#334155}
footer{margin-top:2rem;border-top:1px solid #cbd5e1;padding-top:.8rem}
@media print{.banner,.note{break-inside:avoid}main{padding:0}}
`;

function registeredBlock(r?: RegisteredMeta) {
  if (!r) return "";
  const when = new Date(r.registeredAt).toLocaleDateString("es-CL");
  return `<div class="note" role="note"><strong>Versión ${r.version}</strong> · registrada el ${e(when)}${
    r.registeredBy ? ` por ${e(r.registeredBy)}` : ""
  }${r.note ? `<br>Nota: ${e(r.note)}` : ""}<br><span class="small">Es una fotografía inalterable de lo declarado ese día; no cambia aunque la evaluación se siga trabajando.</span></div>`;
}

function circuitSection(meta: ReportMeta) {
  const c = meta.registered?.circuit;
  if (!c) return "";
  const rows = (title: string, entries: CircuitEntry[], empty: string) =>
    `<h3>${e(title)}</h3>${
      entries.length === 0
        ? `<p class="small">${e(empty)}</p>`
        : `<ul>${entries
            .map(
              (x) =>
                `<li><strong>${e(OUTCOME[x.outcome] ?? x.outcome)}</strong> · ${e(
                  new Date(x.at).toLocaleDateString("es-CL")
                )}${x.by ? ` · ${e(x.by)}` : ""}<br>Motivo: ${e(x.reason)} · Referencia: ${e(x.reference)}</li>`
            )
            .join("")}</ul>`
    }`;
  return `<section>
<h2>Revisión y decisión a la fecha de descarga</h2>
<p class="small">Estado al ${e(meta.generatedAt.toLocaleDateString("es-CL"))}. Este bloque no forma parte de la fotografía de la versión ni de su huella: los registros se agregan después. «Acepta» es la aceptación documental de la organización sobre esta versión exacta; no acredita cumplimiento ni licitud.</p>
${rows("Revisiones", c.reviews, "Sin revisión")}
${rows("Decisiones", c.decisions, "Sin decisión")}
</section>`;
}

function summarySection(r: CompleteResults) {
  const s = r.summary;
  const lines = [
    `<li><strong>${s.gaps_total} ${s.gaps_total === 1 ? "brecha" : "brechas"}</strong>: Alto ${s.gaps_by_risk.alto} · Medio ${s.gaps_by_risk.medio} · Bajo ${s.gaps_by_risk.bajo}</li>`,
    `<li>${s.opportunities_total} ${s.opportunities_total === 1 ? "oportunidad" : "oportunidades"} de mejora (voluntarias)</li>`,
    `<li>${s.pending_flags} supuestos pendientes de determinar y ${s.unanswered_applicable_questions} preguntas aplicables sin responder${
      s.pending_flags > 0 || s.unanswered_applicable_questions > 0
        ? ": pueden aparecer más brechas"
        : ""
    }</li>`,
    `<li>${
      s.declared_compliant_pending_check === 1
        ? "1 respuesta «Sí» pendiente de comprobar con su evidencia"
        : `${s.declared_compliant_pending_check} respuestas «Sí» pendientes de comprobar con su evidencia`
    }</li>`,
  ].join("");
  return `<section aria-label="Resumen"><h2>Resumen</h2><ul>${lines}</ul></section>`;
}

function gapBlock(g: Gap) {
  const plan = g.plan;
  const adjusted = g.risk !== g.base_risk;
  const rows = [
    row("Pregunta", e(g.question_id)),
    row("Artículo", e(g.article)),
    row(
      "Respuesta",
      `${e(ANSWER_LABEL[g.answer] ?? g.answer)}${g.note ? ` · Nota: ${e(g.note)}` : ""}`
    ),
    g.last_change ? row("Último cambio", lastChange(g.last_change)) : "",
    row("Acción sugerida", e(g.corrective_action)),
    row(
      "Riesgo",
      `${e(RISK_LABEL[g.risk])}${adjusted ? ` (ajustado; base: ${e(RISK_LABEL[g.base_risk])})` : ""}`
    ),
    adjusted && plan?.risk_reason ? row("Motivo del riesgo", e(plan.risk_reason)) : "",
    row("Fecha recomendada", e(dateLabel(g.recommended_due))),
    row("Fecha acordada", plan?.agreed_due ? e(dateLabel(plan.agreed_due)) : "Sin acordar"),
    plan?.agreed_due_reason ? row("Motivo de la fecha", e(plan.agreed_due_reason)) : "",
    row("Responsable", plan?.owner ? e(plan.owner) : "Sin asignar"),
    row("Estado", e(STATUS_LABEL[plan?.status ?? "pendiente"])),
    plan?.status === "descartada" && plan.status_reason
      ? row("Motivo de descarte", e(plan.status_reason))
      : "",
    row("Respaldo", plan?.evidence_ref ? e(plan.evidence_ref) : "Sin referencia"),
  ].join("");
  return `<article class="gap"><h3><span class="chip chip-${e(g.risk)}">${e(RISK_LABEL[g.risk])}</span> ${e(g.text)}</h3><dl>${rows}</dl></article>`;
}

function gapsSection(r: CompleteResults) {
  const body =
    r.gaps.length === 0 ? `<p>${e(COMPLETA.planSinBrechas)}</p>` : r.gaps.map(gapBlock).join("");
  return `<section aria-label="Brechas y plan"><h2>Brechas y plan de remediación</h2>${body}</section>`;
}

function opportunitiesSection(r: CompleteResults) {
  if (r.opportunities.length === 0) return "";
  const items = r.opportunities
    .map(
      (o) =>
        `<li><strong>${e(o.text)}</strong><br><span class="small">${e(o.article)} · Respondiste: ${e(
          ANSWER_LABEL[o.answer] ?? o.answer
        )}${o.last_change ? ` · Último cambio: ${lastChange(o.last_change)}` : ""}</span><br>Acción sugerida: ${e(o.corrective_action)}</li>`
    )
    .join("");
  return `<section aria-label="Oportunidades de mejora"><h2>${e(COMPLETA.planOportunidades)}</h2><p class="small">${e(
    COMPLETA.planOportunidadesAyuda
  )}</p><ul>${items}</ul></section>`;
}

/** Huella SHA-256 (hex) del contenido del informe tal como lo entregó el servidor. */
export async function resultsDigest(results: CompleteResults): Promise<string | null> {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(results));
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

export function buildAssessmentReportHtml(
  results: CompleteResults,
  meta: ReportMeta,
  digest: string | null
): string {
  const org = meta.organizationName;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(`Informe de autoevaluación${org ? ` · ${org}` : ""}`)}</title>
<style>${css}</style>
</head>
<body>
<main>
<div class="banner" role="note">Datos declarados por la organización · Esto no acredita cumplimiento</div>
<h1>Informe de autoevaluación: brechas y plan</h1>
${org ? `<p><strong>${e(org)}</strong></p>` : ""}
${registeredBlock(meta.registered)}
<p class="small">Catálogo ${e(results.catalog_version)} · Entrada en vigencia de la ley: ${e(
    dateLabel(results.effective_date)
  )} · Fecha de la evaluación: ${e(dateLabel(results.assessment_date))} · Informe generado el ${e(
    meta.generatedAt.toLocaleDateString("es-CL")
  )}</p>
${summarySection(results)}
${gapsSection(results)}
${opportunitiesSection(results)}
${circuitSection(meta)}
<footer>
<div class="note" role="note">${e(results.legal_caveat)}</div>
<p class="small">${e(COMPLETA.planAviso)} ${e(AVISO_INDICE)}</p>
<p class="small">${
    digest
      ? meta.registered
        ? `Huella de la versión registrada (SHA-256): <code>${e(digest)}</code>. La calculó el servidor al registrar la versión y no cambia.`
        : `Huella del contenido (SHA-256): <code>${e(digest)}</code>. Identifica el contenido de este informe; no registra su emisión.`
      : "Huella del contenido no disponible en este navegador. Este informe no registra su emisión."
  }</p>
</footer>
</main>
</body>
</html>
`;
}

/** Nombre de archivo seguro: organización y fecha de la evaluación. */
export function assessmentReportFileName(
  results: CompleteResults,
  organizationName: string | null,
  version?: number
) {
  const full = (organizationName ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const cut = full.slice(0, 41).lastIndexOf("-");
  const slug =
    (full.length <= 40 ? full : cut > 0 ? full.slice(0, cut) : full.slice(0, 40)) || "organizacion";
  return `informe-autoevaluacion-${slug}${version ? `-v${version}` : ""}-${results.assessment_date}.html`;
}
