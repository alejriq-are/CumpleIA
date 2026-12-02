import { test, expect } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

// Regresión: registrar el guardado de varios formularios dentro de React.StrictMode (como en
// `npm run dev`) no debe provocar «Maximum update depth exceeded».
let script: string;
test.beforeAll(async () => {
  script = await browserBundle(`
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { SectionSaverProvider, useSectionSaver } from ${JSON.stringify(path.resolve("components/navigation/section-savers.tsx"))};
import { SectionStepBar } from ${JSON.stringify(path.resolve("components/navigation/SectionStepBar.tsx"))};
function Form({ id, label }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  useSectionSaver(id, {
    dirty: text !== "",
    busy,
    canSave: !busy,
    save: async () => { setBusy(true); await new Promise((r) => setTimeout(r, 20)); setText(""); setBusy(false); window.saved = (window.saved || []).concat(id); return true; },
  });
  return React.createElement("label", null, label, React.createElement("input", { "aria-label": label, value: text, onChange: (e) => setText(e.target.value) }));
}
function App() {
  return React.createElement(SectionSaverProvider, null,
    React.createElement(Form, { id: "eipd:1-borrador", label: "Borrador" }),
    React.createElement(Form, { id: "eipd:2-valoracion", label: "Valoración" }),
    React.createElement(Form, { id: "base", label: "Base" }),
    React.createElement(SectionStepBar, { items: [{ id: "base", label: "Base" }, { id: "eipd", label: "EIPD" }, { id: "x", label: "Otra" }], current: { id: "eipd", step: 0 }, onGo: (i) => { window.went = i.id; } }));
}
createRoot(document.getElementById("root")).render(React.createElement(React.StrictMode, null, React.createElement(App)));
`);
});
test("registrar guardados bajo StrictMode no entra en bucle y la barra guarda en orden", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("http://localhost/__savers", (r) =>
    r.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  );
  await page.goto("http://localhost/__savers");
  await page.addScriptTag({ content: script });
  const bar = page.getByTestId("step-bar");
  await expect(bar).toBeVisible();
  await expect(bar.getByTestId("step-save")).toBeDisabled();
  await page.getByLabel("Valoración").fill("x");
  await page.getByLabel("Borrador").fill("y");
  await page.getByLabel("Base").fill("z");
  await expect(bar.getByTestId("step-save")).toBeEnabled();
  await bar.getByRole("button", { name: /^Guardar y continuar: Otra/ }).click();
  await expect(page.getByTestId("step-bar-status")).toContainText("Cambios guardados");
  expect(await page.evaluate(() => (window as any).saved)).toEqual([
    "eipd:1-borrador",
    "eipd:2-valoracion",
  ]);
  expect(await page.evaluate(() => (window as any).went)).toBe("x");
  // «base» es de otra sección: sigue con cambios y no se guardó.
  await expect(page.getByLabel("Base")).toHaveValue("z");
  expect(errors).toEqual([]);
});
