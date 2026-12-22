import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
import { readFile } from "node:fs/promises";
let bundle: string;
const org = "a0000000-0000-0000-0000-000000000001",
  tid = "a0000000-0000-0000-0000-000000000002",
  aid = "a0000000-0000-0000-0000-000000000003",
  actor = "10000000-0000-0000-0000-000000000042";
const person = (name: string | null, email = "persona.prueba@example.test") => ({
  id: actor,
  name,
  email,
});
function report(): any {
  return {
    schema_version: 1,
    organization_id: org,
    organization_name: "[FICTICIA] Empresa de prueba SpA",
    treatment_id: tid,
    assessment_id: aid,
    assessment_version: 1,
    assessment_status: "borrador",
    generated_at: "2026-12-07T15:00:00Z",
    generated_by: person("Alicia Prueba", "alicia.prueba@example.test"),
    can_emit: true,
    emit_blocked_reason: null,
    treatment: {
      name: "[FICTICIO] Remuneraciones del personal",
      purpose: "[FICTICIA] Pagar remuneraciones.",
      organization_role: "responsable",
      categories: [
        { code: "ident", name: "Identificación", is_sensitive: false },
        { code: "salud", name: "Salud", is_sensitive: true },
      ],
      subjects: ["Personas trabajadoras"],
    },
    basis: {
      legal_basis: "obligacion_legal_art13b",
      status: "borrador",
      justification_present: true,
    },
    readiness: { result: "incompleta", issues: [{ field: "x", code: "y", category: "z" }] },
    documents: [
      {
        key: "eipd",
        label: "Documento EIPD",
        state: "con_decision",
        versions_count: 2,
        latest_version: {
          version: 2,
          at: "2026-12-02T13:20:00Z",
          by: person(null),
          source_hash: "a".repeat(64),
          bundle_hash: "b".repeat(64),
        },
        latest_review: { outcome: "favorable", at: "2026-12-03T13:00:00Z", by: person("Revisora") },
        latest_decision: { outcome: "acepta", at: "2026-12-04T13:00:00Z", by: person("Decisora") },
        draft_changes: "sin_cambios",
      },
      {
        key: "base",
        label: "Base de licitud y fundamento",
        state: "version_registrada",
        versions_count: 1,
        latest_version: {
          version: 1,
          at: "2026-12-01T13:00:00Z",
          by: person("Persona de prueba"),
          source_hash: null,
          bundle_hash: null,
        },
        latest_review: null,
        latest_decision: null,
        draft_changes: "no_evaluado",
      },
      {
        key: "infancia",
        label: "Infancia y adolescencia",
        state: "sin_version",
        versions_count: 0,
        latest_version: null,
        latest_review: null,
        latest_decision: null,
        draft_changes: "no_evaluado",
      },
    ],
    risk_section: {
      residual_risk_level: "medio",
      risks: [
        {
          risk_id: "R1",
          description: "[FICTICIA] Acceso indebido a la planilla",
          inherent_level: "alto",
          residual_level: "medio",
          residual_follow_up: "Revisar accesos cada trimestre.",
        },
        {
          risk_id: "R2",
          description: "[FICTICIA] Envío a persona equivocada",
          inherent_level: "medio",
          residual_level: null,
          residual_follow_up: null,
        },
      ],
      measures: [
        {
          measure_id: "M1",
          description: "[FICTICIA] Acceso por perfiles",
          implemented: "si",
          risk_ids: ["R1"],
        },
      ],
      valuation: {
        revision: 3,
        saved_at: "2026-12-02T12:00:00Z",
        current: true,
        risks: [
          { risk_id: "R1", inherent: "alto", projected: "medio", residual: "medio" },
          { risk_id: "R2", inherent: "medio", projected: "bajo", residual: "bajo" },
        ],
      },
    },
    events: [
      {
        at: "2026-12-04T13:00:00Z",
        kind: "decision",
        document: "eipd",
        text: "Decisión: acepta",
        by: person("Decisora"),
      },
      {
        at: "2026-12-02T13:20:00Z",
        kind: "registro",
        document: "eipd",
        text: "Versión 2 de Documento EIPD",
        by: person(null),
      },
    ],
    data_provenance: "no_verificada",
    notice: "Esto no acredita cumplimiento",
    activation: "deshabilitada",
    can_confirm: false,
    authorizes_action: false,
    emission_recorded: false,
  };
}
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {ClientReportPanel} from ${JSON.stringify(path.resolve("components/informe/ClientReportPanel.tsx"))};
createRoot(document.getElementById("root")).render(React.createElement(ClientReportPanel,{scope:async()=>({organizationId:${JSON.stringify(org)},treatmentId:${JSON.stringify(tid)},assessmentId:${JSON.stringify(aid)},token:"PRUEBA"})}));`
  );
});
async function setup(page: Page, value: any, status = 200, secure = false) {
  await page.route("http://test.invalid/**", (route) =>
    route.fulfill({
      status,
      json: value,
      headers: { "Access-Control-Allow-Origin": "*" },
    })
  );
  const shell =
    '<main style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>';
  if (secure) {
    // localhost es un contexto seguro: ahí existe la huella SHA-256 del navegador.
    await page.route("http://localhost:3999/informe", (route) =>
      route.fulfill({ contentType: "text/html", body: shell })
    );
    await page.goto("http://localhost:3999/informe");
  } else await page.setContent(shell);
  await page.addScriptTag({ content: bundle });
  if (process.env.CUMPLEIA_PREVIEW_CSS)
    await page.addStyleTag({ path: process.env.CUMPLEIA_PREVIEW_CSS });
}
const open = (page: Page) => page.getByRole("button", { name: "Ver informe" }).click();

test("no consulta nada hasta que se pide y muestra el estado de cada documento", async ({
  page,
}) => {
  let calls = 0;
  await page.route("http://test.invalid/**", (route) => {
    calls += 1;
    return route.fulfill({ json: report(), headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: bundle });
  await expect(page.getByRole("button", { name: "Ver informe" })).toBeVisible();
  expect(calls).toBe(0);
  await open(page);
  const docs = page.getByRole("region", { name: "Estado por documento" });
  await expect(docs.locator('[data-document="eipd"]')).toContainText("Decisión: acepta");
  await expect(docs.locator('[data-document="base"]')).toContainText(
    "Versión registrada, sin revisar"
  );
  await expect(docs.locator('[data-document="infancia"]')).toContainText("Sin versión registrada");
  expect(calls).toBe(1);
});
test("declara las versiones que respalda con fecha, hora y quién las registró", async ({
  page,
}) => {
  await setup(page, report());
  await open(page);
  const versions = page.getByRole("table", { name: "Versiones registradas" });
  await expect(versions.getByRole("row")).toHaveCount(3);
  // Sin nombre: se muestra el correo. Con nombre: nombre y correo.
  await expect(versions).toContainText("persona.prueba@example.test");
  await expect(versions).toContainText("Persona de prueba (persona.prueba@example.test)");
  await expect(versions).toContainText("02-12-2026");
  await expect(page.getByText("Valoración de riesgos: revisión 3")).toBeVisible();
  await expect(page.getByText(/Generado el .* por Alicia Prueba \(alicia\.prueba@/)).toBeVisible();
});
test("muestra valores de riesgo con su origen y la conclusión global", async ({ page }) => {
  await setup(page, report());
  await open(page);
  const risks = page.getByRole("table", { name: "Valores de riesgo por riesgo" });
  await expect(risks).toContainText("Inherente (valoración)");
  const global = page.getByRole("note", { name: "Conclusión residual global" });
  // R1 concluyó Medio; R2 sin concluir cuenta con su inherente (Medio).
  await expect(global).toContainText("Medio");
  await expect(global).toContainText("R2: sin concluir, nivel inherente medio");
  await expect(page.getByRole("table", { name: "Medidas del documento" })).toContainText("M1");
});
test("avisa si el borrador cambió después de la última versión y no afirma lo no comparado", async ({
  page,
}) => {
  const v = report();
  v.documents[0].draft_changes = "con_cambios";
  await setup(page, v);
  await open(page);
  await expect(
    page.getByText(/cambios del borrador posteriores a la última versión/)
  ).toBeVisible();
  const w = report();
  w.documents[0].draft_changes = "no_comparable";
  await page.unroute("http://test.invalid/**");
  await page.route("http://test.invalid/**", (route) =>
    route.fulfill({ json: w, headers: { "Access-Control-Allow-Origin": "*" } })
  );
  await open(page);
  await expect(page.getByText(/No se pudo comparar el borrador/)).toBeVisible();
});
test("sin función para emitir se dice, y no hay acciones de aprobar ni activar", async ({
  page,
}) => {
  const v = report();
  v.can_emit = false;
  v.emit_blocked_reason = "no tienes la facultad de revisar ni de decidir en este expediente";
  await setup(page, v);
  await open(page);
  await expect(page.getByText(/No puedes emitir este informe/)).toBeVisible();
  await expect(page.getByText("Esto no acredita cumplimiento", { exact: false })).toBeVisible();
  await expect(page.getByText("No disponible en esta etapa")).toBeVisible();
  await expect(page.getByRole("button", { name: /aprobar|confirmar|activar/i })).toHaveCount(0);
});
for (const mode of ["tenant", "confirm", "emission", "documents", "notice", "authorizes"]) {
  test(`respuesta ${mode} bloquea el informe`, async ({ page }) => {
    const v = report();
    if (mode === "tenant") v.organization_id = tid;
    if (mode === "confirm") v.can_confirm = true;
    if (mode === "emission") v.emission_recorded = true;
    if (mode === "documents") v.documents.pop();
    if (mode === "notice") v.notice = "Cumple";
    if (mode === "authorizes") v.authorizes_action = true;
    await setup(page, v);
    await open(page);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
  });
}
test("fuera de pruebas el servidor lo cierra y se avisa", async ({ page }) => {
  await setup(page, { detail: "cerrado" }, 409);
  await open(page);
  await expect(page.getByRole("alert")).toContainText("no está disponible en este entorno");
});
test("un fallo al actualizar retira el informe anterior", async ({ page }) => {
  await setup(page, report());
  await open(page);
  await expect(page.getByRole("article")).toBeVisible();
  await page.unroute("http://test.invalid/**");
  await page.route("http://test.invalid/**", (route) =>
    route.fulfill({
      status: 403,
      json: { detail: "PRUEBA permiso retirado" },
      headers: { "Access-Control-Allow-Origin": "*" },
    })
  );
  await open(page);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});

async function downloadHtml(page: Page, value: any = report(), secure = true) {
  await setup(page, value, 200, secure);
  await open(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar informe (HTML)" }).click();
  const file = await download;
  const html = await readFile((await file.path())!, "utf8");
  return { file, html };
}
test("descarga un HTML autónomo con el mismo contenido que la pantalla", async ({ page }) => {
  const { file, html } = await downloadHtml(page);
  expect(file.suggestedFilename()).toBe(
    "informe-ficticio-remuneraciones-del-personal-a0000000-2026-12-07.html"
  );
  // Autónomo: sin scripts, enlaces, imágenes, marcos ni cargas externas; con política que las impide.
  expect(html).toMatch(
    /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"/
  );
  expect(html).not.toMatch(
    /<script|<link|<img|<iframe|<object|<embed|\ssrc=|\shref=|@import|url\(/i
  );
  // Mismo contenido que la pantalla: estado por documento, versiones, riesgos, medidas y registros.
  for (const text of [
    "Informe para el cliente",
    "Esto no acredita cumplimiento",
    "Datos no verificados",
    "Documento EIPD:",
    "Decisión: acepta",
    "Versión registrada, sin revisar",
    "Sin versión registrada",
    "Persona de prueba (persona.prueba@example.test)",
    "Valoración de riesgos: revisión 3",
    "Conclusión residual global: Medio",
    "R2: sin concluir, nivel inherente medio",
    "[FICTICIA] Acceso por perfiles",
    "Decisión: acepta",
    "Generado el",
    "Alicia Prueba (alicia.prueba@example.test)",
    "No disponible en esta etapa",
  ])
    expect(html).toContain(text);
  // La huella identifica el contenido; la descarga no afirma que registre la emisión.
  expect(html).toMatch(/Huella del contenido \(SHA-256\): <code>[0-9a-f]{64}<\/code>/);
  expect(html).toContain("no registra su emisión");
  // Lo que dice la pantalla también está en el archivo.
  await expect(page.getByText("Valoración de riesgos: revisión 3")).toBeVisible();
});
test("el texto del informe se escapa y el archivo no ejecuta nada", async ({ page, context }) => {
  const v = report();
  v.treatment.name = '[FICTICIO] <img src=x onerror="window.bad=true"> Nombre';
  v.risk_section.risks[0].description = "<script>window.bad=true</script> Acceso & más";
  v.events[0].text = '"><svg onload="window.bad=true">';
  const { html } = await downloadHtml(page, v);
  expect(html).not.toContain("<script");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("<svg");
  expect(html).toContain("&lt;script&gt;window.bad=true&lt;/script&gt; Acceso &amp; más");
  const opened = await context.newPage();
  const requests: string[] = [];
  opened.on("request", (r) => {
    if (!r.url().startsWith("data:") && !r.url().startsWith("about:")) requests.push(r.url());
  });
  await opened.setContent(html);
  expect(await opened.evaluate(() => Boolean((window as any).bad))).toBe(false);
  expect(requests).toEqual([]);
  await expect(opened.getByText("Esto no acredita cumplimiento").first()).toBeVisible();
});
test("sin función para emitir no se ofrece la descarga", async ({ page }) => {
  const v = report();
  v.can_emit = false;
  v.emit_blocked_reason = "no tienes la facultad de revisar ni de decidir en este expediente";
  await setup(page, v);
  await open(page);
  await expect(page.getByText(/No puedes emitir este informe/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Descargar informe/ })).toHaveCount(0);
});

test("sin contexto seguro la descarga sigue y dice que no hay huella", async ({ page }) => {
  const { html } = await downloadHtml(page, report(), false);
  expect(html).toContain("Huella del contenido no disponible en este navegador");
  expect(html).toContain("no registra su emisión");
});

test("la pantalla y el archivo usan nombres legibles y no códigos internos", async ({ page }) => {
  const { html } = await downloadHtml(page);
  const basis = page.getByRole("region", { name: "Base de licitud" });
  await expect(basis).toContainText(
    "Obligación legal (art. 13 letra b) · Estado: Borrador · Fundamento: escrito"
  );
  // Con 1 punto pendiente se dice en singular.
  await expect(basis).toContainText("Hay 1 punto por completar en la evaluación.");
  const measures = page.getByRole("table", { name: "Medidas del documento" });
  await expect(measures).toContainText("Sí");
  for (const text of [
    "Obligación legal (art. 13 letra b) · Estado: Borrador · Fundamento: escrito",
    "Hay 1 punto por completar en la evaluación.",
  ])
    expect(html).toContain(text);
  expect(html).not.toMatch(/obligacion_legal|punto\(s\)|Emitido el/);
  await expect(page.getByText(/Emitido el/)).toHaveCount(0);
});
test("la columna Seguimiento solo aparece si algún riesgo trae seguimiento", async ({ page }) => {
  const { html } = await downloadHtml(page);
  await expect(
    page.getByRole("table", { name: "Valores de riesgo por riesgo" }).getByRole("columnheader", {
      name: "Seguimiento",
    })
  ).toBeVisible();
  expect(html).toContain("Revisar accesos cada trimestre.");
  const sin = report();
  for (const r of sin.risk_section.risks) r.residual_follow_up = null;
  const again = await downloadHtml(page, sin);
  await expect(
    page.getByRole("table", { name: "Valores de riesgo por riesgo" }).getByRole("columnheader", {
      name: "Seguimiento",
    })
  ).toHaveCount(0);
  expect(again.html).not.toContain("Seguimiento");
  // Cada fila conserva tantas celdas como encabezados.
  await expect(
    page.getByRole("table", { name: "Valores de riesgo por riesgo" }).getByRole("columnheader")
  ).toHaveCount(6);
});

test("el informe dice de qué organización es, en pantalla y en el archivo", async ({ page }) => {
  const { html } = await downloadHtml(page);
  await expect(page.getByText("Organización: [FICTICIA] Empresa de prueba SpA")).toBeVisible();
  expect(html).toContain("Organización: [FICTICIA] Empresa de prueba SpA");
});
test("sin nombre de organización no se escribe la línea, y el nombre se escapa", async ({
  page,
}) => {
  const vacio = report();
  vacio.organization_name = "";
  const a = await downloadHtml(page, vacio);
  await expect(page.getByText(/Organización:/)).toHaveCount(0);
  expect(a.html).not.toContain("Organización:");
  const raro = report();
  raro.organization_name = '<b onmouseover="window.bad=1">Mi & Co</b>';
  const b = await downloadHtml(page, raro);
  expect(b.html).toContain(
    "Organización: &lt;b onmouseover=&quot;window.bad=1&quot;&gt;Mi &amp; Co&lt;/b&gt;"
  );
  expect(b.html).not.toContain("<b ");
});
test("un informe sin nombre de organización como texto no se acepta", async ({ page }) => {
  const malo = report();
  delete malo.organization_name;
  await setup(page, malo);
  await open(page);
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("sin base de licitud no se habla del fundamento, en pantalla y en el archivo", async ({
  page,
}) => {
  const v = report();
  v.basis = { legal_basis: null, status: "borrador", justification_present: true };
  const { html } = await downloadHtml(page, v);
  const basis = page.getByRole("region", { name: "Base de licitud" });
  await expect(basis).toContainText("Aún no se registra una base de licitud · Estado: Borrador");
  await expect(basis).not.toContainText("Fundamento");
  expect(html).toContain("Aún no se registra una base de licitud · Estado: Borrador");
  expect(html).not.toContain("Fundamento:");
  expect(html).not.toContain("Sin base registrada");
});
test("el nombre del archivo se corta en el límite de una palabra", async ({ page }) => {
  const v = report();
  v.treatment.name = "[FICTICIA] Programa de fidelización con menores";
  const { file } = await downloadHtml(page, v);
  expect(file.suggestedFilename()).toBe(
    "informe-ficticia-programa-de-fidelizacion-con-a0000000-2026-12-07.html"
  );
  // Un nombre sin guiones muy largo no queda vacío ni supera el límite.
  const largo = report();
  largo.treatment.name = "X".repeat(80);
  const other = await downloadHtml(page, largo);
  expect(other.file.suggestedFilename()).toBe(`informe-${"x".repeat(40)}-a0000000-2026-12-07.html`);
});
