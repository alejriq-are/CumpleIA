import { test, expect, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";
let script: string;
const org = "a0000000-0000-0000-0000-000000000001",
  tid = "a0000000-0000-0000-0000-000000000002",
  aid = "a0000000-0000-0000-0000-000000000003";
test.beforeAll(async () => {
  script = await browserBundle(`
 import React from "react";import {createRoot} from "react-dom/client";
 import {AssessmentSupportPanel} from ${JSON.stringify(path.resolve("components/licitud/AssessmentSupportPanel.tsx"))};
 const root=createRoot(document.getElementById("root"));let key=0;
 const row={status:"borrador",eipd_resolution_assessment:{risks:[{risk_id:"R1"}],measures:[{measure_id:"M1",risk_ids:["R1"]}]}};
 window.setDoc=(doc)=>{row.eipd_resolution_assessment=doc};
 window.show=(mode="risks",readOnly=false,keep=false)=>root.render(React.createElement(AssessmentSupportPanel,{key:keep?key:++key,organizationId:${JSON.stringify(org)},treatmentId:${JSON.stringify(tid)},assessmentId:${JSON.stringify(aid)},token:async()=>"PRUEBA",row,readOnly,blocked:false,refreshVersion:0,mode,hidden:false,onSaved:()=>{},onLoaded:()=>{},onDirty:()=>{}}));
 `);
});
async function setup(page: Page, mode = "risks", failure = "", readOnly = false) {
  const state: any = {
    schema_version: 1,
    organization_id: org,
    treatment_id: tid,
    assessment_id: aid,
    document_hash: "a".repeat(64),
    risk_evaluation: null,
    risk_history: [],
    annexes: [],
    can_confirm: false,
    activation: "deshabilitada",
  };
  const writes: any[] = [];
  let bytes = Buffer.from("");
  await page.route("http://localhost/__support-test", (r) =>
    r.fulfill({ body: '<div id="root"></div>', contentType: "text/html" })
  );
  await page.route("http://test.invalid/**", async (r) => {
    if (r.request().method() === "OPTIONS")
      return r.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "GET,POST",
        },
      });
    const send = (body: any, status = 200) =>
      r.fulfill({
        status,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(body),
      });
    if (r.request().method() === "GET") {
      if (r.request().url().endsWith("/content"))
        return r.fulfill({ body: bytes, headers: { "access-control-allow-origin": "*" } });
      return send(state);
    }
    const body = r.request().postDataJSON();
    writes.push(body);
    if (failure === "denied") return send({ detail: "PRUEBA sin permiso" }, 403);
    if (failure === "unknown") return r.abort();
    if (r.request().url().endsWith("/risk-evaluations")) {
      state.risk_evaluation = {
        id: aid,
        revision: 1,
        current: true,
        analysis: body.analysis,
        result: {
          risks: [
            {
              risk_id: "R1",
              inherent: "alto",
              projected: "sin_resolver",
              residual: "sin_resolver",
            },
          ],
          worst_residual: "sin_resolver",
          unresolved: true,
          can_confirm: false,
          activation: "deshabilitada",
        },
      };
    } else {
      bytes = Buffer.from(body.content_base64, "base64");
      state.annexes.push({
        ...body,
        id: aid,
        version: 1,
        size: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        mime: "text/plain",
        created_at: "2026-10-20",
      });
    }
    if (failure === "mismatch")
      state.risk_evaluation.analysis.risks[0].harm = "[FICTICIA] Respuesta distinta";
    return send(state, 201);
  });
  await page.goto("http://localhost/__support-test");
  if (process.env.CUMPLEIA_PREVIEW_CSS)
    await page.addStyleTag({ path: process.env.CUMPLEIA_PREVIEW_CSS });
  await page.addScriptTag({ content: script });
  await page.evaluate(({ mode, readOnly }) => (window as any).show(mode, readOnly), {
    mode,
    readOnly,
  });
  await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
  return { state, writes };
}
const cell = (p: number, i: number) =>
  `Probabilidad ${["Baja", "Media", "Alta", "Muy alta"][p - 1]}, impacto ${["Bajo", "Moderado", "Grave", "Muy grave"][i - 1]}: nivel ${
    ["Bajo", "Medio", "Alto", "Muy alto"][
      [
        [0, 0, 1, 2],
        [0, 1, 2, 2],
        [1, 2, 2, 3],
        [2, 2, 3, 3],
      ][p - 1][i - 1]
    ]
  }`;
async function fillRisk(page: Page) {
  await page
    .getByLabel("R1 — Impacto en las personas", { exact: true })
    .fill("[FICTICIA] Exposición de información y pérdida de control");
  await page.getByRole("button", { name: cell(2, 3), exact: true }).click();
  await page
    .getByLabel("R1 — Inherente, antes de controles — Fundamento", { exact: true })
    .fill("[FICTICIA] Exposición plausible con perjuicio grave");
}
test("conserva valoración fundamentada y la recupera sin presumir residual verificado", async ({
  page,
}) => {
  const { writes } = await setup(page);
  await fillRisk(page);
  await page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Valoración guardada");
  expect(writes[0].analysis.risks[0].residual.probability).toBeNull();
  expect(writes[0].analysis.controls[0].status).toBe("propuesta");
  await page.evaluate(() => (window as any).show());
  await expect(page.getByLabel("R1 — Impacto en las personas", { exact: true })).toHaveValue(
    /pérdida de control/
  );
});
test("sin riesgos ni medidas guardados los vínculos explican qué falta y no piden texto", async ({
  page,
}) => {
  await setup(page, "annexes");
  await page.evaluate(() => {
    (window as any).setDoc({ risks: [], measures: [] });
    (window as any).show("annexes");
  });
  await page.getByText("Vínculos opcionales con riesgos y medidas", { exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Riesgos vinculados (opcional)", exact: true })
      .getByText("aún no tiene riesgos guardados")
  ).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: "Medidas vinculadas (opcional)", exact: true })
      .getByText("aún no tiene medidas guardadas")
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: /vinculad/i })).toHaveCount(0);
});
test("requiere declaración ficticia, guarda anexo y descarga exactamente sus bytes", async ({
  page,
}) => {
  const { writes } = await setup(page, "annexes");
  await page.getByLabel("Referencia del anexo (SIMULADA-)", { exact: true }).fill("SIMULADA-A1");
  const riskLink = page.getByRole("group", { name: "Riesgos vinculados (opcional)", exact: true });
  const measureLink = page.getByRole("group", {
    name: "Medidas vinculadas (opcional)",
    exact: true,
  });
  await expect(riskLink).toBeHidden();
  await page.getByText("Vínculos opcionales con riesgos y medidas", { exact: true }).click();
  await riskLink.getByLabel("R1").check();
  await measureLink.getByLabel("M1").check();
  await page.getByLabel("Sección relacionada", { exact: true }).selectOption("base");
  await expect(riskLink.getByLabel("R1")).toBeChecked();
  await expect(measureLink.getByLabel("M1")).toBeChecked();
  await page
    .getByLabel("Descripción del anexo", { exact: true })
    .fill("[FICTICIA] Matriz de permisos");
  await page.getByLabel("Documento que respalda", { exact: true }).selectOption("consentimiento");
  await page
    .getByLabel("Parte del documento que respalda (opcional, por ejemplo S03 Revocación)", {
      exact: true,
    })
    .fill("S03 Revocación");
  const bytes = Buffer.from("[FICTICIA] Matriz de acceso del ensayo");
  await page
    .getByLabel("Archivo ficticio PDF o TXT", { exact: true })
    .setInputFiles({ name: "matriz.txt", mimeType: "text/plain", buffer: bytes });
  await expect(
    page.getByRole("button", { name: "Guardar anexo ficticio", exact: true })
  ).toBeDisabled();
  await page.getByLabel("Confirmo que el archivo y sus datos son ficticios").check();
  await page.getByRole("button", { name: "Guardar anexo ficticio", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Anexo ficticio guardado");
  const savedAnnex = page.getByRole("article").filter({ hasText: "SIMULADA-A1 · versión 1" });
  await expect(savedAnnex.locator("dl > div").nth(0)).toHaveText(
    "Sección relacionada: Base y fundamento"
  );
  await expect(savedAnnex.locator("dl > div").nth(1)).toHaveText("Riesgos vinculados: R1");
  await expect(savedAnnex.locator("dl > div").nth(2)).toHaveText("Medidas vinculadas: M1");
  await expect(savedAnnex.locator("dl > div").nth(3)).toHaveText(
    "Documento que respalda: Consentimiento — S03 Revocación"
  );
  expect(writes[0].supports_document).toBe("consentimiento");
  expect(writes[0].supports_part).toBe("S03 Revocación");
  expect(writes[0].section).toBe("base");
  expect(writes[0].risk_ids).toEqual(["R1"]);
  expect(writes[0].measure_ids).toEqual(["M1"]);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar SIMULADA-A1 versión 1", exact: true }).click();
  const downloaded = await pending;
  expect(downloaded.suggestedFilename()).toBe("matriz.txt");
  expect(await readFile((await downloaded.path())!)).toEqual(bytes);
  await expect(page.getByLabel("Archivo ficticio PDF o TXT", { exact: true })).toHaveValue("");
});
for (const failure of ["denied", "unknown", "mismatch"]) {
  test(`preserva ediciones ante ${failure} y bloquea reintento incierto`, async ({ page }) => {
    const { writes } = await setup(page, "risks", failure);
    await fillRisk(page);
    await page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(
      failure !== "denied" ? "Resultado incierto" : "sin permiso"
    );
    await expect(page.getByLabel("R1 — Impacto en las personas", { exact: true })).toHaveValue(
      /Exposición/
    );
    expect(writes).toHaveLength(1);
    await expect(page.getByRole("status")).toHaveCount(0);
    if (failure !== "denied")
      await expect(
        page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true })
      ).toBeDisabled();
  });
}
test("rol de consulta no permite escribir", async ({ page }) => {
  const { writes } = await setup(page, "risks", "", true);
  await expect(
    page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true })
  ).toBeDisabled();
  expect(writes).toHaveLength(0);
});

test("metodología y formulario accesibles en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.getByText("Metodología CUMPLEIA-CUALITATIVA-1 y criterios", { exact: true }).click();
  if (process.env.CUMPLEIA_PREVIEW_CSS) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await page.screenshot({ path: "/tmp/cumpleia-risk-method-mobile.png", fullPage: true });
  }
});

for (const [filename, size, reason] of [
  ["prueba.csv", 20, "Formato no admitido"],
  ["grande.txt", 2097153, "supera el tamaño máximo"],
  ["vacio.txt", 0, "está vacío"],
] as const) {
  test(`anexo ${filename}: archivo inválido bloquea guardar sin duplicar error y permite corregir`, async ({
    page,
  }) => {
    const { writes } = await setup(page, "annexes");
    await page
      .getByLabel("Referencia del anexo (SIMULADA-)", { exact: true })
      .fill("SIMULADA-VALIDACION");
    await page
      .getByLabel("Descripción del anexo", { exact: true })
      .fill("[FICTICIA] Descripción conservada");
    await page.getByLabel("Sección relacionada", { exact: true }).selectOption("medidas");
    await page.getByText("Vínculos opcionales con riesgos y medidas", { exact: true }).click();
    await page
      .getByRole("group", { name: "Riesgos vinculados (opcional)", exact: true })
      .getByLabel("R1")
      .check();
    await page
      .getByRole("group", { name: "Medidas vinculadas (opcional)", exact: true })
      .getByLabel("M1")
      .check();
    const input = page.getByLabel("Archivo ficticio PDF o TXT", { exact: true });
    await input.setInputFiles({
      name: filename,
      mimeType: "text/plain",
      buffer: Buffer.alloc(size, 88),
    });
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription(new RegExp(reason));
    await page.getByLabel("Confirmo que el archivo y sus datos son ficticios").check();
    const save = page.getByRole("button", { name: "Guardar anexo ficticio", exact: true });
    await expect(save).toBeDisabled();
    await expect(save).toHaveAccessibleDescription(/Corrige el archivo/);
    await expect(page.getByRole("alert")).toHaveCount(1);
    await expect(page.getByRole("alert")).toContainText(reason);
    expect(writes).toHaveLength(0);
    await expect(page.getByLabel("Descripción del anexo", { exact: true })).toHaveValue(
      "[FICTICIA] Descripción conservada"
    );
    await expect(page.getByRole("status")).toHaveCount(0);
    await input.setInputFiles({
      name: "corregido.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("[FICTICIA] Corregido"),
    });
    await expect(input).toHaveAttribute("aria-invalid", "false");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByLabel("Referencia del anexo (SIMULADA-)", { exact: true })).toHaveValue(
      "SIMULADA-VALIDACION"
    );
    await expect(page.getByLabel("Sección relacionada", { exact: true })).toHaveValue("medidas");
    await expect(
      page
        .getByRole("group", { name: "Riesgos vinculados (opcional)", exact: true })
        .getByLabel("R1")
    ).toBeChecked();
    await expect(
      page
        .getByRole("group", { name: "Medidas vinculadas (opcional)", exact: true })
        .getByLabel("M1")
    ).toBeChecked();
    await expect(
      page.getByLabel("Confirmo que el archivo y sus datos son ficticios")
    ).toBeChecked();
    await expect(save).toBeEnabled();
    await save.focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("status")).toContainText("Anexo ficticio guardado");
    expect(writes).toHaveLength(1);
  });
}
test("resumen pendiente no inventa un mayor residual evaluado", async ({ page }) => {
  await setup(page);
  await fillRisk(page);
  await page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Valoración guardada");
  await page.evaluate(() => (window as any).show("review"));
  await expect(
    page.getByText("Evaluación del riesgo residual actual pendiente.", { exact: true })
  ).toBeVisible();
  await expect(page.getByText(/Mayor residual actual registrado/)).toHaveCount(0);
});

for (const width of [1280, 390, 320]) {
  test(`matriz legible con cabeceras alineadas a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const { writes } = await setup(page);
    await page.getByText("Metodología CUMPLEIA-CUALITATIVA-1 y criterios", { exact: true }).click();
    const table = page.getByRole("table");
    await expect(table).toBeVisible();
    await expect(table.getByRole("columnheader")).toHaveCount(5);
    await expect(table.getByRole("rowheader")).toHaveCount(4);
    await expect(table.getByRole("cell")).toHaveText([
      "Bajo",
      "Bajo",
      "Medio",
      "Alto",
      "Bajo",
      "Medio",
      "Alto",
      "Alto",
      "Medio",
      "Alto",
      "Alto",
      "Muy alto",
      "Alto",
      "Alto",
      "Muy alto",
      "Muy alto",
    ]);
    if (process.env.CUMPLEIA_PREVIEW_CSS) {
      const cells = table.locator("tbody tr").first().locator("td");
      const headers = table.getByRole("columnheader");
      for (let col = 0; col < 4; col++) {
        const header = await headers.nth(col + 1).boundingBox();
        const cell = await cells.nth(col).boundingBox();
        expect(Math.abs(header!.x + header!.width / 2 - cell!.x - cell!.width / 2)).toBeLessThan(1);
        await expect(cells.nth(col)).toHaveCSS("text-align", "center");
      }
      await expect(cells.nth(0)).toHaveCSS("background-color", "rgb(220, 252, 231)");
      await expect(cells.nth(2)).toHaveCSS("background-color", "rgb(254, 249, 195)");
      await expect(cells.nth(3)).toHaveCSS("background-color", "rgb(254, 215, 170)");
      await expect(table.getByRole("cell", { name: "Muy alto", exact: true }).first()).toHaveCSS(
        "background-color",
        "rgb(254, 202, 202)"
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      ).toBeTruthy();
    }
    expect(writes).toHaveLength(0);
    if (process.env.MATRIX_SCREENSHOTS) {
      await table.getByRole("rowheader", { name: "Baja", exact: true }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${process.env.MATRIX_SCREENSHOTS}/matriz-${width}.png` });
    }
  });
}

test("11A valoración explica horizonte, fundamentos y verificación sin escribir", async ({
  page,
}) => {
  const { writes } = await setup(page);
  await expect(
    page.getByLabel("Horizonte temporal de la valoración", { exact: true })
  ).toHaveAccessibleDescription(/período.*12 meses/);
  await expect(
    page.getByLabel("R1 — Inherente, antes de controles — Fundamento", { exact: true })
  ).toHaveAccessibleDescription(/justifican los niveles/);
  await page.getByText("Elegir con listas (R1)", { exact: true }).click();
  await expect(
    page.getByRole("group", { name: "R1 — Residual actual verificado", exact: true })
  ).toHaveAccessibleDescription(/implementadas.*evidencias/);
  await fillRisk(page);
  expect(writes).toHaveLength(0);
});

test("anexo: borrar selección y rechazo del servidor conservan datos sin anunciar éxito", async ({
  page,
}) => {
  const { writes } = await setup(page, "annexes", "denied");
  const input = page.getByLabel("Archivo ficticio PDF o TXT", { exact: true });
  const save = page.getByRole("button", { name: "Guardar anexo ficticio", exact: true });
  await expect(save).toBeDisabled();
  await expect(save).toHaveAccessibleDescription(/selecciona un archivo/);
  await page
    .getByLabel("Referencia del anexo (SIMULADA-)", { exact: true })
    .fill("SIMULADA-RECHAZO");
  await page
    .getByLabel("Descripción del anexo", { exact: true })
    .fill("[FICTICIA] Conservar ante rechazo");
  const file = {
    name: "valido.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("[FICTICIA] Texto"),
  };
  await input.setInputFiles(file);
  await expect(save).toBeDisabled();
  await expect(save).toHaveAccessibleDescription(/confirma/);
  await page.getByLabel("Confirmo que el archivo y sus datos son ficticios").check();
  await expect(save).toBeEnabled();
  await input.setInputFiles([]);
  await expect(save).toBeDisabled();
  await expect(save).toHaveAccessibleDescription(/selecciona un archivo/);
  await input.setInputFiles(file);
  await save.click();
  await expect(page.getByRole("alert")).toHaveCount(1);
  await expect(page.getByRole("alert")).toContainText("sin permiso");
  await expect(page.getByRole("alert")).toBeFocused();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByLabel("Descripción del anexo", { exact: true })).toHaveValue(
    "[FICTICIA] Conservar ante rechazo"
  );
  await expect(input).toHaveAttribute("aria-invalid", "false");
  expect(writes).toHaveLength(1);
});

for (const width of [1280, 390, 320]) {
  test(`anexos: aviso y vínculos opcionales legibles con teclado a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const { writes } = await setup(page, "annexes");
    const disclosure = page.getByText("Vínculos opcionales con riesgos y medidas", { exact: true });
    // El foco puede perderse si la página termina de hidratarse justo después de enfocar; se
    // reintenta el par «enfocar la sección y pulsar Tab» hasta que el foco llegue al desplegable.
    const related = page.getByLabel("Sección relacionada", { exact: true });
    await expect(async () => {
      await related.focus();
      await expect(related).toBeFocused({ timeout: 1000 });
      await page.keyboard.press("Tab");
      await expect(disclosure).toBeFocused({ timeout: 1000 });
    }).toPass({ timeout: 10000 });
    const risks = page.getByRole("group", { name: "Riesgos vinculados (opcional)", exact: true });
    for (let cycle = 0; cycle < 3; cycle++) {
      await page.keyboard.down("Space");
      await expect(risks).toBeVisible();
      await page.keyboard.down("Space");
      await expect(risks).toBeVisible();
      await page.keyboard.up("Space");
      await expect(risks).toBeVisible();
      await expect(disclosure).toBeFocused();
      if (cycle === 0) await risks.getByLabel("R1").check();
      await disclosure.focus();
      await page.keyboard.press("Space");
      await expect(risks).toBeHidden();
    }
    await page.keyboard.press("Enter");
    await expect(risks).toBeVisible();
    await expect(risks.getByLabel("R1")).toBeChecked();
    await disclosure.click();
    await expect(risks).toBeHidden();
    await page.getByLabel("Archivo ficticio PDF o TXT", { exact: true }).setInputFiles({
      name: "invalido.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("[FICTICIA]"),
    });
    await expect(page.getByRole("alert")).toContainText("Formato no admitido");
    await expect(
      page.getByRole("button", { name: "Guardar anexo ficticio", exact: true })
    ).toBeDisabled();
    if (process.env.CUMPLEIA_PREVIEW_CSS) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
      await page.screenshot({
        path: `/tmp/cumpleia-annex-validation-${width}.png`,
        fullPage: true,
      });
    }
    expect(writes).toHaveLength(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBeTruthy();
  });
}

for (const [current, width] of [
  [true, 1280],
  [true, 320],
  [false, 1280],
] as const) {
  test(`LIC-UX-013 consulta relaciones guardadas, valoración actual=${current}, ancho=${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 850 });
    const { state, writes } = await setup(page, "review");
    const point = { probability: 2, impact: 3, rationale: "[FICTICIA] Fundamento guardado" };
    state.risk_evaluation = {
      id: aid,
      revision: 3,
      current,
      analysis: {
        methodology: "CUMPLEIA-CUALITATIVA-1",
        horizon: "12 meses",
        risks: [
          {
            risk_id: "R1",
            harm: "Daño",
            frequency_context: "Ensayo",
            inherent: point,
            projected: point,
            residual: point,
            action: "Revisar",
            owner_reference: "Ensayo",
            review_on: null,
          },
        ],
        controls: [
          {
            measure_id: "M1",
            dimension: "probabilidad",
            effectiveness: "parcial",
            status: "propuesta",
            rationale: "[FICTICIA] Control guardado",
            evidence_references: ["REF-M1"],
          },
        ],
      },
      result: {
        risks: [{ risk_id: "R1", inherent: "alto", projected: "medio", residual: "sin_resolver" }],
        worst_residual: "sin_resolver",
        unresolved: true,
        can_confirm: false,
        activation: "deshabilitada",
      },
    };
    state.annexes = [
      {
        id: "direct",
        reference: "SIMULADA-R1",
        filename: "riesgo.txt",
        description: "Respaldo directo",
        version: 1,
        risk_ids: ["R1"],
        measure_ids: [],
        section: "riesgos",
      },
      {
        id: "measure",
        reference: "SIMULADA-M1",
        filename: "medida.txt",
        description: "Respaldo de medida",
        version: 2,
        risk_ids: [],
        measure_ids: ["M1"],
        section: "medidas",
      },
      {
        id: "other",
        reference: "SIMULADA-OTRO",
        filename: "otro.txt",
        description: "No relacionado",
        version: 1,
        risk_ids: ["R2"],
        measure_ids: ["M2"],
        section: "fuentes",
      },
    ];
    await page
      .getByRole("button", { name: "Consultar valoración y anexos de respaldo", exact: true })
      .click();
    const relations = page.getByRole("region", {
      name: "Medidas y respaldos del riesgo residual",
      exact: true,
    });
    await expect(relations).toContainText("revisión 3");
    const disclosure = relations.getByText("Consultar fundamentos y medidas de R1", {
      exact: true,
    });
    await disclosure.focus();
    await page.keyboard.press("Space");
    await expect(relations).toContainText("Fundamento guardado");
    await page.keyboard.press("Space");
    await expect(
      relations.getByText("Anexos vinculados al riesgo R1", { exact: true })
    ).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(relations).toContainText("Fundamento guardado");
    if (current) {
      await expect(relations.getByRole("region", { name: "Medida M1 de R1" })).toContainText(
        "Control guardado"
      );
      await expect(relations).toContainText("REF-M1");
      await expect(relations).not.toContainText("SIMULADA-OTRO");
      await relations
        .getByRole("button", { name: "Consultar anexo SIMULADA-M1 · versión 2", exact: true })
        .click();
      const target = page
        .getByRole("article")
        .filter({ hasText: "medida.txt — Respaldo de medida" });
      await expect(target).toBeFocused();
      await expect(target).toContainText("Medidas vinculadas: M1");
    } else {
      await expect(relations).toContainText("Valoración histórica");
      await expect(relations.getByRole("button")).toHaveCount(0);
      await expect(relations).not.toContainText("Control guardado");
    }
    if (current) {
      await page.evaluate(() => (window as any).show("risks", false, true));
      await page.getByText("Controles y verificación (1)", { exact: true }).click();
      await page
        .getByLabel("M1 — Fundamento de mitigación", { exact: true })
        .fill("[FICTICIA] Edición pendiente");
      await page.evaluate(() => (window as any).show("review", false, true));
      await expect(relations).toContainText("Control guardado");
      await expect(relations).not.toContainText("Edición pendiente");
      await page.evaluate(() => (window as any).show("risks", false, true));
      await expect(page.getByLabel("M1 — Fundamento de mitigación", { exact: true })).toHaveValue(
        "[FICTICIA] Edición pendiente"
      );
    }
    expect(writes).toHaveLength(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBeTruthy();
  });
}
