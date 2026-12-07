import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let bundle: string;
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {EipdDocumentView} from ${JSON.stringify(path.resolve("components/licitud/EipdDocumentFields.tsx"))};import {EipdReviewIssues} from ${JSON.stringify(path.resolve("components/admin/EipdReviewIssues.tsx"))};
window.renderView=(value,valuation)=>createRoot(document.getElementById("root")).render(React.createElement(EipdDocumentView,{value,expanded:true,valuation}));
window.renderIssues=(issues)=>createRoot(document.getElementById("root")).render(React.createElement(EipdReviewIssues,{issues}));`
  );
});
async function open(page: Page, call: string, arg: unknown) {
  await page.setContent(
    '<main class="licitud-ui" style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>'
  );
  await page.addScriptTag({ content: bundle });
  await page.evaluate(({ call, arg }) => (window as any)[call](arg), { call, arg });
}
async function openView(page: Page, value: unknown, valuation: unknown) {
  await page.setContent(
    '<main class="licitud-ui" style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>'
  );
  await page.addScriptTag({ content: bundle });
  await page.evaluate(({ value, valuation }) => (window as any).renderView(value, valuation), {
    value,
    valuation,
  });
}
const valuation = {
  revision: 3,
  current: true,
  analysis: { horizon: "12 meses", risks: [], controls: [] },
  result: {
    risks: [
      { risk_id: "R1", inherent: "alto", projected: "alto", residual: "sin_resolver" },
      { risk_id: "R2", inherent: "medio", projected: "bajo", residual: "sin_resolver" },
    ],
  },
};
const document_ = {
  schema_version: 1,
  residual_risk_level: "medio",
  risks: [
    {
      risk_id: "R1",
      description: "[FICTICIA] Acceso indebido",
      inherent_level: "alto",
      residual_level: "bajo",
      residual_follow_up: "[FICTICIA] Revisar cada trimestre",
    },
    { risk_id: "R2", description: "[FICTICIA] Pérdida", inherent_level: "bajo" },
  ],
  measures: [],
};

test("la lectura muestra la conclusión global calculada y lo que la determina", async ({
  page,
}) => {
  await openView(page, document_, valuation);
  const note = page.getByRole("note", { name: "Conclusión residual global del documento" });
  // R1 concluyó Bajo; R2 sin concluir cuenta con su inherente guardado en el documento (Bajo).
  await expect(note).toContainText("Bajo");
  await expect(note).toContainText("nivel más alto entre los riesgos");
  await expect(note).toContainText("R1 (residual bajo)");
});
test("la lectura avisa si el inherente del documento difiere de la valoración vigente", async ({
  page,
}) => {
  await openView(page, document_, valuation);
  const detail = page.getByRole("region", { name: "Detalle del riesgo R2", exact: true });
  await detail.getByText("Fundamentos, evidencias y seguimiento de R2", { exact: true }).click();
  await expect(detail).toContainText("La valoración vigente indica «Medio»");
  const first = page.getByRole("region", { name: "Detalle del riesgo R1", exact: true });
  await first.getByText("Fundamentos, evidencias y seguimiento de R1", { exact: true }).click();
  await expect(first).not.toContainText("La valoración vigente indica");
  await expect(first).toContainText("[FICTICIA] Revisar cada trimestre");
});
test("un documento anterior no muestra conclusión calculada ni avisos del inherente", async ({
  page,
}) => {
  await openView(
    page,
    { schema_version: 1, residual_risk_level: "alto", risks: [{ risk_id: "R1" }], measures: [] },
    null
  );
  await expect(
    page.getByRole("note", { name: "Conclusión residual global del documento" })
  ).toHaveCount(0);
  await expect(page.getByText("La valoración vigente indica")).toHaveCount(0);
});
test("la revisión administrativa explica los motivos del residual por riesgo", async ({ page }) => {
  const issue = (field: string, code: string, category: string) => ({
    stage: "resolution",
    field,
    code,
    category,
    question_id: null,
  });
  await open(page, "renderIssues", [
    issue("risks.0.residual_level", "riesgo_residual_sin_resolver", "incompleto"),
    issue("risks.1.residual_level", "riesgo_residual_alto", "requiere_revision"),
    issue("risks.1.inherent_level", "riesgo_inherente_ausente", "incompleto"),
    issue("risks.0.residual_follow_up", "campo_obligatorio", "incompleto"),
  ]);
  await page.getByText("Documento EIPD", { exact: false }).first().click();
  await expect(page.getByText("Falta concluir el riesgo residual.").first()).toBeVisible();
  await expect(page.getByText("es alto o muy alto y requiere revisión").first()).toBeVisible();
  await expect(page.getByText("cuenta como Alto en la conclusión global").first()).toBeVisible();
  await expect(
    page.getByText("Campo: Riesgos › Elemento 1 › Nivel residual").first()
  ).toBeVisible();
  await expect(
    page.getByText("Campo: Riesgos › Elemento 2 › Nivel inherente").first()
  ).toBeVisible();
  await expect(
    page.getByText("Campo: Riesgos › Elemento 1 › Seguimiento del riesgo").first()
  ).toBeVisible();
  await expect(page.getByText("Campo pendiente de identificar")).toHaveCount(0);
  await expect(page.getByText("Hay un motivo pendiente de revisión")).toHaveCount(0);
});
