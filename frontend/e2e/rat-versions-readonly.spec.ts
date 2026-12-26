import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
import { readFileSync } from "node:fs";

// Rol solo consulta (Lector) en las versiones registradas del RAT. Se dibuja el componente real
// con un `fetch` simulado: el Lector consulta versiones, pestañas e historial, pero no ve el botón
// para registrar una versión nueva (el servidor lo exige con `register_document`).
const org = "10000000-0000-0000-0000-000000000001";
const tid = "10000000-0000-0000-0000-000000000002";
const vid = "10000000-0000-0000-0000-000000000004";
const actor = "10000000-0000-0000-0000-000000000006";
let bundle: string;
test.setTimeout(30000);
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";
    import {TreatmentVersionsSection} from ${JSON.stringify(path.resolve("components/rat/TreatmentVersionsSection.tsx"))};
    window.mount = (canRegister) => createRoot(document.getElementById("root")).render(
      React.createElement(TreatmentVersionsSection,{
        organizationId:${JSON.stringify(org)}, treatmentId:${JSON.stringify(tid)},
        active:true, dirty:false, canRegister
      }));`,
    { "@/lib/supabase/client$": path.resolve("e2e/helpers/stubs/supabase-client.js") }
  );
});

async function setup(page: Page, canRegister: boolean) {
  await page.route("http://localhost:3000/fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost:3000/fixture");
  await page.evaluate(
    ({ org, tid, vid, actor }) => {
      const w = window as any;
      w.posts = [];
      w.fetch = async (url: string, init: any = {}) => {
        const reply = (data: any, status = 200) =>
          new Response(JSON.stringify(data), {
            status,
            headers: { "Content-Type": "application/json" },
          });
        const method = init.method || "GET";
        if (method !== "GET") w.posts.push({ url, method });
        const summary = {
          id: vid,
          version: 1,
          created_by: actor,
          created_at: "2026-12-24T12:00:00Z",
          reason: "[FICTICIA] Primera versión",
          bundle_hash: "abc",
        };
        const base = { organization_id: org, treatment_id: tid, version_id: vid };
        if (url.endsWith(`/rat/treatments/${tid}/versions`)) return reply([summary]);
        if (url.endsWith(`/rat/treatments/${tid}/versions/${vid}`))
          return reply({
            ...summary,
            bundle: {
              actividad: {},
              secciones: {},
              estado: "activa",
              version: 1,
              reason: summary.reason,
              registered_by: actor,
            },
          });
        if (url.endsWith("/review-state"))
          return reply({
            ...base,
            reviews: [],
            authority_id: null,
            can_review: false,
            blocked_reason: "Se requiere una función de revisión vigente para esta actividad",
            may_manage: false,
          });
        if (url.endsWith("/decision-state"))
          return reply({
            ...base,
            decisions: [],
            latest_review_id: null,
            authority_id: null,
            may_manage: false,
            can_decide: false,
            can_accept: false,
            blocked_reason: "Se requiere una función de decisión vigente para esta actividad",
            acceptance_blocked_reason: null,
          });
        return reply([]);
      };
    },
    { org, tid, vid, actor }
  );
  await page.addScriptTag({ content: bundle });
  await page.evaluate((c) => (window as any).mount(c), canRegister);
}

test("rol solo consulta: abre versiones y ve revisión y decisión, sin botón para registrar", async ({
  page,
}) => {
  await setup(page, false);
  await expect(page.getByText(/Registrar una versión requiere el rol Editor/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Registrar nueva versión" })).toHaveCount(0);

  const open = page.getByRole("button", { name: /Abrir versión 1/ });
  await expect(open).toBeEnabled();
  await open.click();
  await expect(page.getByText("Versión 1 consultada")).toBeVisible();

  await page.getByRole("tab", { name: /Revisión/ }).click();
  await expect(
    page.getByText("Se requiere una función de revisión vigente para esta actividad")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Registrar revisión del RAT" })).toHaveCount(0);

  await page.getByRole("tab", { name: /Decisión/ }).click();
  await expect(
    page.getByText("Se requiere una función de decisión vigente para esta actividad")
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).posts)).toEqual([]);
});

test("quien puede registrar sigue viendo «Registrar nueva versión»", async ({ page }) => {
  await setup(page, true);
  await expect(page.getByRole("button", { name: "Registrar nueva versión" })).toBeEnabled();
  await expect(page.getByText(/Registrar una versión requiere el rol Editor/)).toHaveCount(0);
});

test("el bloqueo de solo consulta no cubre la sección de versiones del RAT", () => {
  // Un `fieldset disabled` apaga también los botones de consulta; por eso la sección de versiones
  // queda fuera del bloqueo (registrar lo decide el componente con `canRegister`).
  const source = readFileSync(path.resolve("components/navigation/ConnectedWorkspace.tsx"), "utf8");
  expect(source).toContain('disabled={readOnly && v.section !== "versiones"}');
  expect(source).not.toMatch(/<fieldset\s+disabled=\{readOnly\}/);
});
