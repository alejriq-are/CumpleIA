import { test, expect } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let script: string;
test.beforeAll(async () => {
  script =
    await browserBundle(`import React from "react";import {createRoot} from "react-dom/client";
    import {RecipientField, personLabel} from ${JSON.stringify(path.resolve("components/organizacion/useOrganizationMembers.tsx"))};
    const root=createRoot(document.getElementById("root"));
    window.picked=[];
    window.renderPicker=(members)=>root.render(React.createElement("div",null,
      React.createElement(RecipientField,{members,onChange:(id)=>window.picked.push(id)}),
      React.createElement("p",{id:"label-known"},personLabel(members,"id-1")),
      React.createElement("p",{id:"label-unknown"},personLabel(members,"id-desconocido"))));`);
});
const members = [
  { profile_id: "id-1", email: "a@example.test", full_name: "Persona A", role: "editor" },
  { profile_id: "id-2", email: "b@example.test", full_name: null, role: "admin" },
];
test("el selector ofrece a las personas de la organización y entrega su identificador", async ({
  page,
}) => {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await page.evaluate((m) => (window as any).renderPicker(m), members);
  const select = page.getByLabel("Elegir una persona de la organización");
  await expect(select.getByRole("option")).toHaveText([
    "Elegir persona…",
    "Persona A · Editor",
    "b@example.test · Administrador",
  ]);
  await select.selectOption({ label: "b@example.test · Administrador" });
  expect(await page.evaluate(() => (window as any).picked)).toEqual(["id-2"]);
  await expect(page.locator("#label-known")).toHaveText("Persona A");
  await expect(page.locator("#label-unknown")).toHaveText("id-desconocido");
  // Con la lista de personas no se pide el identificador interno.
  await expect(page.getByLabel("Identificador de la persona destinataria")).toHaveCount(0);
});
test("sin lista de personas no aparece el selector y el identificador manual sigue siendo la vía", async ({
  page,
}) => {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await page.evaluate(() => (window as any).renderPicker(null));
  await expect(page.getByLabel("Elegir una persona de la organización")).toHaveCount(0);
  await expect(page.getByLabel("Identificador de la persona destinataria")).toHaveCount(1);
  await expect(page.locator("#label-known")).toHaveText("id-1");
});
