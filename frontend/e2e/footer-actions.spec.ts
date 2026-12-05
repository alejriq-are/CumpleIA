import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let bundle: string;
const mod = JSON.stringify(path.resolve("components/navigation/FooterActions.tsx"));

test.beforeAll(async () => {
  bundle =
    await browserBundle(`import React from "react"; import { createRoot } from "react-dom/client";
    import { FooterActionsProvider, FooterActionsSlot, FooterAction } from ${mod};
    const h = React.createElement;
    function Form({ id, label, disabled }) {
      return h("form", { id, onSubmit: e => { e.preventDefault(); (window.sent = window.sent || []).push(id); } },
        h("input", { "aria-label": "Campo " + id }),
        h(FooterAction, { formId: id, disabled, className: "inline-btn", barClassName: "bar-btn" }, label));
    }
    function App({ withBar }) {
      const body = h("main", null,
        h("div", { id: "uno" }, h(Form, { id: "f1", label: "Registrar uno", disabled: false })),
        h("div", { id: "dos", hidden: true }, h(Form, { id: "f2", label: "Registrar dos", disabled: false })),
        h("div", { id: "tres" }, h(Form, { id: "f3", label: "Registrar tres", disabled: true })),
        withBar ? h("nav", { "aria-label": "barra" }, h(FooterActionsSlot)) : null);
      return withBar ? h(FooterActionsProvider, null, body) : body;
    }
    window.render = withBar => createRoot(document.getElementById("root")).render(h(App, { withBar }));`);
});

async function setup(page: Page, withBar: boolean) {
  await page.route("http://localhost:3000/fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost:3000/fixture");
  await page.evaluate(
    ({ bundle, withBar }) => {
      new Function(bundle)();
      (window as any).render(withBar);
    },
    { bundle, withBar }
  );
}

test("con barra, el botón de registro del formulario visible va al pie y envía su formulario", async ({
  page,
}) => {
  await setup(page, true);
  const bar = page.getByRole("navigation", { name: "barra" });
  await expect(bar.getByRole("button", { name: "Registrar uno" })).toBeEnabled();
  await expect(bar.getByRole("button", { name: "Registrar tres" })).toBeDisabled();
  // El formulario oculto no aporta botón y ningún botón queda dentro de los formularios.
  await expect(bar.getByRole("button", { name: "Registrar dos" })).toHaveCount(0);
  await expect(page.locator("form button")).toHaveCount(0);
  await bar.getByRole("button", { name: "Registrar uno" }).click();
  expect(await page.evaluate(() => (window as any).sent)).toEqual(["f1"]);
  // Al mostrar la otra sección, su botón aparece y el de la anterior sale.
  await page.evaluate(() => {
    document.getElementById("uno")!.hidden = true;
    document.getElementById("dos")!.hidden = false;
  });
  await expect(bar.getByRole("button", { name: "Registrar dos" })).toBeEnabled();
  await expect(bar.getByRole("button", { name: "Registrar uno" })).toHaveCount(0);
  await bar.getByRole("button", { name: "Registrar dos" }).click();
  expect(await page.evaluate(() => (window as any).sent)).toEqual(["f1", "f2"]);
});

test("sin barra, el botón queda dentro de su formulario como siempre", async ({ page }) => {
  await setup(page, false);
  const inline = page.locator("form#f1 button.inline-btn");
  await expect(inline).toHaveText("Registrar uno");
  await inline.click();
  expect(await page.evaluate(() => (window as any).sent)).toEqual(["f1"]);
  await expect(page.locator("form#f3 button.inline-btn")).toBeDisabled();
});
