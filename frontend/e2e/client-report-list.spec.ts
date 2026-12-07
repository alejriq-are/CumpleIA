import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";
import path from "node:path";
let bundle: string;
const org = "a0000000-0000-0000-0000-000000000001";
const t1 = "a0000000-0000-0000-0000-000000000002",
  a1 = "a0000000-0000-0000-0000-000000000003",
  t2 = "a0000000-0000-0000-0000-000000000012",
  a2 = "a0000000-0000-0000-0000-000000000013",
  t3 = "a0000000-0000-0000-0000-000000000022",
  a3 = "a0000000-0000-0000-0000-000000000023";
const doc = (key: string, label: string, state: string, review?: string, decision?: string) => ({
  key,
  label,
  state,
  versions_count: state === "sin_version" ? 0 : 1,
  latest_version:
    state === "sin_version"
      ? null
      : { version: 1, at: "2026-12-02T13:00:00Z", by: null, source_hash: null, bundle_hash: null },
  latest_review: review ? { outcome: review, at: "2026-12-03T13:00:00Z", by: null } : null,
  latest_decision: decision ? { outcome: decision, at: "2026-12-04T13:00:00Z", by: null } : null,
  draft_changes: "no_evaluado",
});
const docs = (eipd: any, base: any, infancia: any) => [
  doc("eipd", "Documento EIPD", ...(eipd as [string, string?, string?])),
  doc("base", "Base de licitud y fundamento", ...(base as [string, string?, string?])),
  doc("infancia", "Infancia y adolescencia", ...(infancia as [string, string?, string?])),
];
function list(): any {
  return {
    schema_version: 1,
    organization_id: org,
    generated_at: "2026-12-07T15:00:00Z",
    items: [
      {
        treatment_id: t1,
        treatment_name: "[FICTICIO] Remuneraciones del personal",
        assessment_id: a1,
        assessment_version: 1,
        assessment_status: "borrador",
        legal_basis: "obligacion_legal_art13b",
        can_emit: true,
        documents: docs(
          ["con_decision", "favorable", "acepta"],
          ["version_registrada"],
          ["sin_version"]
        ),
      },
      {
        treatment_id: t2,
        treatment_name: "[FICTICIO] Cámaras de seguridad",
        assessment_id: a2,
        assessment_version: 1,
        assessment_status: "borrador",
        legal_basis: "interes_legitimo_art13d",
        can_emit: false,
        documents: docs(
          ["con_revision", "requiere_cambios"],
          ["con_decision", "favorable", "acepta"],
          ["sin_version"]
        ),
      },
      {
        treatment_id: t3,
        treatment_name: "[FICTICIO] Boletín de novedades",
        assessment_id: a3,
        assessment_version: 1,
        assessment_status: "borrador",
        legal_basis: null,
        can_emit: false,
        documents: docs(["sin_version"], ["sin_version"], ["sin_version"]),
      },
    ],
    data_provenance: "no_verificada",
    notice: "Esto no acredita cumplimiento",
    activation: "deshabilitada",
    can_confirm: false,
    authorizes_action: false,
  };
}
function report(tid: string, aid: string, name: string): any {
  return {
    schema_version: 1,
    organization_id: org,
    organization_name: "[FICTICIA] Empresa de prueba SpA",
    treatment_id: tid,
    assessment_id: aid,
    assessment_version: 1,
    assessment_status: "borrador",
    generated_at: "2026-12-07T15:00:00Z",
    generated_by: {
      id: "10000000-0000-0000-0000-000000000042",
      name: null,
      email: "a@example.test",
    },
    can_emit: true,
    emit_blocked_reason: null,
    treatment: {
      name,
      purpose: "[FICTICIA] Finalidad",
      organization_role: "responsable",
      categories: [],
      subjects: [],
    },
    basis: { legal_basis: null, status: "borrador", justification_present: false },
    readiness: { result: "incompleta", issues: [] },
    documents: docs(["sin_version"], ["sin_version"], ["sin_version"]),
    risk_section: null,
    events: [],
    data_provenance: "no_verificada",
    notice: "Esto no acredita cumplimiento",
    activation: "deshabilitada",
    can_confirm: false,
    authorizes_action: false,
    emission_recorded: false,
  };
}
test.beforeAll(async () => {
  bundle = await browserBundle(
    `import React from "react";import {createRoot} from "react-dom/client";import {ClientReportList} from ${JSON.stringify(path.resolve("components/informe/ClientReportList.tsx"))};
createRoot(document.getElementById("root")).render(React.createElement(ClientReportList,{organizationId:${JSON.stringify(org)},token:async()=>"PRUEBA"}));`
  );
});
async function setup(page: Page, value: any = list(), status = 200) {
  const requests: string[] = [];
  await page.route("http://test.invalid/**", (route) => {
    const url = route.request().url();
    requests.push(url);
    const match = url.match(/treatments\/([^/]+)\/assessments\/([^/]+)\/client-report\/v1/);
    const body = match ? report(match[1], match[2], "[FICTICIO] Informe abierto") : value;
    return route.fulfill({
      status,
      json: body,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.setContent(
    '<main style="max-width:1200px;margin:auto;padding:16px"><div id="root"></div></main>'
  );
  await page.addScriptTag({ content: bundle });
  if (process.env.CUMPLEIA_PREVIEW_CSS)
    await page.addStyleTag({ path: process.env.CUMPLEIA_PREVIEW_CSS });
  return requests;
}
const load = (page: Page) => page.getByRole("button", { name: "Ver expedientes" }).click();

test("no consulta hasta pedirlo y muestra el estado de cada documento por expediente", async ({
  page,
}) => {
  const requests = await setup(page);
  expect(requests).toHaveLength(0);
  await load(page);
  const table = page.getByRole("table", { name: "Expedientes", exact: true });
  await expect(table.getByRole("row")).toHaveCount(4);
  const first = table.getByRole("row").nth(1);
  await expect(first).toContainText("Remuneraciones del personal");
  await expect(first).toContainText("Obligación legal");
  await expect(first.locator('[data-document="eipd"]')).toContainText("Decisión: acepta");
  await expect(first.locator('[data-document="base"]')).toContainText(
    "Versión registrada, sin revisar"
  );
  await expect(first.locator('[data-document="infancia"]')).toContainText("Sin versión registrada");
  await expect(table.getByRole("row").nth(3)).toContainText("Sin base registrada");
  expect(requests).toHaveLength(1);
});
test("filtra por documento y por estado, sin mezclar documentos", async ({ page }) => {
  await setup(page);
  await load(page);
  const table = page.getByRole("table", { name: "Expedientes", exact: true });
  await page.getByRole("button", { name: "Con decisión", exact: true }).click();
  // En la EIPD solo Remuneraciones tiene decisión.
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(table).toContainText("Remuneraciones del personal");
  await page.getByRole("button", { name: "Base de licitud y fundamento", exact: true }).click();
  // En Base y fundamento solo Cámaras de seguridad tiene decisión.
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(table).toContainText("Cámaras de seguridad");
  await page.getByRole("button", { name: "Infancia y adolescencia", exact: true }).click();
  await expect(page.getByText("No hay expedientes en este estado.")).toBeVisible();
});
test("abre el informe del expediente elegido sin salir del panel", async ({ page }) => {
  const requests = await setup(page);
  await load(page);
  await page
    .getByRole("button", { name: "Abrir informe de [FICTICIO] Cámaras de seguridad" })
    .click();
  await expect(page.getByRole("article", { name: /Informe abierto/ })).toBeVisible();
  expect(
    requests.some((u) => u.includes(`/treatments/${t2}/assessments/${a2}/client-report/v1`))
  ).toBe(true);
  await expect(page.getByRole("button", { name: /aprobar|confirmar|activar/i })).toHaveCount(0);
});
test("sin expedientes se dice", async ({ page }) => {
  const v = list();
  v.items = [];
  await setup(page, v);
  await load(page);
  await expect(page.getByText("Aún no hay expedientes en esta organización.")).toBeVisible();
});
for (const mode of ["tenant", "confirm", "documents", "notice", "authorizes", "item-id"]) {
  test(`respuesta ${mode} bloquea el listado`, async ({ page }) => {
    const v = list();
    if (mode === "tenant") v.organization_id = t1;
    if (mode === "confirm") v.can_confirm = true;
    if (mode === "documents") v.items[0].documents.pop();
    if (mode === "notice") v.notice = "Cumple";
    if (mode === "authorizes") v.authorizes_action = true;
    if (mode === "item-id") v.items[0].assessment_id = "no-es-un-id";
    await setup(page, v);
    await load(page);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("table", { name: "Expedientes" })).toHaveCount(0);
  });
}
test("un fallo al actualizar retira el listado anterior", async ({ page }) => {
  await setup(page);
  await load(page);
  await expect(page.getByRole("table", { name: "Expedientes" })).toBeVisible();
  await page.unroute("http://test.invalid/**");
  await page.route("http://test.invalid/**", (route) =>
    route.fulfill({
      status: 403,
      json: { detail: "PRUEBA permiso retirado" },
      headers: { "Access-Control-Allow-Origin": "*" },
    })
  );
  await page.getByRole("button", { name: "Actualizar expedientes" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("table", { name: "Expedientes" })).toHaveCount(0);
});
