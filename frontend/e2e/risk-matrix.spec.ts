import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";
import {
  reductionAdvice,
  residualReasons,
  rowToProbability,
  stageLock,
  documentMeasures,
} from "../lib/licitud/risk-matrix";
import { blankControl, blankRisk } from "../lib/api/assessment-support";

const org = "a0000000-0000-0000-0000-000000000001",
  tid = "a0000000-0000-0000-0000-000000000002",
  aid = "a0000000-0000-0000-0000-000000000003";
const row = {
  status: "borrador",
  eipd_resolution_assessment: {
    risks: [
      { risk_id: "R1", description: "[FICTICIA] Acceso indebido a fichas" },
      { risk_id: "R2", description: "[FICTICIA] Conservación excesiva" },
    ],
    measures: [
      { measure_id: "M1", risk_ids: ["R1"], implemented: { answer: "si" } },
      { measure_id: "M2", risk_ids: ["R2"], implemented: { answer: "pendiente" } },
    ],
  },
};
const cell = (p: number, i: number) => {
  const levels = [
    ["Bajo", "Bajo", "Medio", "Alto"],
    ["Bajo", "Medio", "Alto", "Alto"],
    ["Medio", "Alto", "Alto", "Muy alto"],
    ["Alto", "Alto", "Muy alto", "Muy alto"],
  ];
  return `Probabilidad ${["Baja", "Media", "Alta", "Muy alta"][p - 1]}, impacto ${["Bajo", "Moderado", "Grave", "Muy grave"][i - 1]}: nivel ${levels[p - 1][i - 1]}`;
};

test("lógica: el residual actual exige inherente y controles verificados", () => {
  const measures = documentMeasures(row.eipd_resolution_assessment.measures);
  const risk = { ...blankRisk("R1"), harm: "x" };
  expect(rowToProbability(0)).toBe(4);
  expect(rowToProbability(3)).toBe(1);
  const closed = residualReasons(risk, measures, [blankControl("M1")]);
  expect(closed[0]).toMatch(/inherente/);
  expect(closed.join(" ")).toMatch(/Control M1: falta marcarla como verificada/);
  expect(closed.join(" ")).toMatch(/referencias de evidencia/);
  expect(closed.join(" ")).not.toMatch(/declarar su implementación/);
  const ready = {
    ...risk,
    inherent: { probability: 3 as const, impact: 3 as const, rationale: "x" },
  };
  const control = {
    ...blankControl("M1"),
    status: "verificada" as const,
    evidence_references: ["SIMULADA-1"],
    rationale: "x",
  };
  expect(residualReasons(ready, measures, [control])).toEqual([]);
  expect(stageLock("residual", ready, measures, [control]).locked).toBe(false);
  expect(stageLock("residual", ready, measures, [blankControl("M1")]).locked).toBe(true);
  expect(stageLock("projected", risk, measures, []).locked).toBe(false);
  // Sin medidas asociadas no hay nada que verificar.
  expect(residualReasons({ ...ready, risk_id: "R9" }, measures, []).join(" ")).toMatch(
    /no tiene medidas asociadas/
  );
});
test("lógica: reducir una dimensión exige un control eficaz en ella", () => {
  const measures = documentMeasures(row.eipd_resolution_assessment.measures);
  const risk = {
    ...blankRisk("R1"),
    inherent: { probability: 3 as const, impact: 3 as const, rationale: "x" },
    residual: { probability: 2 as const, impact: 3 as const, rationale: "x" },
  };
  expect(reductionAdvice(risk, measures, [blankControl("M1")])).toHaveLength(1);
  const effective = {
    ...blankControl("M1"),
    dimension: "ambos" as const,
    effectiveness: "parcial" as const,
  };
  expect(reductionAdvice(risk, measures, [effective])).toEqual([]);
});

let script: string;
test.beforeAll(async () => {
  script = await browserBundle(`
 import React from "react";import {createRoot} from "react-dom/client";
 import {AssessmentSupportPanel} from ${JSON.stringify(path.resolve("components/licitud/AssessmentSupportPanel.tsx"))};
 const root=createRoot(document.getElementById("root"));
 window.show=(row,readOnly=false)=>root.render(React.createElement(AssessmentSupportPanel,{organizationId:${JSON.stringify(org)},treatmentId:${JSON.stringify(tid)},assessmentId:${JSON.stringify(aid)},token:async()=>"PRUEBA",row,readOnly,blocked:false,refreshVersion:0,mode:"risks",hidden:false,onSaved:()=>{},onLoaded:()=>{},onDirty:()=>{}}));
 `);
});
async function setup(page: Page, readOnly = false) {
  const writes: any[] = [];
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
  await page.route("http://localhost/__matrix-test", (r) =>
    r.fulfill({ body: '<div id="root"></div>', contentType: "text/html" })
  );
  await page.route("http://test.invalid/**", async (r) => {
    const headers = { "access-control-allow-origin": "*" };
    if (r.request().method() === "OPTIONS")
      return r.fulfill({
        status: 204,
        headers: {
          ...headers,
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "GET,POST",
        },
      });
    if (r.request().method() === "GET")
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        headers,
        body: JSON.stringify(state),
      });
    const body = r.request().postDataJSON();
    writes.push(body);
    state.risk_evaluation = {
      id: aid,
      revision: 1,
      current: true,
      analysis: body.analysis,
      result: {
        risks: [],
        worst_residual: "sin_resolver",
        unresolved: true,
        can_confirm: false,
        activation: "deshabilitada",
      },
    };
    return r.fulfill({
      status: 201,
      contentType: "application/json",
      headers,
      body: JSON.stringify(state),
    });
  });
  await page.goto("http://localhost/__matrix-test");
  await page.addScriptTag({ content: script });
  await page.evaluate(([r, ro]) => (window as any).show(r, ro), [row, readOnly] as const);
  await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Elegir riesgo R1", exact: true })).toBeVisible();
  return { writes };
}
const chips = (page: Page, risk: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: `Elegir riesgo ${risk}` }) });

test("un clic coloca el riesgo, actualiza sus chips y se guarda con la misma forma de siempre", async ({
  page,
}) => {
  const { writes } = await setup(page);
  await expect(chips(page, "R1")).toContainText("1. Sin valorar");
  await page.getByRole("button", { name: cell(2, 3), exact: true }).click();
  await expect(page.getByRole("button", { name: cell(2, 3), exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(chips(page, "R1")).toContainText("1. Alto");
  await expect(page.getByTestId("chosen-level")).toHaveText("Alto");
  await page.getByLabel("R1 — Daño potencial a las personas", { exact: true }).fill("[FICTICIA] x");
  await page
    .getByLabel("R1 — Inherente, antes de controles — Fundamento", { exact: true })
    .fill("[FICTICIA] y");
  await page.getByRole("button", { name: "Guardar valoración de riesgos", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Valoración guardada");
  expect(writes[0].analysis.risks[0].inherent).toEqual({
    probability: 2,
    impact: 3,
    rationale: "[FICTICIA] y",
  });
});

test("quitar valoración borra el punto y conserva el fundamento", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: cell(3, 2), exact: true }).click();
  await page
    .getByLabel("R1 — Inherente, antes de controles — Fundamento", { exact: true })
    .fill("[FICTICIA] texto");
  await page.getByRole("button", { name: "Quitar valoración", exact: true }).click();
  await expect(chips(page, "R1")).toContainText("1. Sin valorar");
  await expect(
    page.getByLabel("R1 — Inherente, antes de controles — Fundamento", { exact: true })
  ).toHaveValue("[FICTICIA] texto");
});

test("las listas y la matriz muestran la misma valoración", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: cell(4, 1), exact: true }).click();
  await page.getByText("Elegir con listas (R1)", { exact: true }).click();
  const prob = page.getByLabel("R1 — Inherente, antes de controles — Probabilidad", {
    exact: true,
  });
  await expect(prob).toHaveValue("4");
  await page
    .getByLabel("R1 — Inherente, antes de controles — Impacto", { exact: true })
    .selectOption("4");
  await expect(page.getByRole("button", { name: cell(4, 4), exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(chips(page, "R1")).toContainText("1. Muy alto");
});

test("arrastrar un riesgo a una celda lo elige y lo valora en la etapa activa", async ({
  page,
}) => {
  await setup(page);
  await page.getByRole("button", { name: "2. Residual previsto", exact: true }).click();
  await chips(page, "R2").dragTo(page.getByRole("button", { name: cell(1, 1), exact: true }));
  await expect(chips(page, "R2")).toContainText("2. Bajo");
  await expect(chips(page, "R1")).toContainText("2. Sin valorar");
  await expect(page.getByRole("button", { name: "Elegir riesgo R2", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

test("el residual actual verificado está bloqueado con su razón hasta verificar los controles", async ({
  page,
}) => {
  const { writes } = await setup(page);
  const stage3 = page.getByRole("button", { name: /^3\. Residual actual verificado/ });
  await expect(stage3).toContainText("Bloqueada");
  // aria-disabled: sigue siendo pulsable para poder leer por qué está bloqueada.
  await stage3.click({ force: true });
  await expect(page.getByText("Valora primero el riesgo inherente.")).toBeVisible();
  await expect(page.getByText(/Control M1: falta marcarla como verificada/)).toBeVisible();
  await page.getByRole("button", { name: cell(3, 3), exact: true }).click({ force: true });
  await expect(chips(page, "R1")).toContainText("3. Sin valorar");
  await page.getByRole("button", { name: "Abrir controles y verificación", exact: true }).click();
  await expect(page.getByLabel("M1 — Estado de verificación", { exact: true })).toBeVisible();
  // Con inherente y controles completos, la etapa se desbloquea.
  await page.getByRole("button", { name: "1. Inherente", exact: true }).click();
  await page.getByRole("button", { name: cell(3, 3), exact: true }).click();
  await page.getByLabel("M1 — Estado de verificación", { exact: true }).selectOption("verificada");
  await page.getByLabel("M1 — Dimensión de mitigación", { exact: true }).selectOption("ambos");
  await page.getByLabel("M1 — Eficacia cualitativa", { exact: true }).selectOption("parcial");
  await page.getByLabel("M1 — Fundamento de mitigación", { exact: true }).fill("[FICTICIA] a");
  await page
    .getByLabel("M1 — Referencias de evidencia o anexos, una por línea", { exact: true })
    .fill("SIMULADA-1");
  await expect(stage3).not.toContainText("Bloqueada");
  await stage3.click();
  await page.getByRole("button", { name: cell(2, 3), exact: true }).click();
  await expect(chips(page, "R1")).toContainText("3. Alto");
  expect(writes).toHaveLength(0);
});

test("reducir sin un control eficaz en esa dimensión se avisa antes de guardar", async ({
  page,
}) => {
  await setup(page);
  await page.getByRole("button", { name: cell(3, 3), exact: true }).click();
  await page.getByText("Controles y verificación (2)", { exact: false }).click();
  await page.getByLabel("M1 — Estado de verificación", { exact: true }).selectOption("verificada");
  await page.getByLabel("M1 — Dimensión de mitigación", { exact: true }).selectOption("impacto");
  await page.getByLabel("M1 — Eficacia cualitativa", { exact: true }).selectOption("parcial");
  await page.getByLabel("M1 — Fundamento de mitigación", { exact: true }).fill("[FICTICIA] a");
  await page
    .getByLabel("M1 — Referencias de evidencia o anexos, una por línea", { exact: true })
    .fill("SIMULADA-1");
  await page.getByRole("button", { name: /^3\. Residual actual verificado/ }).click();
  await page.getByRole("button", { name: cell(2, 3), exact: true }).click();
  await expect(page.getByText(/Reducir la probabilidad exige un control/)).toBeVisible();
  await page.getByRole("button", { name: cell(3, 2), exact: true }).click();
  await expect(page.getByText(/Reducir la probabilidad exige/)).toHaveCount(0);
  await expect(page.getByText(/Reducir el impacto exige/)).toHaveCount(0);
});

test("el teclado recorre la matriz con flechas y elige con Enter", async ({ page }) => {
  await setup(page);
  await page.getByRole("button", { name: cell(4, 1), exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: cell(3, 2), exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(chips(page, "R1")).toContainText("1. Alto");
});

test("sin permiso de escritura la matriz no cambia nada", async ({ page }) => {
  const { writes } = await setup(page, true);
  await expect(page.getByRole("button", { name: cell(2, 3), exact: true })).toBeDisabled();
  expect(writes).toHaveLength(0);
});
