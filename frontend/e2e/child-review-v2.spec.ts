import { test, expect, type Page } from "@playwright/test";
import { browserBundle } from "./helpers/browser-bundle";

let script: string;
test.beforeAll(async () => {
  script =
    await browserBundle(`import React from "react";import {createRoot} from "react-dom/client";
    import {ChildEipdHistory} from "@/components/licitud/ChildEipdHistory";
    import {childEipdApi} from "@/lib/api/child-eipd";
    import {childReviewV2Api} from "@/lib/api/child-review-v2";
    const id="a0000000-0000-0000-0000-000000000001";
    const author="a0000000-0000-0000-0000-0000000000aa", me="a0000000-0000-0000-0000-0000000000bb";
    const authorityId="d0000000-0000-0000-0000-000000000001";
    const scope={organizationId:id,treatmentId:id,assessmentId:id,token:"PRUEBA"};
    const policy={policy:{policy_schema_version:1,policy_reference:"m3-t1-infancia-pruebas-negativas-v1",sources_status:"pendiente",acceptance_status:"pendiente",activation:"deshabilitada",allowed_decisions:["requiere_cambios","no_continuar"],global_policy_identity:{policy_version:1,policy_reference:"PRUEBA",policy_hash:"d".repeat(64)}},policy_hash:"e".repeat(64),authorizes_action:false,can_confirm:false};
    const row={id:"b0000000-0000-0000-0000-000000000001",organization_id:id,treatment_id:id,assessment_id:id,version:1,resolution_binding_version:4,stored_coverage:"contexto_v4",data_kind:"ficticios",document:{schema_version:1,document_reference:"PRUEBA: resolucion 1",document_version:"1",notes:null},context_snapshot:{context_schema_version:4,organization_id:id,treatment_id:id,assessment_id:id,child_adolescent_assessment:{assessment:{schema_version:1}}},document_hash:"a".repeat(64),context_hash:"b".repeat(64),child_material_hash:"c".repeat(64),created_by:author,created_at:"2026-10-16T10:00:00Z",authorizes_action:false,can_confirm:false};
    const v1={...row,id:"c0000000-0000-0000-0000-000000000001",response_schema_version:4,resolution_id:row.id,decision:"requiere_cambios",rationale:"PRUEBA: observacion anterior",review_reference:"PRUEBA: V1",created_at:"2026-10-17T10:00:00Z",policy_snapshot:policy.policy,policy_hash:policy.policy_hash,review_context_metadata:{metadata_schema_version:3,resolution_binding_version:4,context_schema_version:4,child_coverage:"contexto_v4",document_hash:row.document_hash,context_hash:row.context_hash,child_material_hash:row.child_material_hash,policy_hash:policy.policy_hash}};
    const demo=window.demo={calls:[],canReview:true,canFavorable:false,blocked:null,conflict:null,reviews:[]};
    const json=(v,status=200)=>new Response(JSON.stringify(v),{status});
    window.fetch=async(url,options)=>{
      demo.calls.push({url,options});
      if(options.method==="POST"&&url.endsWith("/reviews-v2")){
        if(demo.conflict)return json({detail:{code:demo.conflict}},409);
        const b=JSON.parse(options.body);
        const saved={id:"e0000000-0000-0000-0000-00000000000"+(demo.reviews.length+1),organization_id:id,treatment_id:id,assessment_id:id,resolution_id:row.id,authority_id:b.authority_id,actor_id:me,created_by:me,created_at:"2026-12-01T12:0"+demo.reviews.length+":00Z",data_kind:"ficticios",outcome:b.outcome,rationale:b.rationale,review_reference:b.review_reference,policy_reference:"m3-t1-infancia-revision-v2",document_hash:row.document_hash,context_hash:row.context_hash,child_material_hash:row.child_material_hash,authorizes_action:false,can_confirm:false};
        demo.reviews.push(saved);return json(saved,201);
      }
      if(url.endsWith("/review-state"))return json({resolution_id:row.id,reviews:demo.reviews,authority_id:demo.canReview?authorityId:null,blocked_reason:demo.blocked,can_review:demo.canReview,can_favorable:demo.canFavorable,authorizes_action:false,can_confirm:false});
      if(url.endsWith("/reviews"))return json([v1]);
      if(url.endsWith("/policy"))return json(policy);
      return json([row]);
    };
    const load=async()=>({policy:await childEipdApi.policy(scope),resolutions:await childEipdApi.list(scope),status:"borrador"});
    const root=createRoot(document.getElementById("root"));
    window.mount=()=>root.render(React.createElement(ChildEipdHistory,{
      load,create:d=>childEipdApi.create(scope,d),
      reviews:r=>childReviewV2Api.events(scope,r),
      review:(r,o,a,b)=>childReviewV2Api.record(scope,r,o,a,b),
      reviewAccess:async r=>{const s=await childReviewV2Api.state(scope,r);return {canReview:s.can_review,canFavorable:s.can_favorable,reason:s.can_review?"":(s.blocked_reason??"Sin facultad")};},
      readOnly:false,view:"all"}));`);
});
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: script });
});
async function open(page: Page, state: object = {}) {
  await page.evaluate((s) => Object.assign((window as any).demo, s), state);
  await page.evaluate(() => (window as any).mount());
  await page
    .getByRole("checkbox", { name: "Declaro que este registro usa datos ficticios" })
    .check();
  await page.getByRole("button", { name: "Abrir versión documental 1", exact: true }).click();
  await page.getByRole("tab", { name: /^2\. Revisión/ }).click();
  await expect(page.getByLabel("Resultado de la revisión documental")).toBeVisible();
}
const posts = (page: Page) =>
  page.evaluate(() => (window as any).demo.calls.filter((c: any) => c.options.method === "POST"));

test("sin facultad de revisión el formulario queda cerrado y explica por qué", async ({ page }) => {
  await open(page, {
    canReview: false,
    blocked: "Quien registró la versión documental no la revisa.",
  });
  await expect(page.getByTestId("review-blocked")).toContainText("no la revisa");
  await expect(page.getByLabel("Fundamento de la revisión *", { exact: true })).toBeDisabled();
  expect(await posts(page)).toHaveLength(0);
});

test("con facultad: favorable queda cerrado si el documento no está completo", async ({ page }) => {
  await open(page);
  const favorable = page.getByRole("option", { name: /Favorable/ });
  await expect(favorable).toHaveAttribute("disabled", "");
  await expect(favorable).toContainText("requiere el documento completo");
  await page.getByLabel("Resultado de la revisión documental").selectOption("no_continuar");
  await page.getByLabel("Fundamento de la revisión *", { exact: true }).fill("PRUEBA: motivo");
  await page.getByLabel("Referencia de la revisión *", { exact: true }).fill("PRUEBA-V2-1");
  await page.getByRole("button", { name: "Registrar revisión ficticia", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Revisión negativa registrada");
  const sent = await posts(page);
  expect(sent).toHaveLength(1);
  const body = JSON.parse(sent[0].options.body);
  expect(body).toMatchObject({
    data_kind: "ficticios",
    authority_id: "d0000000-0000-0000-0000-000000000001",
    outcome: "no_continuar",
    rationale: "PRUEBA: motivo",
    review_reference: "PRUEBA-V2-1",
  });
  expect(body.request_id).toMatch(/^[0-9a-f-]{36}$/);
  // El historial junta la política anterior y la V2, en orden de fecha.
  const items = page
    .getByRole("listitem")
    .filter({ hasText: "Resultado de la revisión documental" });
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("m3-t1-infancia-pruebas-negativas-v1");
  await expect(items.nth(1)).toContainText("m3-t1-infancia-revision-v2");
  await expect(items.nth(1)).toContainText("No continuar");
});

test("con el documento completo se puede concluir favorable sin confirmar ni activar", async ({
  page,
}) => {
  await open(page, { canFavorable: true });
  await page.getByLabel("Resultado de la revisión documental").selectOption("favorable");
  await expect(page.getByText(/No decide, no confirma ni activa/)).toBeVisible();
  await page.getByLabel("Fundamento de la revisión *", { exact: true }).fill("PRUEBA: revisado");
  await page.getByLabel("Referencia de la revisión *", { exact: true }).fill("PRUEBA-V2-2");
  await page.getByRole("button", { name: "Registrar revisión ficticia", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Revisión favorable registrada");
  const sent = await posts(page);
  expect(JSON.parse(sent[0].options.body).outcome).toBe("favorable");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Resultado de la revisión documental: Favorable" })
  ).toHaveCount(1);
});

test("un 409 por material obsoleto se explica junto al botón y conserva el formulario", async ({
  page,
}) => {
  await open(page, { conflict: "revision_material_obsoleto" });
  await page.getByLabel("Resultado de la revisión documental").selectOption("requiere_cambios");
  await page.getByLabel("Fundamento de la revisión *", { exact: true }).fill("PRUEBA: material");
  await page.getByLabel("Referencia de la revisión *", { exact: true }).fill("PRUEBA-V2-3");
  await page.getByRole("button", { name: "Registrar revisión ficticia", exact: true }).click();
  const alert = page.getByRole("alert");
  await expect(alert).toHaveCount(1);
  await expect(alert).toContainText("ya no coincide con el material guardado");
  await expect(page.locator("form").filter({ has: alert })).toBeVisible();
  await expect(page.getByLabel("Referencia de la revisión *", { exact: true })).toHaveValue(
    "PRUEBA-V2-3"
  );
});

test("sin la declaración de datos ficticios se explica por qué no se puede registrar", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("checkbox", { name: "Declaro que este registro usa datos ficticios" })
    .uncheck();
  await expect(page.getByTestId("review-needs-fictitious")).toContainText(
    "Declaro que este registro usa datos ficticios"
  );
  await expect(
    page.getByRole("button", { name: "Registrar revisión ficticia", exact: true })
  ).toBeDisabled();
});
