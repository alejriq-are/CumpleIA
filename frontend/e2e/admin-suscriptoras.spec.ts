import { test, expect } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;

test.beforeAll(async () => {
  const component = path.resolve("components/admin/PersonasYSuscriptoras.tsx");
  script = await browserBundle(`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {PersonasYSuscriptoras} from ${JSON.stringify(component)};
    const orgs = [
      {id:"o1", name:"Academia Horizonte SpA", rut:"76086428-5", industry:"Educación", size:"pequeña",
       created_at:"2026-12-27T01:30:00Z", subscription_status:"active",
       commitment_type:"annual_commitment_monthly_billing", grace_until:null,
       owner_id:"p1", owner_name:"Juan Vergara", owner_email:"juan@horizonte.test",
       people_count:5, payment_reference:"TRF-0001"},
      {id:"o2", name:"CumpleIA Demo", rut:null, industry:null, size:null,
       created_at:"2026-11-01T15:00:00Z", subscription_status:"grace",
       commitment_type:"monthly", grace_until:"2027-01-10T12:00:00Z",
       owner_id:null, owner_name:null, owner_email:null, people_count:1, payment_reference:null},
    ];
    window.demo = {calls:[], fail:false, total:null};
    const loadPeople = async () => ({total:0, items:[]});
    const loadOrganizations = async (query) => {
      window.demo.calls.push(query);
      if (window.demo.fail) throw new Error("Requiere rol superadmin");
      const items = orgs.filter(o => !query.q || o.name.toLowerCase().includes(query.q.toLowerCase()));
      return {total: window.demo.total ?? items.length, items};
    };
    createRoot(document.getElementById("root")).render(
      React.createElement(PersonasYSuscriptoras,
        {loadPeople, grant: async () => ({}), revoke: async () => ({}), loadHistory: async () => ({items:[]}), loadOrganizations}));
  `);
});

test.beforeEach(async ({ page }) => {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await page.getByRole("tab", { name: "Suscriptoras" }).click();
  await expect(page.getByRole("heading", { name: "Suscriptoras" })).toBeVisible();
});

const calls = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls);

test("abre en Registradas y alterna entre las dos pestañas", async ({ page }) => {
  await page.getByRole("tab", { name: "Registradas" }).click();
  await expect(page.getByRole("heading", { name: "Personas registradas" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Registradas" })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await page.getByRole("tab", { name: "Suscriptoras" }).click();
  await expect(page.getByRole("heading", { name: "Suscriptoras" })).toBeVisible();
});

test("lista todas las organizaciones en solo lectura", async ({ page }) => {
  const academia = page.getByTestId("organizacion-Academia Horizonte SpA");
  await expect(academia).toContainText("76086428-5");
  await expect(academia).toContainText("Educación · pequeña");
  await expect(academia).toContainText("Juan Vergara");
  await expect(academia).toContainText("juan@horizonte.test");
  await expect(academia).toContainText("Activa");
  await expect(academia).toContainText("Anual con cobro mensual");
  // 01:30 UTC del 27-dic es la noche del 26-dic en Santiago.
  await expect(academia).toContainText("2026-12-26");
  await expect(academia).toContainText("TRF-0001");
  const demo = page.getByTestId("organizacion-CumpleIA Demo");
  await expect(demo).toContainText("Sin propietaria");
  await expect(demo).toContainText("En gracia");
  await expect(demo).toContainText("Hasta 2027-01-10");
  await expect(
    page.getByRole("button", { name: /Suspender|Cancelar|Habilitar|Revocar/ })
  ).toHaveCount(0);
});

test("los filtros viajan en la consulta solo al pulsar Buscar", async ({ page }) => {
  const before = (await calls(page)).length;
  await page.getByLabel("Estado").selectOption("grace");
  await page.getByLabel("Compromiso").selectOption("monthly");
  await page.getByLabel("Tamaño").selectOption("micro");
  await page.getByLabel("Alta desde").fill("2026-11-01");
  await page.getByLabel("Alta hasta").fill("2026-12-31");
  await page.getByLabel("Buscar por organización, RUT o propietaria").fill("demo");
  expect((await calls(page)).length).toBe(before);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByTestId(/organizacion-/)).toHaveCount(1);
  const last = (await calls(page)).at(-1);
  expect(last).toMatchObject({
    q: "demo",
    estado: "grace",
    compromiso: "monthly",
    tamano: "micro",
    desde: "2026-11-01",
    hasta: "2026-12-31",
    limit: 50,
    offset: 0,
  });
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.getByTestId(/organizacion-/)).toHaveCount(2);
});

test("avisa si no hay resultados y si falla la carga", async ({ page }) => {
  await page.getByLabel("Buscar por organización, RUT o propietaria").fill("zzz");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByText("No hay organizaciones que coincidan.")).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { demo: { fail: boolean } }).demo.fail = true;
  });
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("alert")).toContainText("Requiere rol superadmin");
});
