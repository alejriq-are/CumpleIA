import { test, expect } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;

test.beforeAll(async () => {
  const component = path.resolve("components/admin/PersonasRegistradas.tsx");
  script = await browserBundle(`
    import React from "react";
    import {createRoot} from "react-dom/client";
    import {PersonasRegistradas} from ${JSON.stringify(component)};
    const base = {
      full_name:null, created_at:"2026-12-20T15:00:00Z", phone:null, company_name:null, rut:null,
      industry:null, size:null, commercial_opt_in:null, notice_accepted_at:null, answered:0,
      total_questions:38, index_value:null, index_provisional:null, has_organization:false,
      grant_id:null, grant_status:null, payment_reference:null, granted_at:null, organization_id:null,
    };
    const people = () => ([
      {...base, id:"p1", email:"ana@horizonte.test", full_name:"Ana Soto",
        phone:"+56912345678", company_name:"Academia Horizonte SpA", rut:"76086428-5",
        industry:"Educación", size:"pequeña", commercial_opt_in:true, answered:12,
        index_value:62.5, index_provisional:true, ...window.demo.ana},
      {...base, id:"p2", email:"beto@sinregistro.test"},
      {...base, id:"p3", email:"carla@conorg.test", full_name:"Carla Paz", has_organization:true,
        grant_status:"consumida", payment_reference:"TRF-0001", granted_at:"2026-12-21T10:00:00Z",
        organization_id:"o1"},
    ]);
    window.demo = {calls:[], ana:{}, fail:null, total:null};
    const loadPeople = async (query) => {
      window.demo.calls.push({kind:"list", query});
      if (window.demo.fail === "list") throw new Error("Requiere rol superadmin");
      const all = people().filter(p => !query.q || p.email.includes(query.q));
      return {total: window.demo.total ?? all.length, items: all};
    };
    const grant = async (id, body) => {
      window.demo.calls.push({kind:"grant", id, body});
      if (window.demo.fail === "grant") throw new Error("La persona ya tiene una habilitación vigente.");
      window.demo.ana = {grant_status:"vigente", grant_id:"g1", payment_reference:body.payment_reference, granted_at:"2026-12-26T12:00:00Z"};
      return {id:"g1"};
    };
    const revoke = async (id) => {
      window.demo.calls.push({kind:"revoke", id});
      window.demo.ana = {grant_status:"revocada", grant_id:"g1", payment_reference:"TRF-9", granted_at:"2026-12-26T12:00:00Z"};
      return {id};
    };
    const loadHistory = async (id) => {
      window.demo.calls.push({kind:"history", id});
      if (window.demo.fail === "history") throw new Error("No se pudo leer el historial");
      if (id === "p2") return {items: []};
      return {items: [
        {id:"g2", status:"vigente", payment_reference:"TRF-0002", notes:null,
         granted_at:"2026-12-27T01:30:00Z", consumed_at:null, revoked_at:null,
         organization_id:null, organization_name:null, granted_by_id:"a1",
         granted_by_name:"Ale Admin", granted_by_email:"ale@cumplia.test",
         revoked_by_id:null, revoked_by_name:null, revoked_by_email:null,
         events:[{from_status:null, to_status:"vigente", created_at:"2026-12-27T01:30:00Z",
           actor_profile_id:"a1", actor_name:"Ale Admin", actor_email:"ale@cumplia.test"}]},
        {id:"g1", status:"revocada", payment_reference:"TRF-0001", notes:"pago parcial",
         granted_at:"2026-12-20T15:00:00Z", consumed_at:null, revoked_at:"2026-12-21T15:00:00Z",
         organization_id:null, organization_name:null, granted_by_id:"a1",
         granted_by_name:"Ale Admin", granted_by_email:"ale@cumplia.test",
         revoked_by_id:"a2", revoked_by_name:null, revoked_by_email:"otra@cumplia.test",
         events:[
          {from_status:null, to_status:"vigente", created_at:"2026-12-20T15:00:00Z",
           actor_profile_id:"a1", actor_name:"Ale Admin", actor_email:"ale@cumplia.test"},
          {from_status:"vigente", to_status:"revocada", created_at:"2026-12-21T15:00:00Z",
           actor_profile_id:"a2", actor_name:null, actor_email:"otra@cumplia.test"}]},
      ]};
    };
    createRoot(document.getElementById("root")).render(
      React.createElement(PersonasRegistradas, {loadPeople, grant, revoke, loadHistory}));
  `);
});

test.beforeEach(async ({ page }) => {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await expect(page.getByRole("heading", { name: "Personas registradas" })).toBeVisible();
});

const row = (page: import("@playwright/test").Page, email: string) =>
  page.getByTestId(`persona-${email}`);
const calls = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls);

test("la lista muestra datos comerciales, avance e índice provisional", async ({ page }) => {
  const ana = row(page, "ana@horizonte.test");
  await expect(ana).toContainText("Ana Soto");
  await expect(ana).toContainText("Academia Horizonte SpA");
  await expect(ana).toContainText("76086428-5 · Educación · pequeña");
  await expect(ana).toContainText("+56912345678");
  await expect(ana).toContainText("2026-12-20");
  await expect(ana).toContainText("12 de 38");
  await expect(ana).toContainText("Índice 62,5 % (provisional)");
  await expect(ana).toContainText("Sin habilitar");
  await expect(row(page, "beto@sinregistro.test")).toContainText("Sin datos");
  await expect(page.getByText("Mostrando 1–3 de 3")).toBeVisible();
});

test("quien ya tiene organización no se puede habilitar", async ({ page }) => {
  const carla = row(page, "carla@conorg.test");
  await expect(carla).toContainText("Tiene organización");
  await expect(carla).toContainText("Consumida");
  await expect(carla).toContainText("TRF-0001");
  // Solo puede consultar el historial: ni habilitar ni revocar.
  await expect(carla.getByRole("button")).toHaveCount(1);
  await expect(carla.getByRole("button", { name: "Historial" })).toBeVisible();
});

test("habilitar exige referencia y pide confirmación explícita", async ({ page }) => {
  await row(page, "ana@horizonte.test").getByRole("button", { name: "Habilitar" }).click();
  const dialog = page.getByRole("dialog", { name: "Habilitar a Ana Soto" });
  await expect(dialog).toContainText("Vas a habilitar a Ana Soto (ana@horizonte.test)");
  const confirm = dialog.getByRole("button", { name: "Confirmar habilitación" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Referencia del pago").fill("ab");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Referencia del pago").fill("  TRF-2026-0042 ");
  await dialog.getByLabel("Notas internas (opcional)").fill("Pago de enero");
  expect((await calls(page)).filter((c) => (c as { kind: string }).kind === "grant")).toEqual([]);
  await confirm.click();
  await expect(page.getByRole("status")).toContainText("Habilitación otorgada a Ana Soto.");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const ana = row(page, "ana@horizonte.test");
  await expect(ana).toContainText("Vigente");
  await expect(ana).toContainText("TRF-2026-0042 · 2026-12-26");
  await expect(ana.getByRole("button", { name: "Revocar" })).toBeVisible();
  expect((await calls(page)).filter((c) => (c as { kind: string }).kind === "grant")).toEqual([
    {
      kind: "grant",
      id: "p1",
      body: { payment_reference: "TRF-2026-0042", notes: "Pago de enero" },
    },
  ]);
});

test("cancelar no habilita y un error del servidor se muestra en la ventana", async ({ page }) => {
  await row(page, "ana@horizonte.test").getByRole("button", { name: "Habilitar" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await calls(page)).filter((c) => (c as { kind: string }).kind === "grant")).toEqual([]);

  await page.evaluate(() => {
    (window as unknown as { demo: { fail: string } }).demo.fail = "grant";
  });
  await row(page, "ana@horizonte.test").getByRole("button", { name: "Habilitar" }).click();
  await page.getByLabel("Referencia del pago").fill("TRF-1");
  await page.getByRole("button", { name: "Confirmar habilitación" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "La persona ya tiene una habilitación vigente."
  );
});

test("revocar pide confirmación y vuelve a ofrecer habilitar", async ({ page }) => {
  await page.evaluate(() => {
    (window as unknown as { demo: { ana: object } }).demo.ana = {
      grant_status: "vigente",
      grant_id: "g1",
      payment_reference: "TRF-9",
      granted_at: "2026-12-25T09:00:00Z",
    };
  });
  await page.getByRole("button", { name: "Buscar" }).click();
  const ana = row(page, "ana@horizonte.test");
  await expect(ana).toContainText("Vigente");
  await ana.getByRole("button", { name: "Revocar" }).click();
  const dialog = page.getByRole("dialog", { name: "Revocar habilitación de Ana Soto" });
  await expect(dialog).toContainText("referencia TRF-9");
  expect((await calls(page)).filter((c) => (c as { kind: string }).kind === "revoke")).toEqual([]);
  await dialog.getByRole("button", { name: "Confirmar revocación" }).click();
  await expect(page.getByRole("status")).toContainText("Habilitación revocada a Ana Soto.");
  await expect(row(page, "ana@horizonte.test")).toContainText("Revocada");
  await expect(
    row(page, "ana@horizonte.test").getByRole("button", { name: "Habilitar" })
  ).toBeVisible();
  expect((await calls(page)).filter((c) => (c as { kind: string }).kind === "revoke")).toEqual([
    { kind: "revoke", id: "g1" },
  ]);
});

test("el buscador consulta con el texto y vuelve a la primera página", async ({ page }) => {
  await page.getByLabel("Buscar por correo, nombre o empresa").fill("ana@");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByTestId(/persona-/)).toHaveCount(1);
  const list = (await calls(page)).filter((c) => (c as { kind: string }).kind === "list");
  expect(list.at(-1)).toEqual({
    kind: "list",
    query: expect.objectContaining({ q: "ana@", limit: 50, offset: 0 }),
  });
});

test("al abrir muestra «Sin organización» y los filtros viajan en la consulta", async ({
  page,
}) => {
  const lists = async () =>
    (await calls(page)).filter((c) => (c as { kind: string }).kind === "list") as {
      query: Record<string, unknown>;
    }[];
  expect((await lists())[0].query).toMatchObject({ organizacion: "sin", orden: "recientes" });
  await expect(page.getByLabel("Organización")).toHaveValue("sin");

  await page.getByLabel("Habilitación").selectOption("vigente");
  await page.getByLabel("Tamaño").selectOption("pequeña");
  await page.getByLabel("Autoevaluación").selectOption("en_curso");
  await page.getByLabel("Contacto comercial").selectOption("si");
  await page.getByLabel("Orden").selectOption("mayor_indice");
  await page.getByLabel("Rubro").fill("Educ");
  await page.getByLabel("Registro desde").fill("2026-12-01");
  await page.getByLabel("Registro hasta").fill("2026-12-31");
  // Cambiar un filtro no consulta hasta pulsar Buscar.
  const before = (await lists()).length;
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect.poll(async () => (await lists()).length).toBeGreaterThan(before);
  expect((await lists()).at(-1)?.query).toMatchObject({
    habilitacion: "vigente",
    organizacion: "sin",
    tamano: "pequeña",
    autoevaluacion: "en_curso",
    contacto_comercial: "si",
    orden: "mayor_indice",
    rubro: "Educ",
    desde: "2026-12-01",
    hasta: "2026-12-31",
    offset: 0,
  });
});

test("«Quitar filtros» muestra a todas las personas", async ({ page }) => {
  await page.getByLabel("Tamaño").selectOption("grande");
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.getByLabel("Organización")).toHaveValue("");
  await expect(page.getByLabel("Tamaño")).toHaveValue("");
  const list = (await calls(page)).filter((c) => (c as { kind: string }).kind === "list");
  expect((list.at(-1) as { query: Record<string, unknown> }).query).toMatchObject({
    organizacion: "",
    tamano: "",
    q: "",
  });
});

test("paginación y errores de carga", async ({ page }) => {
  await page.evaluate(() => {
    (window as unknown as { demo: { total: number } }).demo.total = 120;
  });
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByText("Mostrando 1–50 de 120")).toBeVisible();
  await expect(page.getByRole("button", { name: "Anterior" })).toBeDisabled();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Mostrando 51–100 de 120")).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { demo: { fail: string } }).demo.fail = "list";
  });
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("alert")).toContainText("Requiere rol superadmin");
});

test("el historial muestra cada habilitación con quién y cuándo, y se cierra", async ({ page }) => {
  // Solo quien tiene o tuvo una habilitación ofrece «Historial».
  await expect(
    row(page, "beto@sinregistro.test").getByRole("button", { name: "Historial" })
  ).toHaveCount(0);
  await row(page, "carla@conorg.test").getByRole("button", { name: "Historial" }).click();
  const dialog = page.getByRole("dialog", { name: /Historial de habilitaciones de Carla Paz/ });
  await expect(dialog).toBeVisible();
  const first = dialog.getByLabel("Habilitación TRF-0002");
  await expect(first).toContainText("Vigente");
  await expect(first).toContainText("Habilitación otorgada por Ale Admin");
  const old = dialog.getByLabel("Habilitación TRF-0001");
  await expect(old).toContainText("Revocada");
  await expect(old).toContainText("Notas: pago parcial");
  await expect(old).toContainText("Habilitación revocada por otra@cumplia.test");
  // 01:30 UTC del 27-dic es la noche del 26-dic en Santiago.
  await expect(first).toContainText("26-12-2026");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
});

test("el historial informa si falla la lectura", async ({ page }) => {
  await page.evaluate(() => {
    (window as unknown as { demo: { fail: string } }).demo.fail = "history";
  });
  await row(page, "carla@conorg.test").getByRole("button", { name: "Historial" }).click();
  await expect(page.getByRole("alert")).toContainText("No se pudo leer el historial");
});
