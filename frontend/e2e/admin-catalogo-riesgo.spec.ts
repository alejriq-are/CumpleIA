import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;

test.beforeAll(async () => {
  const component = path.resolve("components/admin/CatalogoRiesgo.tsx");
  script = await browserBundle(`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {CatalogoRiesgo} from ${JSON.stringify(component)};
    const q = (id, risk, criterion, name, text, extra = {}) => ({
      id, article:"Art. 1", text, nature:"obligacion_legal", nature_label:"Exigencia legal general",
      applies_if:"all", applies_label:"Todas", base_risk:risk, criterion, criterion_name:name,
      rationale: criterion ? "Fundamento de " + id : null, needs_validation: criterion ? false : null,
      ...extra,
    });
    const full = () => ({
      catalog_version:"1.1.0-prototipo-dos-etapas", catalog_status:"borrador_para_revision_juridica",
      basis_status:"borrador_para_revision_juridica",
      basis_disclaimer:"Criterios y fundamentos propuestos por CumpleIA. No es un criterio jurídico aprobado.",
      criteria:[
        {code:"A1", level:"alto", name:"Sustento del tratamiento", when:"deja el tratamiento sin base de licitud"},
        {code:"M3", level:"medio", name:"Complemento de otra obligación", when:"detalla una obligación principal"},
      ],
      totals:{questions:4, alto:2, medio:2, bajo:0, to_validate:1},
      sections:[
        {id:"S01", title:"Ámbito y principios", articles:"Art. 1", questions:[
          q("S01-001","alto","A1","Sustento del tratamiento","Pregunta sobre licitud de cada finalidad"),
          q("S01-002","medio","M3","Complemento de otra obligación","Pregunta sobre rectificación", {needs_validation:true}),
        ]},
        {id:"S02", title:"Derechos", articles:"Art. 4", questions:[
          q("S02-001","alto","A1","Sustento del tratamiento","Pregunta sobre acceso del titular", {applies_label:"Usa consentimiento"}),
          q("S02-002","medio","M3","Complemento de otra obligación","Pregunta sobre portabilidad"),
        ]},
      ],
    });
    window.demo = {mode:"full", calls:0};
    const load = async () => {
      window.demo.calls += 1;
      if (window.demo.mode === "fail") throw new Error("Requiere rol superadmin");
      const data = full();
      if (window.demo.mode === "sin-fundamento") {
        data.basis_status = null; data.basis_disclaimer = null; data.criteria = [];
        data.sections.forEach(s => s.questions.forEach(x => {
          x.criterion = null; x.criterion_name = null; x.rationale = null; x.needs_validation = null;
        }));
        data.totals.to_validate = 0;
      }
      return data;
    };
    window.mount = () => createRoot(document.getElementById("root")).render(
      React.createElement(CatalogoRiesgo, {load}));
  `);
});

async function open(page: Page, mode = "full") {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await page.evaluate((m) => {
    const w = window as unknown as { demo: { mode: string }; mount: () => void };
    w.demo.mode = m;
    w.mount();
  }, mode);
}

test("muestra el aviso de borrador, los totales y los criterios", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: "Catálogo de la autoevaluación" })).toBeVisible();
  await expect(page.getByTestId("catalogo-aviso")).toContainText(
    "Borrador para revisión jurídica. Criterios y fundamentos propuestos"
  );
  const totals = page.getByTestId("catalogo-totales");
  await expect(totals).toContainText("Preguntas");
  await expect(totals).toContainText("A validar");
  await expect(page.getByTestId("catalogo-conteo")).toHaveText("Mostrando 4 de 4 preguntas.");
  await page.getByText("Criterios de riesgo propuestos (2)").click();
  const legend = page.locator("details");
  await expect(legend).toContainText("A1 · Sustento del tratamiento (Alto)");
  await expect(legend).toContainText("deja el tratamiento sin base de licitud");
  const q = page.getByTestId("pregunta-S01-001");
  await expect(q).toContainText("Riesgo base: Alto");
  await expect(q).toContainText("A1 · Sustento del tratamiento");
  await expect(q).toContainText("Fundamento propuesto: Fundamento de S01-001");
  await expect(page.getByTestId("pregunta-S02-001")).toContainText("Se aplica: Usa consentimiento");
});

test("filtra por riesgo, criterio, sección, «A validar» y texto", async ({ page }) => {
  await open(page);
  const count = page.getByTestId("catalogo-conteo");
  await page.getByLabel("Riesgo base").selectOption("alto");
  await expect(count).toHaveText("Mostrando 2 de 4 preguntas.");
  await expect(page.getByTestId("pregunta-S01-002")).toHaveCount(0);
  await page.getByLabel("Riesgo base").selectOption("");
  await page.getByLabel("Criterio").selectOption("M3");
  await expect(count).toHaveText("Mostrando 2 de 4 preguntas.");
  await page.getByLabel("Criterio").selectOption("");
  await page.getByLabel("Sección").selectOption("S02");
  await expect(count).toHaveText("Mostrando 2 de 4 preguntas.");
  await expect(page.getByTestId("pregunta-S01-001")).toHaveCount(0);
  await page.getByLabel("Sección").selectOption("");
  await page.getByLabel("Solo las marcadas «A validar»").check();
  await expect(count).toHaveText("Mostrando 1 de 4 preguntas.");
  await expect(page.getByTestId("pregunta-S01-002")).toContainText("A validar");
  await page.getByLabel("Solo las marcadas «A validar»").uncheck();
  await page.getByLabel("Buscar").fill("portabilidad");
  await expect(count).toHaveText("Mostrando 1 de 4 preguntas.");
  await page.getByLabel("Buscar").fill("no existe esta frase");
  await expect(page.getByTestId("catalogo-vacio")).toBeVisible();
});

test("sin fundamentos para la versión muestra solo el riesgo base", async ({ page }) => {
  await open(page, "sin-fundamento");
  await expect(page.getByTestId("catalogo-aviso")).toContainText("No hay fundamentos redactados");
  await expect(page.getByTestId("pregunta-S01-001")).toContainText("Sin fundamento redactado.");
  await expect(page.getByTestId("pregunta-S01-001")).toContainText("Riesgo base: Alto");
  await expect(page.getByText("Criterios de riesgo propuestos")).toHaveCount(0);
});

test("si la consulta falla, lo dice", async ({ page }) => {
  await open(page, "fail");
  await expect(page.getByRole("alert")).toContainText("Requiere rol superadmin");
});
