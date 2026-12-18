import { expect, test } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let bundle: string;

test.beforeAll(async () => {
  bundle =
    await browserBundle(`import React from "react"; import { createRoot } from "react-dom/client";
    import { TreatmentPurposesSection } from ${JSON.stringify(path.resolve("components/rat/TreatmentPurposesSection.tsx"))};
    window.render = (purposes) => createRoot(document.getElementById("root")).render(
      React.createElement(TreatmentPurposesSection, {
        organizationId: "org", treatmentId: "tid", onSaved: () => undefined,
        purposes: purposes.map((purpose, i) => ({ id: String(i), purpose, is_primary: i === 0, sort_order: i, created_at: "", updated_at: "" })),
      })
    );`);
});

async function setup(page: import("@playwright/test").Page, purposes: string[]) {
  await page.route("http://localhost:3000/fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost:3000/fixture");
  await page.addScriptTag({ content: bundle });
  await page.evaluate((p) => (window as any).render(p), purposes);
}

const notice = /crea un registro aparte para cada una/;

test("con una sola finalidad no hay aviso", async ({ page }) => {
  await setup(page, ["[FICTICIA] Gestionar clientes"]);
  await expect(page.getByRole("heading", { name: "Finalidades" })).toBeVisible();
  await expect(page.getByRole("note")).toHaveCount(0);
});

test("con varias finalidades avisa que categorías, sistemas, proveedores y transferencias son comunes", async ({
  page,
}) => {
  await setup(page, ["[FICTICIA] Gestionar clientes", "[FICTICIA] Enviar publicidad"]);
  await expect(page.getByRole("note")).toContainText(notice);
  await expect(page.getByRole("note")).toContainText(
    "categorías de datos, sistemas, proveedores y transferencias internacionales"
  );
});

test("el aviso aparece al agregar una segunda finalidad y se va al quitarla", async ({ page }) => {
  await setup(page, ["[FICTICIA] Gestionar clientes"]);
  await page.getByRole("button", { name: "+ Agregar finalidad" }).click();
  await expect(page.getByRole("note")).toContainText(notice);
  await page.getByRole("button", { name: "Eliminar" }).last().click();
  await expect(page.getByRole("note")).toHaveCount(0);
});
