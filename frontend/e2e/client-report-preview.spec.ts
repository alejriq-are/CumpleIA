import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let bundle: string;
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {ClientReportPreview} from ${JSON.stringify(path.resolve("components/informe/ClientReportPreview.tsx"))};
createRoot(document.getElementById("root")).render(React.createElement(ClientReportPreview));`
  );
});
async function open(page: Page) {
  await page.setContent(
    '<main style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>'
  );
  await page.addScriptTag({ content: bundle });
}

test("lista los expedientes con su estado y marca la maqueta", async ({ page }) => {
  await open(page);
  const table = page.getByRole("table", { name: "Expedientes", exact: true });
  await expect(table.getByRole("row")).toHaveCount(4);
  await expect(table).toContainText("Aceptado por la organización");
  await expect(table).toContainText("Con cambios pedidos");
  await expect(table).toContainText("En preparación");
  await expect(page.getByTestId("maqueta-ribbon")).toBeVisible();
});
test("el informe muestra los valores de riesgo con su origen y la conclusión global", async ({
  page,
}) => {
  await open(page);
  const risks = page.getByRole("table", { name: "Valores de riesgo por riesgo" });
  await expect(risks).toContainText("Inherente (valoración)");
  await expect(risks).toContainText("Conclusión residual (documento)");
  await expect(page.getByText("Valoración vigente")).toBeVisible();
  const global = page.getByRole("note", { name: "Conclusión residual global" });
  // R1 y R2 concluyeron Bajo.
  await expect(global).toContainText("Bajo");
  await expect(global).toContainText("nivel más alto entre los riesgos");
});
test("un riesgo sin concluir cuenta con su inherente y la valoración no vigente se avisa", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("button", { name: "Abrir informe de Cámaras de seguridad en bodega" })
    .click();
  const report = page.getByRole("article", { name: /Cámaras de seguridad/ });
  await expect(report.getByText("Valoración no vigente")).toBeVisible();
  const global = report.getByRole("note", { name: "Conclusión residual global" });
  // R1 concluyó Medio; R2 sin concluir cuenta con su inherente (Medio).
  await expect(global).toContainText("Medio");
  await expect(global).toContainText("R2: sin concluir, nivel inherente medio");
  await expect(report.getByRole("region", { name: "Pendientes" })).toContainText(
    "Falta concluir el riesgo residual de R2."
  );
});
test("sin documento EIPD no hay valores de riesgo ni se afirma más de lo registrado", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("button", { name: "Abrir informe de Boletín de novedades a clientes" })
    .click();
  const report = page.getByRole("article", { name: /Boletín/ });
  await expect(report.getByRole("region", { name: "Valores de riesgo" })).toHaveCount(0);
  await expect(report).toContainText("Aún no hay un documento EIPD registrado.");
  await expect(report).toContainText(
    "Todavía no hay versiones, revisiones ni decisiones registradas."
  );
});
test("el informe no acredita cumplimiento y la activación no está disponible", async ({ page }) => {
  await open(page);
  const report = page.getByRole("article", { name: /Remuneraciones/ });
  await expect(report).toContainText("Esto no acredita cumplimiento");
  await expect(report).toContainText("No disponible en esta etapa");
  await expect(report.getByRole("region", { name: "Resumen ejecutivo" })).toContainText("sin IA");
});
test("filtrar por estado deja solo los expedientes de ese estado", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "En preparación", exact: true }).click();
  const table = page.getByRole("table", { name: "Expedientes", exact: true });
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(table).toContainText("Boletín de novedades a clientes");
  await expect(page.getByRole("article", { name: /Boletín/ })).toBeVisible();
});
test("el informe declara las versiones que respalda, la emisión y los cambios de borrador", async ({
  page,
}) => {
  await open(page);
  const block = page.getByRole("region", { name: "Versiones que respalda este informe" });
  await expect(block.getByRole("table", { name: "Versiones registradas" })).toContainText("EIPD");
  await expect(block).toContainText("03-12-2026 15:05");
  await expect(block).toContainText(
    "Última revisión: Revisión n.º 1: favorable (04-12-2026 09:40)"
  );
  await expect(block).toContainText("Última decisión: Decisión n.º 1: acepta (05-12-2026 11:15)");
  await expect(block).toContainText("Emitido el 07-12-2026 09:30 por Persona B");
  await expect(block.getByRole("note")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Abrir informe de Cámaras de seguridad en bodega" })
    .click();
  const camaras = page
    .getByRole("article", { name: /Cámaras/ })
    .getByRole("region", { name: "Versiones que respalda este informe" });
  await expect(camaras.getByRole("note")).toContainText(
    "Incluye cambios del borrador posteriores a la versión 1 de la EIPD"
  );
  await expect(camaras).toContainText("No vigente");
});
test("sin versiones registradas el informe lo dice y no inventa fechas", async ({ page }) => {
  await open(page);
  await page
    .getByRole("button", { name: "Abrir informe de Boletín de novedades a clientes" })
    .click();
  const block = page.getByRole("region", { name: "Versiones que respalda este informe" });
  await expect(block).toContainText("Aún no hay versiones registradas.");
  await expect(block).toContainText("Última revisión: sin registrar.");
  await expect(block.getByRole("note")).toHaveCount(0);
});
