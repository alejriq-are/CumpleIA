import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;
const org = "a0000000-0000-0000-0000-000000000001";
const code = "CodigoDePrueba_abcdefghijklmnopqrstuvwxyz012345";
let calls: { path: string; method: string; body: any; auth: string | null }[] = [];
let preview: { status: number; body: any };
let accept: { status: number; body: any };

test.beforeAll(async () => {
  script = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";
     import {InvitationAccept} from ${JSON.stringify(path.resolve("components/auth/InvitationAccept.tsx"))};
     createRoot(document.getElementById("root")).render(React.createElement(InvitationAccept));`,
    {
      "@/lib/supabase/client$": path.resolve("e2e/helpers/stubs/supabase-client.js"),
      "next/link$": path.resolve("e2e/helpers/stubs/next-link.js"),
    }
  );
});

test.beforeEach(async ({ page }) => {
  calls = [];
  preview = {
    status: 200,
    body: {
      organization_name: "Organización de prueba",
      role: "editor",
      invited_email_hint: "i***@example.test",
      email_matches: true,
    },
  };
  accept = { status: 200, body: { organization_id: org, role: "editor" } };
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === "localhost")
      return route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' });
    if (url.hostname !== "test.invalid") return route.abort();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    calls.push({
      path: url.pathname,
      method: req.method(),
      body: req.postDataJSON(),
      auth: req.headers()["authorization"] ?? null,
    });
    const reply = url.pathname.endsWith("/preview") ? preview : accept;
    return route.fulfill({
      status: reply.status,
      headers,
      contentType: "application/json",
      body: JSON.stringify(reply.body),
    });
  });
});

async function open(page: Page, hash: string, session?: unknown) {
  await page.goto("http://localhost:3999/invitacion" + hash);
  await page.evaluate((s) => {
    if (s !== undefined) (globalThis as any).__testSessionResult = s;
  }, session);
  await page.addScriptTag({ content: script });
}

test("con sesión y el correo correcto se muestra la invitación y se acepta", async ({ page }) => {
  await open(page, `#codigo=${code}`);
  const box = page.getByTestId("invitation");
  await expect(box).toContainText("Te invitaron a Organización de prueba con el rol Editor.");
  // El código no queda en la barra de direcciones.
  expect(page.url()).not.toContain(code);
  expect(calls[0]).toMatchObject({
    path: "/invitations/preview",
    body: { code },
    auth: "Bearer PRUEBA",
  });
  await box.getByRole("button", { name: "Aceptar invitación" }).click();
  await expect(page.getByTestId("invitation-done")).toHaveText(
    "Ya formas parte de Organización de prueba como Editor."
  );
  await expect(page.getByRole("link", { name: "Ir a la organización" })).toHaveAttribute(
    "href",
    `/dashboard#/organizacion/resumen?organizationId=${org}`
  );
  expect(calls.filter((c) => c.path === "/invitations/accept")).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem("cumpleia:invitacion"))).toBeNull();
});

test("sin sesión pide ingresar y conserva el código para después", async ({ page }) => {
  await open(page, `#codigo=${code}`, { data: { session: null } });
  await expect(page.getByTestId("invitation")).toContainText(
    "inicia sesión o regístrate con el mismo correo electrónico al que te invitaron"
  );
  await expect(page.getByRole("link", { name: "Iniciar sesión o registrarme" })).toHaveAttribute(
    "href",
    "/login"
  );
  expect(await page.evaluate(() => localStorage.getItem("cumpleia:invitacion"))).toBe(code);
  expect(calls).toHaveLength(0);
});

test("con otra cuenta no se ofrece aceptar y se puede cambiar de cuenta", async ({ page }) => {
  preview.body.email_matches = false;
  await open(page, `#codigo=${code}`);
  const box = page.getByTestId("invitation");
  await expect(box.getByRole("alert")).toHaveText(
    "Esta invitación es para i***@example.test. Estás con otra cuenta."
  );
  await expect(box.getByRole("button", { name: "Aceptar invitación" })).toHaveCount(0);
  await box.getByRole("button", { name: "Cerrar sesión e ingresar con otra cuenta" }).click();
  await expect(page).toHaveURL("http://localhost:3999/login");
  expect(await page.evaluate(() => sessionStorage.getItem("signedOut"))).toBe("1");
});

test("un código inválido muestra el motivo del servidor y se descarta", async ({ page }) => {
  preview = {
    status: 404,
    body: { detail: { code: "invitacion_no_valida", message: "PRUEBA invitación no válida." } },
  };
  await open(page, `#codigo=${code}`);
  await expect(page.getByTestId("invitation").getByRole("alert")).toHaveText(
    "PRUEBA invitación no válida."
  );
  expect(await page.evaluate(() => localStorage.getItem("cumpleia:invitacion"))).toBeNull();
});

test("un rechazo al aceptar se muestra junto al botón", async ({ page }) => {
  accept = {
    status: 409,
    body: { detail: { code: "ya_es_miembro", message: "PRUEBA ya pertenece." } },
  };
  await open(page, `#codigo=${code}`);
  await page.getByRole("button", { name: "Aceptar invitación" }).click();
  await expect(page.getByTestId("invitation").getByRole("alert")).toHaveText(
    "PRUEBA ya pertenece."
  );
});

test("sin código en el enlace se explica qué falta", async ({ page }) => {
  await open(page, "");
  await expect(page.getByTestId("invitation").getByRole("alert")).toContainText(
    "Falta el código de la invitación"
  );
  expect(calls).toHaveLength(0);
});

test("un enlace pegado en la misma pestaña se consulta y el código sale de la barra", async ({
  page,
}) => {
  preview = {
    status: 404,
    body: { detail: { code: "invitacion_no_valida", message: "PRUEBA invitación no válida." } },
  };
  await open(page, `#codigo=${code}`);
  await expect(page.getByTestId("invitation").getByRole("alert")).toHaveText(
    "PRUEBA invitación no válida."
  );
  preview = {
    status: 200,
    body: {
      organization_name: "Organización de prueba",
      role: "viewer",
      invited_email_hint: "i***@example.test",
      email_matches: true,
    },
  };
  // Solo cambia el hash: la página no se recarga.
  await page.evaluate(() => {
    window.location.hash = "#codigo=OtroCodigo_abcdefghijklmnopqrstuvwxyz0123456";
  });
  await expect(page.getByTestId("invitation")).toContainText(
    "Te invitaron a Organización de prueba con el rol Lector."
  );
  expect(page.url()).not.toContain("OtroCodigo");
  expect(calls.filter((c) => c.path === "/invitations/preview")).toHaveLength(2);
  expect(calls[1].body).toEqual({ code: "OtroCodigo_abcdefghijklmnopqrstuvwxyz0123456" });
});
