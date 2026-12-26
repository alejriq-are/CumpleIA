import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
import { readFileSync } from "node:fs";

// Revisión y decisión de las versiones registradas del RAT (R4-3). Se dibujan los componentes
// reales con un `fetch` simulado: el RAT se revisa por actividad, sin evaluación en la ruta.
const org = "10000000-0000-0000-0000-000000000001";
const tid = "10000000-0000-0000-0000-000000000002";
const vid = "10000000-0000-0000-0000-000000000004";
const faculty = "10000000-0000-0000-0000-000000000005";
const actor = "10000000-0000-0000-0000-000000000006";
const review = "10000000-0000-0000-0000-000000000007";
let bundle: string;
test.setTimeout(30000);
test.beforeAll(async () => {
  bundle =
    await browserBundle(`import React from "react";import {createRoot} from "react-dom/client";
    import {RatVersionReviews} from ${JSON.stringify(path.resolve("components/rat/RatVersionReviews.tsx"))};
    import {RatVersionDecisions} from ${JSON.stringify(path.resolve("components/rat/RatVersionDecisions.tsx"))};
    const scope = async () => ({organizationId:${JSON.stringify(org)},treatmentId:${JSON.stringify(tid)},assessmentId:"",token:"fixture-token"});
    window.mount = (kind) => createRoot(document.getElementById("root")).render(
      React.createElement(kind === "review" ? RatVersionReviews : RatVersionDecisions,{
        versionId:${JSON.stringify(vid)}, versionNumber:2, scope, onPending:v=>window.locked=v
      }));`);
});

type Mode = "ok" | "blocked" | "foreign" | "conflict" | "no-accept" | "accept";
async function setup(page: Page, kind: "review" | "decision", mode: Mode = "ok") {
  await page.route("http://localhost:3000/fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost:3000/fixture");
  await page.evaluate(
    ({ org, tid, vid, faculty, actor, review, mode, kind }) => {
      const w = window as any;
      w.posts = [];
      w.urls = [];
      w.items = [];
      w.fetch = async (url: string, init: any = {}) => {
        w.urls.push(url);
        const reply = (data: any, status = 200) =>
          new Response(JSON.stringify(data), {
            status,
            headers: { "Content-Type": "application/json" },
          });
        const base = {
          organization_id: org,
          treatment_id: tid,
          version_id: mode === "foreign" ? "10000000-0000-0000-0000-0000000000ff" : vid,
        };
        const blocked = mode === "blocked";
        if (url.endsWith("/review-state"))
          return reply({
            ...base,
            reviews: w.items,
            authority_id: faculty,
            can_review: !blocked,
            blocked_reason: blocked ? "No puedes revisar una versión registrada por ti" : null,
            may_manage: true,
          });
        if (url.endsWith("/decision-state"))
          return reply({
            ...base,
            decisions: w.items,
            latest_review_id: review,
            authority_id: faculty,
            may_manage: true,
            can_decide: !blocked,
            can_accept: mode === "accept" || mode === "ok",
            blocked_reason: blocked
              ? "No puedes decidir sobre una versión registrada por ti"
              : null,
            acceptance_blocked_reason:
              mode === "no-accept" ? "La última revisión no es favorable" : null,
          });
        if ((init.method || "GET") === "POST") {
          const b = JSON.parse(init.body);
          w.posts.push({ url, body: b });
          if (mode === "conflict")
            return reply({ detail: "La revisión previa cambió; consulta el historial" }, 409);
          const item =
            kind === "review"
              ? { ...b, id: crypto.randomUUID(), ...base, sequence: w.items.length + 1 }
              : {
                  ...b,
                  id: crypto.randomUUID(),
                  ...base,
                  sequence: w.items.length + 1,
                  review_id: b.expected_review_id,
                  previous_id: b.expected_decision_id,
                  authority_id: b.expected_authority_id,
                };
          if (kind === "review") (item as any).previous_id = b.expected_previous_id;
          Object.assign(item, { created_by: actor, created_at: "2026-12-23T12:00:00Z" });
          w.items.push(item);
          return reply(item, 201);
        }
        return reply({ detail: "no implementado" }, 404);
      };
    },
    { org, tid, vid, faculty, actor, review, mode, kind }
  );
  await page.addScriptTag({ content: bundle });
  await page.evaluate((k) => (window as any).mount(k), kind);
}

async function fill(page: Page, what: string) {
  await page.getByLabel(`Fundamento de la ${what}`).fill("[FICTICIA] Fundamento");
  await page.getByLabel(`Referencia de respaldo de la ${what}`).fill("[FICTICIA] Acta de prueba");
  await page.getByLabel(/Declaro datos ficticios/).check();
}

test("revisión: sin revisiones previas registra por actividad, sin evaluación en la ruta", async ({
  page,
}) => {
  await setup(page, "review");
  await expect(page.getByText("Esta versión todavía no tiene revisiones.")).toBeVisible();
  await page.getByLabel("Resultado de la revisión").selectOption("favorable");
  await fill(page, "revisión");
  await page.getByRole("button", { name: "Añadir observación" }).click();
  await page.getByLabel("Observación 1").fill("[FICTICIA] Completar proveedores");
  await page.getByLabel("Responsable").fill("[FICTICIA] Persona responsable");
  await page.getByLabel("Plazo").fill("2027-01-15");
  await page.getByRole("button", { name: "Registrar revisión del RAT" }).click();
  await expect(page.getByText("Revisión del RAT registrada.")).toBeVisible();
  await expect(page.getByText("1. Favorable")).toBeVisible();
  await expect(
    page.getByText(/Completar proveedores · Responsable: .+ · Plazo: 2027-01-15/)
  ).toBeVisible();
  const posts = await page.evaluate(() => (window as any).posts);
  expect(posts).toHaveLength(1);
  expect(new URL(posts[0].url).pathname).toBe(`/rat/treatments/${tid}/versions/${vid}/reviews`);
  expect(posts[0].body).toMatchObject({
    data_kind: "ficticios",
    authority_id: faculty,
    expected_previous_id: null,
    outcome: "favorable",
    reason: "[FICTICIA] Fundamento",
    reference: "[FICTICIA] Acta de prueba",
  });
  expect(posts[0].body.observations).toHaveLength(1);
  const urls: string[] = await page.evaluate(() => (window as any).urls);
  expect(urls.some((u) => u.includes("/assessments/"))).toBe(false);
  // Quedan campos limpios y hay que consultar de nuevo antes de otra actuación.
  await expect(page.getByText(/Vuelve a consultar el historial y las funciones/)).toBeVisible();
  // Un solo aviso de consulta (antes eran dos, casi iguales) y el botón apagado se explica.
  await expect(page.getByText("Revisión del RAT registrada.", { exact: true })).toBeVisible();
  await expect(page.getByText(/Vuelve a consultar/)).toHaveCount(1);
  await expect(page.getByText(/pulsa «Actualizar revisiones y funciones»/)).toBeVisible();
  const again = page.getByRole("button", { name: "Registrar reconsideración del RAT" });
  await expect(again).toBeDisabled();
  await page.getByRole("button", { name: "Actualizar revisiones y funciones" }).click();
  await expect(again).toBeEnabled();
  await expect(page.getByText(/Vuelve a consultar/)).toHaveCount(0);
});

test("revisión: quien no puede revisar ve el motivo y no el formulario", async ({ page }) => {
  await setup(page, "review", "blocked");
  await expect(page.getByText("No puedes revisar una versión registrada por ti")).toBeVisible();
  await expect(page.getByRole("button", { name: /Registrar revisión del RAT/ })).toHaveCount(0);
  await expect(page.getByTestId("faculties-link")).toBeVisible();
});

test("revisión: una respuesta de otra versión se rechaza", async ({ page }) => {
  await setup(page, "review", "foreign");
  await expect(page.getByRole("alert")).toContainText("Respuesta de revisión incompatible");
  await expect(page.getByRole("button", { name: /Registrar revisión del RAT/ })).toHaveCount(0);
});

test("revisión: un rechazo del servidor conserva los campos", async ({ page }) => {
  await setup(page, "review", "conflict");
  await fill(page, "revisión");
  await page.getByRole("button", { name: "Registrar revisión del RAT" }).click();
  await expect(page.getByRole("alert")).toContainText("La revisión previa cambió");
  await expect(page.getByRole("alert")).toContainText("Tus campos se conservan");
  await expect(page.getByLabel("Fundamento de la revisión")).toHaveValue("[FICTICIA] Fundamento");
});

test("revisión: pide los campos obligatorios antes de enviar", async ({ page }) => {
  await setup(page, "review");
  await page.getByLabel(/Declaro datos ficticios/).check();
  await page.getByLabel("Fundamento de la revisión").fill("   ");
  await page.getByLabel("Referencia de respaldo de la revisión").fill("   ");
  await page.getByRole("button", { name: "Registrar revisión del RAT" }).click();
  await expect(page.getByRole("alert")).toContainText("Completa el fundamento y la referencia");
  expect(await page.evaluate(() => (window as any).posts)).toHaveLength(0);
});

test("decisión: acepta sobre la última revisión y registra la decisión", async ({ page }) => {
  await setup(page, "decision", "accept");
  await expect(page.getByText("Esta versión todavía no tiene decisiones.")).toBeVisible();
  await page.getByLabel("Resultado de la decisión").selectOption("acepta");
  await fill(page, "decisión");
  await page.getByRole("button", { name: "Registrar decisión sobre el RAT" }).click();
  await expect(page.getByText("Decisión sobre el RAT registrada.", { exact: true })).toBeVisible();
  await expect(page.getByText("1. Acepta")).toBeVisible();
  // Un solo aviso de consulta y el botón apagado se explica; al actualizar se activa.
  await expect(page.getByText(/Vuelve a consultar/)).toHaveCount(1);
  await expect(page.getByText(/pulsa «Actualizar decisiones y funciones»/)).toBeVisible();
  const next = page.getByRole("button", { name: "Registrar nueva decisión sobre el RAT" });
  await expect(next).toBeDisabled();
  await page.getByRole("button", { name: "Actualizar decisiones y funciones" }).click();
  await expect(next).toBeEnabled();
  await expect(page.getByText(/Vuelve a consultar/)).toHaveCount(0);
  const posts = await page.evaluate(() => (window as any).posts);
  expect(posts).toHaveLength(1);
  expect(new URL(posts[0].url).pathname).toBe(`/rat/treatments/${tid}/versions/${vid}/decisions`);
  expect(posts[0].body).toMatchObject({
    data_kind: "ficticios",
    expected_authority_id: faculty,
    expected_review_id: review,
    expected_decision_id: null,
    outcome: "acepta",
  });
  const urls: string[] = await page.evaluate(() => (window as any).urls);
  expect(urls.some((u) => u.includes("/assessments/"))).toBe(false);
});

test("decisión: «Acepta» no se ofrece si la última revisión no es favorable", async ({ page }) => {
  await setup(page, "decision", "no-accept");
  await expect(page.getByText("La última revisión no es favorable")).toBeVisible();
  await expect(page.getByRole("option", { name: "Acepta" })).toHaveAttribute("disabled", "");
  await page.getByLabel("Resultado de la decisión").selectOption("rechaza");
  await fill(page, "decisión");
  await page.getByRole("button", { name: "Registrar decisión sobre el RAT" }).click();
  await expect(page.getByText("1. Rechaza")).toBeVisible();
});

test("decisión: sin función vigente se muestra el motivo y no el formulario", async ({ page }) => {
  await setup(page, "decision", "blocked");
  await expect(
    page.getByText("No puedes decidir sobre una versión registrada por ti")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Registrar decisión sobre el RAT/ })).toHaveCount(
    0
  );
});

test("decisión: un conflicto conserva los campos y avisa", async ({ page }) => {
  await setup(page, "decision", "conflict");
  await fill(page, "decisión");
  await page.getByRole("button", { name: "Registrar decisión sobre el RAT" }).click();
  await expect(page.getByRole("alert")).toContainText("Tus campos se conservan");
  await expect(page.getByLabel("Fundamento de la decisión")).toHaveValue("[FICTICIA] Fundamento");
});

// Los paneles de revisión y decisión llevan su propio <form>; HTML no admite formularios
// anidados. Los tests de arriba dibujan los paneles solos, así que este guarda que la sección de
// versiones quede fuera del formulario de la actividad (donde el envío se mezclaba con el guardado
// de la actividad y el motivo contaba como cambio pendiente).
test("la sección de versiones del RAT no queda dentro del formulario de la actividad", () => {
  const source = readFileSync(path.resolve("components/rat/TreatmentGeneralForm.tsx"), "utf-8");
  const open = source.indexOf("<form");
  const close = source.indexOf("</form>");
  const versions = source.indexOf("<TreatmentVersionsSection");
  expect(open).toBeGreaterThan(-1);
  expect(close).toBeGreaterThan(open);
  expect(versions).toBeGreaterThan(close);
  expect(source.match(/<form\b/g)).toHaveLength(1);
});
