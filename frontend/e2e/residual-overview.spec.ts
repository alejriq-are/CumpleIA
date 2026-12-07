import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let bundle: string;
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {EipdDocumentFields, eipdIssueRoot} from ${JSON.stringify(path.resolve("components/licitud/EipdDocumentFields.tsx"))};
window.eipdIssueRoot=eipdIssueRoot;window.lastDoc=null;function App({initial,valuation,hasValuation,step}){const [v,setV]=React.useState(initial);const props={value:v,onChange:(n)=>{window.lastDoc=n;setV(n)},guided:true,activeStep:step};if(hasValuation)props.valuation=valuation;return React.createElement(EipdDocumentFields,props)}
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
  await expect(rows.filter({ hasText: "R1" })).toContainText("Sin concluir");
  await expect(rows.filter({ hasText: "R2" })).toContainText("Bajo");
  await expect(rows.filter({ hasText: "R2" })).toContainText("M2: No");
  await expect(rows.filter({ hasText: "R2" })).toContainText("Sin concluir");
  await expect(page.getByText("Valoración guardada, revisión 2.")).toBeVisible();
  await expect(
    overview(page).getByRole("columnheader", {
      name: "Conclusión de este riesgo",
      exact: true,
    })
  ).toBeVisible();
  await expect(
    page.getByText("La conclusión de cada riesgo se registra en las fichas", { exact: false })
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

const ficha = (page: Page, id: string) => page.getByRole("group", { name: id, exact: true });
const lastDoc = (page: Page) => page.evaluate(() => (window as any).lastDoc);

test("el global es el nivel más alto; el inherente viene de Valorar riesgos y no se edita aquí", async ({
  page,
}) => {
  await setup(page, doc, valuation(true));
  await expect(page.getByRole("region", { name: "Conclusión residual por riesgo" })).toBeVisible();
  await expect(ficha(page, "R1")).toBeVisible();
  await expect(ficha(page, "R2")).toBeVisible();
  await expect(
    page.getByText("cuenta en la conclusión global con su nivel inherente", { exact: false })
  ).toBeVisible();
  // El inherente solo se muestra: no hay selector para declararlo de nuevo.
  await expect(page.getByLabel("Nivel inherente de R2", { exact: true })).toHaveText(
    /Nivel inherente:\s*Medio \(según Valorar riesgos\)/
  );
  await expect(page.locator("select[aria-label^='Nivel inherente']")).toHaveCount(0);
  // Modo anterior: sin conclusiones por riesgo el global se elige a mano (solo las 3 opciones de antes).
  await expect(level(page)).toBeVisible();
  await expect(level(page).locator("option")).toHaveText([
    "Sin declarar",
    "No alto",
    "Alto",
    "Sin resolver",
  ]);
  expect(await page.evaluate(() => (window as any).lastDoc)).toBeNull();
  const r1 = page.getByLabel("Nivel residual de R1", { exact: true });
  const r2 = page.getByLabel("Nivel residual de R2", { exact: true });
  await expect(r1.locator("option")).toHaveText([
    "Sin concluir",
    "Bajo",
    "Medio",
    "Alto",
    "Muy alto",
    "Sin resolver",
  ]);
  await r1.selectOption("bajo");
  // Al concluir un riesgo se copia el inherente de la valoración a todos los riesgos.
  expect((await lastDoc(page)).risks.map((r: any) => r.inherent_level)).toEqual(["alto", "medio"]);
  // R2 sin concluir cuenta con su inherente (Medio): el global es Medio.
  const computed = page.getByRole("status", { name: "Nivel del riesgo residual", exact: true });
  await expect(computed).toContainText("Medio (calculado)");
  await expect(computed).toContainText("R2 (sin concluir, nivel inherente medio)");
  await expect(ficha(page, "R2")).toContainText("su nivel inherente, porque aún no tiene medidas");
  await expect(page.locator("select[aria-label='Nivel del riesgo residual']")).toHaveCount(0);
  expect((await lastDoc(page)).residual_risk_level).toBe("medio");
  await r2.selectOption("sin_resolver");
  await expect(computed).toContainText("Medio (calculado)");
  await expect(computed).toContainText("R2 (sin resolver, nivel inherente medio)");
  // El residual concluido manda sobre el inherente.
  await r2.selectOption("bajo");
  await expect(computed).toContainText("Bajo (calculado)");
  expect((await lastDoc(page)).residual_risk_level).toBe("bajo");
  await r2.selectOption("muy_alto");
  await expect(computed).toContainText("Muy alto (calculado)");
  await expect(computed).toContainText("R2 (residual muy alto)");
  expect((await lastDoc(page)).residual_risk_level).toBe("muy_alto");
});
test("sin valoración vigente el riesgo sin inherente cuenta como Alto y se avisa", async ({
  page,
}) => {
  await setup(page, doc, null);
  await expect(page.locator("select[aria-label^='Nivel inherente']")).toHaveCount(0);
  await expect(ficha(page, "R2")).toContainText("no tiene nivel inherente valorado");
  await page.getByLabel("Nivel residual de R1", { exact: true }).selectOption("bajo");
  const computed = page.getByRole("status", { name: "Nivel del riesgo residual", exact: true });
  await expect(computed).toContainText("Alto (calculado)");
  await expect(computed).toContainText("R2 (sin concluir y sin nivel inherente: se asume alto)");
  expect((await lastDoc(page)).risks.map((r: any) => r.inherent_level)).toEqual([
    undefined,
    undefined,
  ]);
});
test("con la valoración no vigente se conserva el último inherente copiado y se avisa", async ({
  page,
}) => {
  const saved = {
    ...doc,
    risks: [
      { ...doc.risks[0], residual_level: "bajo", inherent_level: "alto" },
      { ...doc.risks[1], inherent_level: "bajo" },
    ],
  };
  await setup(page, saved, valuation(false));
  await expect(page.getByLabel("Nivel inherente de R2", { exact: true })).toContainText(
    "se conserva el último nivel copiado"
  );
  const computed = page.getByRole("status", { name: "Nivel del riesgo residual", exact: true });
  await expect(computed).toContainText("Bajo (calculado)");
});
test("con la valoración vigente, un documento ya por riesgo se mantiene al día", async ({
  page,
}) => {
  const saved = {
    ...doc,
    risks: [
      { ...doc.risks[0], residual_level: "bajo", inherent_level: "alto" },
      { ...doc.risks[1], inherent_level: "bajo" },
    ],
  };
  await setup(page, saved, valuation(true));
  await expect.poll(async () => (await lastDoc(page))?.risks[1].inherent_level).toBe("medio");
  await expect(
    page.getByRole("status", { name: "Nivel del riesgo residual", exact: true })
  ).toContainText("Medio (calculado)");
});
test("fundamento y seguimiento se guardan dentro de cada riesgo", async ({ page }) => {
  await setup(page, doc, valuation(true));
  await page.getByLabel("Seguimiento de R2", { exact: true }).fill("[FICTICIA] Revisar en 6 meses");
  await page.getByLabel("Fundamento del residual de R2", { exact: true }).fill("[FICTICIA] Base");
  const risks = (await lastDoc(page)).risks;
  expect(risks[1]).toMatchObject({
    risk_id: "R2",
    residual_follow_up: "[FICTICIA] Revisar en 6 meses",
    residual_assessment_analysis: "[FICTICIA] Base",
  });
  expect(risks[0].residual_assessment_analysis).toBe("x");
  // Sin nivel elegido no se activa el cálculo: se conserva la conclusión global manual.
  expect((await lastDoc(page)).residual_risk_level).toBeUndefined();
});
test("la valoración es una referencia: avisa si el nivel es menor y ofrece usarla", async ({
  page,
}) => {
  await setup(page, doc, valuation(true));
  const r1 = page.getByLabel("Nivel residual de R1", { exact: true });
  await expect(ficha(page, "R1")).toContainText("residual previsto Alto");
  await r1.selectOption("bajo");
  await expect(
    page.getByText("R1: concluiste «Bajo», pero la valoración guardada muestra «Alto»", {
      exact: false,
    })
  ).toBeVisible();
  await page.getByRole("button", { name: "Usar el nivel de la valoración para R1" }).click();
  await expect(r1).toHaveValue("alto");
  await expect(page.getByText("concluiste", { exact: false })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Usar el nivel de la valoración para R1" })
  ).toHaveCount(0);
  expect((await lastDoc(page)).risks[0].residual_level).toBe("alto");
});
test("sin valoración vigente, un residual bajo o medio advierte", async ({ page }) => {
  await setup(page, doc, null);
  await page.getByLabel("Nivel residual de R2", { exact: true }).selectOption("medio");
  await expect(
    page.getByText("R2: concluiste «Medio», pero no hay una valoración vigente", { exact: false })
  ).toBeVisible();
});
test("Describir riesgos ya no pide el residual: se concluye en su sección", async ({ page }) => {
  await setup(page, doc, valuation(true), true, 2);
  await expect(page.getByLabel("Riesgos 1 — Descripción", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Riesgos 1 — Fundamento del riesgo residual")).toHaveCount(0);
  await expect(page.getByLabel("Riesgos 1 — Nivel residual de este riesgo")).toHaveCount(0);
  await expect(page.getByLabel("Riesgos 1 — Seguimiento de este riesgo")).toHaveCount(0);
});
test("los pendientes del residual por riesgo llevan a la sección del residual", async ({
  page,
}) => {
  await setup(page, doc, valuation(true));
  const roots = await page.evaluate(() => {
    const f = (window as any).eipdIssueRoot;
    return [
      f("risks.0.residual_level"),
      f("risks.1.residual_follow_up"),
      f("risks.0.impact_analysis"),
      f("risks.0.residual_assessment_analysis"),
      f("residual_risk_level"),
      f("measures.0.risk_ids"),
      f("risks.1.inherent_level"),
    ];
  });
  expect(roots).toEqual([
    "residual_risk_level",
    "residual_risk_level",
    "risks",
    "residual_risk_level",
    "residual_risk_level",
    "measures",
    "residual_risk_level",
  ]);
});
