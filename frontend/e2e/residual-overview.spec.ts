import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let bundle: string;
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {EipdDocumentFields} from ${JSON.stringify(path.resolve("components/licitud/EipdDocumentFields.tsx"))};
function App({initial,valuation,hasValuation,step}){const [v,setV]=React.useState(initial);const props={value:v,onChange:setV,guided:true,activeStep:step};if(hasValuation)props.valuation=valuation;return React.createElement(EipdDocumentFields,props)}
window.renderStep=(initial,valuation,hasValuation,step=5)=>createRoot(document.getElementById("root")).render(React.createElement(App,{initial,valuation,hasValuation,step}));`
  );
});
const doc = {
  schema_version: 1,
  risks: [
    { risk_id: "R1", description: "[FICTICIA] Acceso indebido", residual_assessment_analysis: "x" },
    { risk_id: "R2", description: "[FICTICIA] Pérdida" },
  ],
  measures: [
    { measure_id: "M1", risk_ids: ["R1"], implemented: { answer: "pendiente" } },
    { measure_id: "M2", risk_ids: ["R1", "R2"], implemented: { answer: "no" } },
  ],
};
const valuation = (current: boolean) => ({
  id: "v1",
  revision: 2,
  current,
  analysis: { methodology: "CUMPLEIA-CUALITATIVA-1", horizon: "12 meses", risks: [], controls: [] },
  result: {
    risks: [
      { risk_id: "R1", inherent: "alto", projected: "alto", residual: "sin_resolver" },
      { risk_id: "R2", inherent: "medio", projected: "bajo", residual: "bajo" },
    ],
    worst_residual: "alto",
    unresolved: true,
    can_confirm: false,
    activation: "deshabilitada",
  },
});
async function setup(page: Page, initial: unknown, valuation?: unknown, provided = true, step = 5) {
  await page.setContent(
    '<main class="licitud-ui" style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>'
  );
  // Sin el CSS real de la app no se aplican las clases de Tailwind: el layout solo se comprueba con él.
  if (process.env.CUMPLEIA_PREVIEW_CSS)
    await page.addStyleTag({ path: process.env.CUMPLEIA_PREVIEW_CSS });
  await page.addScriptTag({ content: bundle });
  await page.evaluate(
    ({ initial, valuation, provided, step }) =>
      (window as any).renderStep(initial, valuation, provided, step),
    { initial, valuation, provided, step }
  );
}
const level = (page: Page) => page.getByLabel("Nivel del riesgo residual", { exact: true });
const overview = (page: Page) =>
  page.getByRole("table", { name: "Riesgo residual por riesgo", exact: true });

test("muestra el residual, las medidas y su implementación de cada riesgo", async ({ page }) => {
  await setup(page, doc, valuation(true));
  const rows = overview(page).getByRole("row");
  await expect(rows.filter({ hasText: "R1" })).toContainText("Alto");
  await expect(rows.filter({ hasText: "R1" })).toContainText("M1: Pendiente; M2: No");
  await expect(rows.filter({ hasText: "R1" })).toContainText("Registrado");
  await expect(rows.filter({ hasText: "R2" })).toContainText("Bajo");
  await expect(rows.filter({ hasText: "R2" })).toContainText("M2: No");
  await expect(rows.filter({ hasText: "R2" })).toContainText("Sin registrar");
  await expect(page.getByText("Valoración guardada, revisión 2.")).toBeVisible();
  await expect(
    overview(page).getByRole("columnheader", {
      name: "Análisis del riesgo residual (Describir riesgos)",
      exact: true,
    })
  ).toBeVisible();
  await expect(
    page.getByText("se completa dentro de cada riesgo, en la sección Describir riesgos", {
      exact: false,
    })
  ).toBeVisible();
});
test("«No alto» con un riesgo alto avisa cuál; «Alto» lo respeta; no bloquea", async ({ page }) => {
  await setup(page, doc, valuation(true));
  await expect(page.getByText("Elegiste", { exact: false })).toHaveCount(0);
  await level(page).selectOption("no_alto");
  await expect(page.getByText("residual alto o muy alto en: R1", { exact: false })).toBeVisible();
  await expect(level(page)).toHaveValue("no_alto");
  await level(page).selectOption("alto");
  await expect(page.getByText("Elegiste", { exact: false })).toHaveCount(0);
  await level(page).selectOption("sin_resolver");
  await expect(page.getByText("Elegiste", { exact: false })).toHaveCount(0);
});
test("«Alto» sin ningún residual alto pide revisar la coincidencia", async ({ page }) => {
  const low = valuation(true);
  low.result.risks[0].projected = "bajo";
  await setup(page, doc, low);
  await level(page).selectOption("alto");
  await expect(page.getByText("no muestra residual alto en ningún riesgo")).toBeVisible();
});
test("sin valoración vigente no muestra niveles y «No alto» lo advierte", async ({ page }) => {
  await setup(page, doc, null);
  await expect(overview(page).getByRole("row").filter({ hasText: "R1" })).toContainText(
    "Sin valoración"
  );
  await level(page).selectOption("no_alto");
  await expect(page.getByText("no hay una valoración vigente", { exact: false })).toBeVisible();
});
test("una valoración histórica no se presenta como actual", async ({ page }) => {
  await setup(page, doc, valuation(false));
  await expect(page.getByText("es histórica", { exact: false })).toBeVisible();
  await expect(overview(page).getByRole("row").filter({ hasText: "R1" })).toContainText(
    "No vigente"
  );
  await level(page).selectOption("no_alto");
  await expect(page.getByText("no hay una valoración vigente", { exact: false })).toBeVisible();
});
test("sin consulta de valoración no aparece la tabla ni los avisos", async ({ page }) => {
  await setup(page, doc, undefined, false);
  await expect(overview(page)).toHaveCount(0);
  await level(page).selectOption("no_alto");
  await expect(page.getByText("Elegiste", { exact: false })).toHaveCount(0);
});
test("sin riesgos registrados lo explica", async ({ page }) => {
  await setup(page, { schema_version: 1, risks: [], measures: [] }, valuation(true));
  await expect(page.getByText("Aún no hay riesgos registrados", { exact: false })).toBeVisible();
});
test("el último paso reúne la normativa consultada y la consulta a la Agencia, con su ayuda", async ({
  page,
}) => {
  await setup(page, doc, valuation(true), true, 6);
  // La conclusión del residual y su tabla viven en el paso anterior.
  await expect(overview(page)).toHaveCount(0);
  await expect(level(page)).toHaveCount(0);
  await expect(
    page.getByText("Normativa y orientaciones consultadas", { exact: true })
  ).toBeVisible();
  await expect(
    page.getByText("Consulta a la Agencia de Protección de Datos Personales", { exact: true })
  ).toBeVisible();
  await expect(page.getByText("Es facultativo.", { exact: false })).toBeVisible();
  await expect(page.getByText("«No identificadas»", { exact: false })).toBeVisible();
  await expect(
    page.getByLabel(
      "Consulta a la Agencia de Protección de Datos Personales — Estado de consulta",
      {
        exact: true,
      }
    )
  ).toBeVisible();
  await expect(page.getByText("Consulta a la autoridad", { exact: false })).toHaveCount(0);
});
test("el paso del residual ya no contiene la normativa ni la consulta", async ({ page }) => {
  await setup(page, doc, valuation(true));
  await expect(level(page)).toBeVisible();
  await expect(
    page.getByText("Normativa y orientaciones consultadas", { exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByText("vuelve aquí a actualizar la conclusión", { exact: false })
  ).toBeVisible();
});
for (const width of [1280, 390, 320]) {
  test(`la tabla se desplaza dentro de su región sin desbordar la página a ${width}px`, async ({
    page,
  }) => {
    test.skip(!process.env.CUMPLEIA_PREVIEW_CSS, "Requiere el CSS real de la app");
    await page.setViewportSize({ width, height: 900 });
    await setup(page, doc, valuation(true));
    await level(page).selectOption("no_alto");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
    await expect(
      page.getByRole("region", {
        name: "Riesgo residual por riesgo; desplazamiento horizontal",
        exact: true,
      })
    ).toBeVisible();
  });
}
