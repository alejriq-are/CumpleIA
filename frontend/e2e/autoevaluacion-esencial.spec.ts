import { test, expect } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;

test.beforeAll(async () => {
  const component = path.resolve("components/autoevaluacion/EsencialWorkspace.tsx");
  script = await browserBundle(`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {ApiError} from ${JSON.stringify(path.resolve("lib/api/client.ts"))};
    import {EsencialWorkspace} from ${JSON.stringify(component)};
    const params = new URLSearchParams(window.location.search);
    const catalog = {
      catalog_version:"1.1.0-prototipo-dos-etapas", catalog_status:"borrador_para_revision_juridica",
      legal_caveat:"Catálogo en borrador para revisión jurídica.",
      help_disclaimer:"Ayuda orientativa. No es asesoría legal ni compromete la validez jurídica de tu respuesta.",
      sections:[{id:"s1", title:"Principios", articles:"Arts. 3 y 4", questions:[
        {id:"q1", article:"Art. 3", text:"¿Informas para qué usas los datos?",
          help:{meaning:"Consulta si avisas el fin de uso.", examples:["Un aviso en el formulario web."], partial:"Avisas solo en algunos canales."}},
        {id:"q2", article:"Art. 4", text:"¿Conservas los datos solo el tiempo necesario?"}]}],
    };
    const state = {
      commercial: window.__initial ?? null,
      answers: [],
      calls: [],
      failPut: null,
      notice: "2026-12-borrador-1",
    };
    window.demo = state;
    const evaluation = () => {
      const a = state.answers;
      const c = (v) => a.filter(x => x.answer === v).length;
      const yes=c("yes"), partial=c("partial"), no=c("no"), na=c("na");
      const base = yes+partial+no;
      return {id:"e1", catalog_version:catalog.catalog_version, answers:a.slice(),
        index:{total:2, answered:a.length, yes, partial, no, na,
          value: base ? ((yes+0.5*partial)/base)*100 : null, provisional: a.length < 2}};
    };
    const api = {
      getCommercial: async () => ({data: state.commercial, current_notice_version: state.notice}),
      putCommercial: async (body) => {
        state.calls.push({kind:"commercial", body});
        if (state.failPut === "422") {
          throw new ApiError(422, "422", [{loc:["body","rut"], msg:"Value error, RUT no válido (revisa el dígito verificador)."}]);
        }
        state.commercial = {...body, notice_version: state.notice,
          notice_accepted_at:"2026-12-26T12:00:00Z", commercial_opt_in_at:null};
        return {data: state.commercial, current_notice_version: state.notice};
      },
      getCatalog: async () => catalog,
      getEvaluation: async () => evaluation(),
      putAnswer: async (qid, body) => {
        state.calls.push({kind:"answer", qid, body});
        const rest = state.answers.filter(x => x.question_id !== qid);
        state.answers = [...rest, {question_id:qid, answer:body.answer, note:body.note, updated_at:"2026-12-26T12:00:00Z"}];
        return evaluation();
      },
    };
    createRoot(document.getElementById("root")).render(React.createElement(EsencialWorkspace, {api}));
  `);
});

async function open(page: import("@playwright/test").Page, initial?: object) {
  await page.setContent('<div id="root"></div>');
  if (initial) {
    await page.addScriptTag({ content: `window.__initial = ${JSON.stringify(initial)};` });
  }
  await page.addScriptTag({ content: script });
}

const calls = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls);

const existing = {
  phone: "+56912345678",
  company_name: "Academia Horizonte SpA",
  rut: "76086428-5",
  industry: "Educación",
  size: "pequeña",
  notice_version: "2026-12-borrador-1",
  notice_accepted_at: "2026-12-26T12:00:00Z",
  commercial_opt_in: false,
  commercial_opt_in_at: null,
};

async function fillForm(page: import("@playwright/test").Page) {
  await page.getByLabel("Celular").fill("+56 9 1234 5678");
  await page.getByLabel("Nombre de la empresa").fill("Academia Horizonte SpA");
  await page.getByLabel("RUT de la empresa").fill("76.086.428-5");
  await page.getByLabel("Rubro").fill("Educación");
  await page.getByLabel("Tamaño de la empresa").selectOption("pequeña");
}

test("sin datos muestra el paso 1 con el texto legal como borrador", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: /Paso 1/ })).toBeVisible();
  await expect(page.getByText("Borrador pendiente de validación jurídica")).toBeVisible();
  await expect(
    page.getByLabel("He leído las condiciones del servicio y el aviso de privacidad")
  ).not.toBeChecked();
  await expect(
    page.getByLabel("Acepto que CumpleIA me contacte con información comercial")
  ).not.toBeChecked();
});

test("valida campos y exige aceptar antes de guardar", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Guardar y comenzar" }).click();
  await expect(
    page.getByText("Escribe un celular de 8 a 15 dígitos, con + opcional.")
  ).toBeVisible();
  await expect(page.getByText("Selecciona el tamaño de la empresa.")).toBeVisible();
  await expect(page.getByText("Para continuar, marca que leíste el texto.")).toBeVisible();
  expect(await calls(page)).toEqual([]);
});

test("guarda los datos y pasa a las preguntas", async ({ page }) => {
  await open(page);
  await fillForm(page);
  await page.getByLabel("He leído las condiciones del servicio y el aviso de privacidad").check();
  await page.getByRole("button", { name: "Guardar y comenzar" }).click();
  await expect(page.getByRole("heading", { name: "Autoevaluación esencial" })).toBeVisible();
  const [first] = (await calls(page)) as { body: Record<string, unknown> }[];
  expect(first.body).toMatchObject({
    accepts_notice: true,
    commercial_opt_in: false,
    size: "pequeña",
  });
  await expect(page.getByText("0 de 2")).toBeVisible();
});

test("muestra el error del servidor junto al campo", async ({ page }) => {
  await open(page);
  await page.evaluate(
    () => ((window as unknown as { demo: { failPut: string } }).demo.failPut = "422")
  );
  await fillForm(page);
  await page.getByLabel("He leído las condiciones del servicio y el aviso de privacidad").check();
  await page.getByRole("button", { name: "Guardar y comenzar" }).click();
  await expect(page.getByText("RUT no válido (revisa el dígito verificador).")).toBeVisible();
});

test("responder guarda al instante y actualiza el porcentaje de avance", async ({ page }) => {
  await open(page, existing);
  await expect(page.getByText("0 de 2")).toBeVisible();
  const mapa = page.getByTestId("mapa-secciones-esencial");
  await expect(mapa).toContainText("Mapa de secciones (1)");
  await expect(mapa).toContainText("las 2 obligaciones generales");
  await expect(mapa).toContainText("preguntas que no son de ámbito general");
  await expect(mapa).toContainText("escenario de tratamiento de datos de cada organización");
  await expect(page.getByTestId("mapa-esencial-s1")).toContainText(
    "s1 · Principios: 2 preguntas generales."
  );
  await expect(page.getByRole("heading", { name: "s1 · Principios" })).toBeVisible();
  await expect(page.getByTestId("pregunta-q1")).toContainText(
    "q1 · ¿Informas para qué usas los datos?"
  );
  await page.getByTestId("pregunta-q1").getByLabel("Sí", { exact: true }).check();
  await expect(page.getByText("1 de 2")).toBeVisible();
  await expect(page.getByText("Avance: 50 %")).toBeVisible();
  await page.getByTestId("pregunta-q2").getByLabel("Parcial").check();
  await expect(page.getByText("Completaste las 2 obligaciones")).toBeVisible();
  await expect(page.getByText("Tu avance es 100 %.")).toBeVisible();
  await expect(page.getByText(/solicita tu suscripción al equipo de CumpleIA/)).toBeVisible();
  await expect(page.getByText(/brechas/)).toHaveCount(1);
});

test("la nota se guarda al salir del campo", async ({ page }) => {
  await open(page, existing);
  const box = page.getByTestId("pregunta-q1");
  await expect(box.getByLabel("Nota (opcional)")).toBeDisabled();
  await box.getByLabel("No", { exact: true }).check();
  await box.getByLabel("Nota (opcional)").fill("Lo revisamos en enero");
  await box.getByLabel("Nota (opcional)").blur();
  await expect
    .poll(
      async () =>
        ((await calls(page)) as { kind: string; body: { note: string | null } }[]).at(-1)?.body.note
    )
    .toBe("Lo revisamos en enero");
});

test("si cambió la versión del aviso pide aceptar de nuevo", async ({ page }) => {
  await open(page, { ...existing, notice_version: "2026-01-anterior" });
  await expect(page.getByText(/El texto de las condiciones cambió/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar y comenzar" })).toBeVisible();
});

test("la ayuda de una pregunta es plegable y aclara que no es asesoría legal", async ({ page }) => {
  await open(page, existing);
  const box = page.getByTestId("pregunta-q1");
  await expect(box.getByText("Un aviso en el formulario web.")).toBeHidden();
  await box.getByText("¿Qué significa?").click();
  await expect(box.getByText("Un aviso en el formulario web.")).toBeVisible();
  await expect(box.getByText("Avisas solo en algunos canales.")).toBeVisible();
  await expect(
    box.getByText(/No es asesoría legal ni compromete la validez jurídica/)
  ).toBeVisible();
  // La pregunta sin ayuda no muestra el desplegable.
  await expect(page.getByTestId("pregunta-q2").getByText("¿Qué significa?")).toHaveCount(0);
});
