import { expect, test } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let bundle: string;

test.beforeAll(async () => {
  bundle =
    await browserBundle(`import React from "react"; import { createRoot } from "react-dom/client";
    import { TreatmentDataCategoriesSection } from ${JSON.stringify(path.resolve("components/rat/TreatmentDataCategoriesSection.tsx"))};
    window.render = () => createRoot(document.getElementById("root")).render(
      React.createElement(TreatmentDataCategoriesSection, {
        organizationId: "org", treatmentId: "tid", categories: [], onSaved: () => undefined,
      })
    );`);
});

test("«Datos de salud» orienta sobre discapacidad, TEA y necesidades especiales, sin crear otra categoría", async ({
  page,
}) => {
  await page.route("http://localhost:3000/fixture", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost:3000/fixture");
  await page.addScriptTag({ content: bundle });
  await page.evaluate(() => (window as any).render());

  const salud = page.locator("label").filter({ hasText: "Datos de salud" });
  await expect(salud).toContainText("discapacidad");
  await expect(salud).toContainText("espectro autista (TEA)");
  await expect(salud).toContainText("necesidades educativas especiales con diagnóstico");
  await expect(salud).toContainText("sin dato clínico");
  // sigue dentro de los datos sensibles y no aparece una categoría aparte
  await expect(page.getByRole("checkbox")).toHaveCount(14);
  await expect(page.getByText("Necesidades especiales", { exact: true })).toHaveCount(0);
});
