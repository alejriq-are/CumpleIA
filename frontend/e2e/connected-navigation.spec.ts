import { test, expect, type Locator, type Page } from "@playwright/test";
import { rm, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildConnectedHarness } from "./helpers/connected-harness";
let directory: string, script: string, css: string;
let viewerHarness: Awaited<ReturnType<typeof buildConnectedHarness>>;
let editorHarness: Awaited<ReturnType<typeof buildConnectedHarness>>;
const determinationText: Record<string, string> = {
  pendiente: "Pendiente de analizar",
  corresponde: "Corresponde",
  no_corresponde: "No corresponde",
  informacion_insuficiente: "Información insuficiente",
};
const org = "a0000000-0000-0000-0000-000000000001";
const ratVersionBundle = {
  actividad: { name: "PRUEBA actividad", business_area: "PRUEBA Comercial" },
  estado: "borrador",
  secciones: {
    finalidades: [{ purpose: "PRUEBA finalidad registrada", is_primary: true }],
    sistemas: [{ nombre: "PRUEBA CRM", provider: "PRUEBA Proveedor" }],
  },
  version: 1,
  reason: "PRUEBA primera versión",
  registered_by: "x",
};
const tid = "a0000000-0000-0000-0000-000000000002";
const aid = "a0000000-0000-0000-0000-000000000003";
const aid2 = "a0000000-0000-0000-0000-000000000004";
const series = "a0000000-0000-0000-0000-000000000005";
const organization = {
  id: org,
  name: "[FICTICIA] Organización conectada",
  role: "owner",
  rut: null,
  size: null,
  industry: null,
};
let faculties: Record<string, any[]> = {};
let facultyFailure = "";
let ratCurrent = true;
let ratLink: Record<string, unknown> = {
  linked: true,
  linked_version: 1,
  linked_at: "2026-12-18T12:00:00Z",
  latest_version: 1,
  has_newer_version: false,
  rat_has_unregistered_changes: false,
};
let ratReviews: any[] = [];
let ratDecisions: any[] = [];
let childAuthorities: any[] | null = null;
let planGaps: any[] = [];
let ratActivities: any[] | null = null;
let baseReviewList: any[] = [];
let baseReviewAt: string | null = null;
let childReview: any[] | null = [];
let childEventsById: Record<string, any[]> = {};
let childVersions: any[] = [];
const initialMembers = () => [
  {
    profile_id: "10000000-0000-0000-0000-000000000099",
    email: "persona.prueba@example.test",
    full_name: "Persona de prueba",
    role: "owner",
    display_name: null as string | null,
    job_title: "Gerenta general" as string | null,
    area: "Dirección" as string | null,
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    profile_id: "10000000-0000-0000-0000-000000000042",
    email: "revisora.prueba@example.test",
    full_name: null as string | null,
    role: "editor",
    display_name: null as string | null,
    job_title: null as string | null,
    area: null as string | null,
    created_at: "2026-01-02T00:00:00Z",
  },
];
let members = initialMembers();
let memberEvents: any[] = [];
// Funciones de revisar y decidir por persona (U2): 4 vigentes en 2 expedientes y 1 revocada.
const reviewer = "10000000-0000-0000-0000-000000000042";
const memberFn = (
  assessment: string,
  version: number,
  document: string,
  fn: string,
  state: string,
  quality: string | null = null,
  expires: string | null = null,
  registered = "2026-01-03T12:00:00Z"
) => ({
  profile_id: reviewer,
  treatment_id: tid,
  treatment_name: "[FICTICIA] Actividad mixta",
  assessment_id: assessment,
  assessment_version: version,
  document,
  function: fn,
  state,
  expires_at: expires,
  quality,
  registered_at: registered,
});
const initialMemberFunctions = () => [
  memberFn(aid, 1, "eipd", "revision", "vigente"),
  memberFn(aid, 1, "base", "decision", "vigente"),
  memberFn(aid, 1, "infancia", "decision", "vigente", "encargado"),
  memberFn(aid2, 2, "base", "revision", "vigente", null, "2026-12-31T12:00:00Z"),
  memberFn(aid2, 2, "eipd", "decision", "revocada"),
];
let memberFunctions: any[] = initialMemberFunctions();
let invitations: any[] = [];
let releaseValidation: (() => void) | undefined;
let releaseApplicability: (() => void) | undefined;
let records: Record<string, any>,
  determinations: Record<string, any>,
  calls: { path: string; method: string; org: string | null; body: any }[],
  errors: string[],
  mode: string;
const detail = {
  id: tid,
  organization_id: org,
  name: "[FICTICIA] Actividad mixta",
  status: "borrador",
  description: "PRUEBA alcance",
  organization_role: "responsable",
  business_area: "PRUEBA",
  data_flow_description: "PRUEBA",
  start_date: null,
  last_reviewed_at: null,
  next_review_at: null,
  retention_rule: "PRUEBA",
  deletion_method: "PRUEBA",
  has_automated_decisions: false,
  automated_decision_description: null,
  systems_declaration: "sin_sistemas",
  vendors_declaration: "sin_proveedores",
  international_transfers_declaration: "sin_transferencias",
  purposes: [
    { id: series, purpose: "[FICTICIA] Finalidad de prueba", is_primary: true, sort_order: 0 },
  ],
  data_categories: [
    {
      category_code: "identificacion",
      category_name: "Identificación",
      is_sensitive: false,
      notes: null,
    },
  ],
  data_subjects: [
    {
      category_code: "clientes",
      category_name: "Clientes",
      includes_children: true,
      includes_adolescents: false,
      notes: null,
    },
  ],
  data_sources: [],
  systems: [],
  vendors: [],
  international_transfers: [],
};
function assessment(id: string, version: number) {
  return {
    id,
    series_id: series,
    organization_id: org,
    treatment_id: tid,
    version,
    status: "borrador",
    purpose_snapshot: "[FICTICIA] Finalidad de prueba",
    created_at: "2026-12-18T15:30:00Z",
    rat_context_hash: "a".repeat(64),
    rat_context_snapshot: detail,
    legal_basis: null,
    justification: "[FICTICIA] Fundamento inicial",
    lia_assessment: null,
    child_adolescent_assessment: null,
    eipd_resolution_assessment: null,
  };
}
function applicability(id: string) {
  return (
    determinations[id] ?? {
      organization_id: org,
      treatment_id: tid,
      assessment_id: id,
      context_hash: "a".repeat(64),
      revision: 0,
      current: false,
      editable: true,
      eipd: { state: "pendiente", reason: "" },
      infancia: { state: "pendiente", reason: "" },
      history: [],
      can_confirm: false,
      activation: "deshabilitada",
    }
  );
}
test.setTimeout(30000);
test.beforeAll(async () => {
  ({ directory, script, css } = await buildConnectedHarness([organization], "http://test.invalid"));
  viewerHarness = await buildConnectedHarness(
    [{ ...organization, role: "viewer" }],
    "http://test.invalid"
  );
  editorHarness = await buildConnectedHarness(
    [{ ...organization, role: "editor" }],
    "http://test.invalid"
  );
});
test.afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  for (const harness of [viewerHarness, editorHarness]) {
    if (harness) await rm(harness.directory, { recursive: true, force: true });
  }
});
async function capture(page: Page, name: string) {
  const dir = process.env.CONNECTED_SCREENSHOTS;
  if (dir) {
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, name), fullPage: false });
  }
}
async function visit(page: Page, hash = "", bundle = script) {
  await page.goto("http://localhost:3999/" + hash);
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: bundle });
  await expect(page.getByRole("heading", { name: "Panel principal", exact: true })).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  records = { [aid]: assessment(aid, 1), [aid2]: assessment(aid2, 2) };
  determinations = {};
  faculties = {};
  facultyFailure = "";
  ratCurrent = true;
  ratLink = {
    linked: true,
    linked_version: 1,
    linked_at: "2026-12-18T12:00:00Z",
    latest_version: 1,
    has_newer_version: false,
    rat_has_unregistered_changes: false,
  };
  ratReviews = [];
  ratDecisions = [];
  childAuthorities = null;
  planGaps = [];
  ratActivities = null;
  baseReviewList = [];
  baseReviewAt = null;
  childReview = [];
  childEventsById = {};
  childVersions = [];
  members = initialMembers();
  memberEvents = [];
  memberFunctions = initialMemberFunctions();
  invitations = [];
  calls = [];
  errors = [];
  mode = "ok";
  releaseValidation = undefined;
  releaseApplicability = undefined;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", async (d) => (d.type() === "beforeunload" ? d.accept() : d.dismiss()));
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.hostname === "localhost")
      return route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' });
    if (url.hostname !== "test.invalid") return route.abort();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const pathname = url.pathname,
      method = req.method(),
      body = req.postDataJSON();
    calls.push({ path: pathname, method, org: req.headers()["x-organization-id"] ?? null, body });
    const result = (value: any, status = 200) =>
      route.fulfill({
        status,
        headers,
        contentType: "application/json",
        body: JSON.stringify(value),
      });
    if (mode === "deny" && pathname.startsWith("/rat"))
      return result({ detail: "PRUEBA sin acceso" }, 403);
    if (pathname === "/organizations" && method === "PATCH")
      return result({ id: "10000000-0000-0000-0000-000000000001", ...body });
    if (pathname === "/organizations/invitations" && method === "GET") return result(invitations);
    if (pathname === "/organizations/invitations" && method === "POST") {
      if (mode === "invite-fail")
        return result({ detail: { code: "ya_es_miembro", message: "PRUEBA ya pertenece." } }, 409);
      const made = {
        id: `40000000-0000-0000-0000-${String(invitations.length + 1).padStart(12, "0")}`,
        email: String(body.email).trim().toLowerCase(),
        role: body.role,
        job_title: body.job_title ?? null,
        area: body.area ?? null,
        state: "pending",
        created_by_email: "persona.prueba@example.test",
        created_at: "2026-01-03T10:00:00Z",
        expires_at: "2026-01-10T10:00:00Z",
        resolved_at: null,
      };
      invitations.unshift(made);
      return result({ ...made, code: "CodigoDePrueba_abcdefghijklmnopqrstuvwxyz012345" }, 201);
    }
    if (pathname.startsWith("/organizations/invitations/") && method === "DELETE") {
      const inv = invitations.find((i) => i.id === pathname.split("/").pop());
      if (!inv) return result({ detail: { code: "invitacion_no_encontrada" } }, 404);
      inv.state = "cancelled";
      inv.resolved_at = "2026-01-04T09:00:00Z";
      return route.fulfill({ status: 204, headers });
    }
    if (pathname === "/me" && method === "PATCH") {
      members[0].full_name = body.full_name || null;
      return result({
        id: members[0].profile_id,
        email: members[0].email,
        full_name: members[0].full_name,
        is_superadmin: false,
      });
    }
    if (pathname === "/organizations/members/events") return result(memberEvents);
    if (pathname === "/organizations/members/directory")
      return result(
        members.map((m) => ({
          profile_id: m.profile_id,
          full_name: m.full_name,
          role: m.role,
          job_title: m.job_title,
          area: m.area,
        }))
      );
    if (pathname.startsWith("/organizations/members/") && pathname.endsWith("/details")) {
      const who = members.find((m) => m.profile_id === pathname.split("/").slice(-2)[0]);
      if (!who) return result({ detail: { code: "miembro_no_encontrado" } }, 404);
      const details: Record<string, { before: string | null; after: string | null }> = {};
      for (const key of ["job_title", "area", "display_name"] as const) {
        if (!(key in body)) continue;
        const after = body[key] ? String(body[key]).trim() : null;
        if (after !== (who[key] ?? null)) details[key] = { before: who[key] ?? null, after };
        who[key] = after;
      }
      if ("display_name" in body && who.display_name) who.full_name = who.display_name;
      if (Object.keys(details).length > 0)
        memberEvents.unshift({
          id: `30000000-0000-0000-0000-${String(memberEvents.length + 1).padStart(12, "0")}`,
          action: "details_changed",
          actor_profile_id: members[0].profile_id,
          actor_email: members[0].email,
          actor_name: members[0].full_name,
          target_profile_id: who.profile_id,
          target_email: who.email,
          target_name: who.display_name ?? who.full_name,
          role_before: who.role,
          role_after: who.role,
          details,
          created_at: "2026-01-05T10:00:00Z",
        });
      return result(who);
    }
    if (pathname === "/organizations/members/functions")
      return mode === "functions-fail"
        ? result({ detail: "PRUEBA funciones no disponibles" }, 503)
        : result(memberFunctions);
    if (pathname.startsWith("/organizations/members/") && method !== "GET") {
      const target = members.find((m) => m.profile_id === pathname.split("/").pop());
      if (mode === "member-hierarchy")
        return result({ detail: { code: "jerarquia_roles", message: "PRUEBA jerarquía" } }, 403);
      if (!target) return result({ detail: { code: "miembro_no_encontrado" } }, 404);
      const actor = members[0].email;
      if (method === "PATCH") {
        memberEvents.unshift({
          id: `30000000-0000-0000-0000-${String(memberEvents.length + 1).padStart(12, "0")}`,
          action: "role_changed",
          actor_profile_id: members[0].profile_id,
          actor_email: actor,
          actor_name: members[0].full_name,
          target_profile_id: target.profile_id,
          target_email: target.email,
          target_name: target.display_name ?? target.full_name,
          role_before: target.role,
          role_after: body.role,
          created_at: "2026-01-03T10:00:00Z",
        });
        target.role = body.role;
        return result(target);
      }
      memberEvents.unshift({
        id: `30000000-0000-0000-0000-${String(memberEvents.length + 1).padStart(12, "0")}`,
        action: "removed",
        actor_profile_id: members[0].profile_id,
        actor_email: actor,
        actor_name: members[0].full_name,
        target_profile_id: target.profile_id,
        target_email: target.email,
        target_name: target.display_name ?? target.full_name,
        role_before: target.role,
        role_after: null,
        created_at: "2026-01-03T11:00:00Z",
      });
      members = members.filter((m) => m !== target);
      return route.fulfill({ status: 204, headers });
    }
    if (pathname === "/organizations/members")
      return mode === "members-fail"
        ? result({ detail: "PRUEBA personas no disponibles" }, 503)
        : result(members);
    if (pathname === "/licitud/next-reviews") return result(baseReviewList);
    if (pathname === `/licitud/treatments/${tid}/assessments/${aid}/next-review`) {
      if (method === "PUT") baseReviewAt = body.next_review_at;
      return result({
        assessment_id: aid,
        series_id: series,
        purpose_text: "[FICTICIA] Finalidad de prueba",
        next_review_at: baseReviewAt,
        set_by_id: baseReviewAt ? "a0000000-0000-0000-0000-0000000000f1" : null,
        set_by_name: baseReviewAt ? "Juan Vergara - Admin" : null,
        set_at: baseReviewAt ? "2026-12-29T15:00:00Z" : null,
      });
    }
    if (pathname === "/rat/treatments") return result(ratActivities ?? [detail]);
    if (pathname === `/rat/treatments/${tid}/versions/preview`)
      return result({
        material: { actividad: {}, estado: "borrador", secciones: {} },
        source_hash: "a".repeat(64),
        latest_version: 1,
      });
    if (pathname === `/rat/treatments/${tid}/versions` && route.request().method() === "POST") {
      const sent = route.request().postDataJSON() ?? {};
      return result(
        {
          id: "f0000000-0000-0000-0000-000000000002",
          version: 2,
          created_by: members[0].profile_id,
          created_at: "2026-12-23T15:00:00Z",
          reason: sent.reason,
          bundle_hash: "b".repeat(64),
          bundle: { ...ratVersionBundle, version: 2, reason: sent.reason },
        },
        201
      );
    }
    if (pathname === `/rat/treatments/${tid}/versions`)
      return result([
        {
          id: "f0000000-0000-0000-0000-000000000001",
          version: 1,
          created_by: members[0].profile_id,
          created_at: "2026-12-22T15:00:00Z",
          reason: "PRUEBA primera versión",
          bundle_hash: "b".repeat(64),
        },
      ]);
    if (pathname === `/rat/treatments/${tid}/versions/f0000000-0000-0000-0000-000000000001`)
      return result({
        id: "f0000000-0000-0000-0000-000000000001",
        version: 1,
        created_by: members[0].profile_id,
        created_at: "2026-12-22T15:00:00Z",
        reason: "PRUEBA primera versión",
        bundle_hash: "b".repeat(64),
        bundle: ratVersionBundle,
      });
    // Revisión y decisión de la versión del RAT: por actividad, sin evaluación.
    const ratVersionState = pathname.match(
      new RegExp(`^/rat/treatments/${tid}/versions/([^/]+)/(review|decision)-state$`)
    );
    if (ratVersionState)
      return result({
        organization_id: org,
        treatment_id: tid,
        version_id: ratVersionState[1],
        ...(ratVersionState[2] === "review"
          ? {
              reviews: ratReviews,
              authority_id: null,
              can_review: false,
              blocked_reason: "Se requiere una función de revisión vigente para esta actividad",
              may_manage: true,
            }
          : {
              decisions: ratDecisions,
              latest_review_id: null,
              authority_id: null,
              can_decide: false,
              can_accept: false,
              blocked_reason: "Se requiere una función de decisión vigente para esta actividad",
              acceptance_blocked_reason: "Falta una revisión favorable",
              may_manage: true,
            }),
      });
    if (pathname === `/rat/treatments/${tid}/events`)
      return result([
        {
          id: "e0000000-0000-0000-0000-000000000003",
          treatment_id: tid,
          actor_profile_id: members[0].profile_id,
          action: "finalidades_modificadas",
          details: {
            antes: [{ purpose: "PRUEBA finalidad antigua" }],
            despues: [{ purpose: "PRUEBA finalidad nueva" }],
          },
          created_at: "2026-12-23T12:00:00Z",
        },
        {
          id: "e0000000-0000-0000-0000-000000000002",
          treatment_id: tid,
          actor_profile_id: members[0].profile_id,
          action: "campos_modificados",
          details: { campos: { business_area: { antes: null, despues: "PRUEBA Comercial" } } },
          created_at: "2026-12-22T12:00:00Z",
        },
        {
          id: "e0000000-0000-0000-0000-000000000001",
          treatment_id: tid,
          actor_profile_id: members[0].profile_id,
          action: "creada",
          details: { nombre: "PRUEBA actividad" },
          created_at: "2026-12-21T12:00:00Z",
        },
      ]);
    if (pathname === `/rat/treatments/${tid}`) {
      if (mode === "hold")
        await new Promise<void>((resolve) => {
          releaseValidation = resolve;
        });
      return result(
        mode.startsWith("scope")
          ? {
              ...detail,
              data_subjects: [
                ...detail.data_subjects,
                {
                  category_code: "hijos",
                  category_name: "Hijos de clientes · 10 a 17 años",
                  includes_children: true,
                  includes_adolescents: true,
                  notes: "[FICTICIA] Alcance mixto",
                },
              ],
            }
          : detail
      );
    }
    if (pathname === "/autoevaluacion/completa/funciones/revision")
      return result(
        method === "POST"
          ? {}
          : [
              {
                id: "auth-rev-1",
                subject_id: members[0].profile_id,
                subject_id_name: members[0].full_name,
                created_by_name: members[0].full_name,
                created_at: "2026-12-28T12:00:00Z",
                sequence: 1,
                action: "grant",
                expires_at: null,
                reason: "[FICTICIA] Revisión de la autoevaluación",
                reference: "Memo ficticio",
              },
            ]
      );
    if (pathname === "/autoevaluacion/completa/funciones/decision") return result([]);
    if (pathname === "/autoevaluacion/completa/catalogo")
      return result({
        catalog_version: "1.1.0-prototipo-dos-etapas",
        catalog_status: "borrador_para_revision_juridica",
        legal_caveat: "[FICTICIA] Catálogo en borrador.",
        help_disclaimer: null,
        flags: [{ code: "consent", label: "[FICTICIA] Usa consentimiento" }],
        sections: [
          {
            id: "s1",
            title: "[FICTICIA] Sección inicial",
            articles: "Art. 3",
            questions: [
              {
                id: "g1",
                article: "Art. 3",
                text: "[FICTICIA] Pregunta general 1",
                nature: "obligacion_legal",
                applies_if: "all",
                evidence: "Evidencia ficticia",
                corrective_action: "Acción ficticia",
                interpretive_note: "",
              },
            ],
          },
        ],
      });
    if (pathname === "/autoevaluacion/completa/resultados")
      return result({
        catalog_version: "1.1.0-prototipo-dos-etapas",
        legal_caveat: "Catálogo en borrador.",
        assessment_date: "2026-12-27",
        effective_date: "2027-10-15",
        before_effective: true,
        summary: {
          gaps_total: 0,
          gaps_by_risk: { alto: 0, medio: 0, bajo: 0 },
          opportunities_total: 0,
          unanswered_applicable_questions: 1,
          pending_questions: 1,
          pending_flags: 1,
          declared_compliant_pending_check: 0,
        },
        gaps: planGaps,
        opportunities: [],
      });
    if (pathname === "/autoevaluacion/completa")
      return result({
        id: null,
        catalog_version: "1.1.0-prototipo-dos-etapas",
        scope: [
          {
            flag_code: "consent",
            status: "pendiente",
            rationale: null,
            source: null,
            decided_at: null,
          },
        ],
        answers: [],
        progress: {
          general: {
            total: 1,
            answered: 0,
            yes: 0,
            partial: 0,
            no: 0,
            na: 0,
            value: null,
            provisional: true,
          },
          conditional: {
            total: 0,
            answered: 0,
            yes: 0,
            partial: 0,
            no: 0,
            na: 0,
            value: null,
            provisional: false,
            catalog_total: 1,
            pending_questions: 1,
            not_applicable_questions: 0,
          },
          complementary: { total: 0, answered: 0 },
          scope_pending_flags: 1,
          scope_total_flags: 1,
        },
        free_answers_available: 0,
      });
    if (pathname.endsWith("/assessments"))
      return result(url.searchParams.get("offset") === "50" ? [] : Object.values(records));
    const match = pathname.match(/\/assessments\/([^/]+)/);
    const id = match?.[1] ?? aid;
    if (pathname.endsWith("/scope-review/preview"))
      return result({
        review_hash: "c".repeat(64),
        changed: true,
        editable: true,
        before: {
          ...records[id].rat_context_snapshot,
          data_subjects: records[id].rat_context_snapshot.data_subjects.map((v: object) =>
            Object.fromEntries(Object.entries(v).reverse())
          ),
        },
        after: {
          ...detail,
          purpose: records[id].purpose_snapshot,
          data_subjects: [
            ...detail.data_subjects,
            {
              category_code: "hijos",
              category_name: "Hijos de clientes",
              includes_children: true,
              includes_adolescents: true,
              notes: "PRUEBA 10 a 17 años",
            },
          ],
        },
        history: [],
      });
    if (pathname.endsWith("/scope-review")) {
      if (mode === "scope-conflict")
        return result({ detail: "El RAT cambió. Compara nuevamente antes de actualizar" }, 409);
      records[id] = {
        ...records[id],
        rat_context_hash: "c".repeat(64),
        rat_context_snapshot: {
          ...detail,
          purpose: records[id].purpose_snapshot,
          data_subjects: [
            ...detail.data_subjects,
            {
              category_code: "hijos",
              category_name: "Hijos de clientes",
              includes_children: true,
              includes_adolescents: true,
            },
          ],
        },
      };
      determinations[id] = { ...applicability(id), context_hash: "c".repeat(64), current: false };
      return result(records[id]);
    }
    if (pathname.endsWith("/applicability")) {
      if (method === "GET" && mode === "app-readonly")
        return result({ ...applicability(id), editable: false });
      if (method === "GET" && mode === "app-unauthorized")
        return result({ detail: "PRUEBA token no válido" }, 401);
      if (method === "GET" && mode === "app-forbidden")
        return result({ detail: "PRUEBA sin permiso para esta evaluación" }, 403);
      if (method === "GET" && mode === "app-offline") return route.abort("internetdisconnected");
      if (method === "GET" && ["app-hold-fail", "app-hold"].includes(mode)) {
        const fail = mode === "app-hold-fail";
        await new Promise<void>((resolve) => {
          releaseApplicability = resolve;
        });
        if (fail) return result({ detail: "PRUEBA determinación no disponible" }, 503);
      }
      if (method === "GET" && mode === "app-fail")
        return result({ detail: "PRUEBA determinación no disponible" }, 503);
      if (method === "POST") {
        const prev = applicability(id);
        if (mode === "conflict" || body.expected_revision !== prev.revision)
          return result({ detail: "PRUEBA cambio concurrente" }, 409);
        determinations[id] = {
          ...prev,
          ...body,
          revision: prev.revision + 1,
          current: true,
          history: [
            ...prev.history,
            {
              revision: prev.revision + 1,
              created_at: "2026-10-25T19:45:00+00:00",
              created_by: "a0000000-0000-0000-0000-000000000099",
              eipd: body.eipd,
              infancia: body.infancia,
            },
          ],
        };
      }
      return result(
        mode === "wrong-applicability"
          ? { ...applicability(id), assessment_id: aid2 }
          : applicability(id)
      );
    }
    if (pathname.endsWith("/support"))
      return result({
        schema_version: 1,
        organization_id: org,
        treatment_id: tid,
        assessment_id: id,
        document_hash: "a".repeat(64),
        risk_evaluation: null,
        risk_history: [],
        annexes: [],
        can_confirm: false,
        activation: "deshabilitada",
      });
    if (pathname.endsWith("/rat-link")) return result(ratLink);
    if (pathname.endsWith("/readiness"))
      return result({
        assessment_id: id,
        rat_context_current: ratCurrent,
        eipd_controls_v5: null,
      });
    if (pathname.endsWith("/eipd-child/v4/resolutions")) return result([]);
    if (pathname.endsWith("/eipd-child/v4/policy"))
      return result({
        policy: {
          policy_schema_version: 1,
          policy_reference: mode === "9a-child" ? "m3-t1-infancia-pruebas-negativas-v1" : "PRUEBA",
          sources_status: "pendiente",
          acceptance_status: "pendiente",
          activation: "deshabilitada",
          allowed_decisions: ["requiere_cambios", "no_continuar"],
          global_policy_identity: {
            policy_version: 1,
            policy_reference: "PRUEBA",
            policy_hash: "d".repeat(64),
          },
        },
        policy_hash: "e".repeat(64),
        authorizes_action: false,
        can_confirm: false,
      });
    if (pathname.endsWith("/eipd-versions/v1") && method === "GET") return result([]);
    if (pathname.endsWith("/base-fundamento-versions/v1") && method === "GET") return result([]);
    if (match && records[id] && pathname.endsWith(id)) {
      if (method === "PATCH" && mode === "patch-fail")
        return result({ detail: "[FICTICIA] Guardado rechazado" }, 422);
      if (method === "PATCH") records[id] = { ...records[id], ...body };
      return result(records[id]);
    }
    if (
      /\/organization-acceptance\/v1\/authority$/.test(pathname) &&
      method === "GET" &&
      childAuthorities
    )
      return result({ authorities: childAuthorities });
    if (
      /\/organization-acceptance\/v1\/authority$/.test(pathname) &&
      method === "POST" &&
      childAuthorities
    ) {
      const revision = childAuthorities.filter((a) => a.actor_id === body.actor_id).length + 1;
      if (body.expected_revision !== revision - 1)
        return result({ detail: { code: "facultad_revision_obsoleta" } }, 409);
      childAuthorities.push({
        id: `30000000-0000-0000-0000-${String(childAuthorities.length + 1).padStart(12, "0")}`,
        actor_id: body.actor_id,
        revision,
        action: body.action,
        created_at: "2026-12-01T12:00:00Z",
      });
      return result(childAuthorities.at(-1), 201);
    }
    if (/\/eipd-child\/v4\/review-authorities$/.test(pathname) && childReview) {
      if (method === "GET")
        return result({
          actor_id: "10000000-0000-0000-0000-000000000099",
          may_designate: true,
          authorities: childReview,
        });
      const revision = childReview.filter((a) => a.actor_id === body.actor_id).length + 1;
      if (body.expected_revision !== revision - 1)
        return result({ detail: { code: "facultad_revision_obsoleta" } }, 409);
      childReview.push({
        id: `20000000-0000-0000-0000-${String(childReview.length + 1).padStart(12, "0")}`,
        actor_id: body.actor_id,
        revision,
        action: body.action,
        created_at: "2026-12-01T12:00:00Z",
      });
      return result(childReview.at(-1), 201);
    }
    const childEv = pathname.match(/\/organization-acceptance\/v1\/resolutions\/([^/]+)\/events$/);
    if (childEv && method === "GET") return result(childEventsById[childEv[1]] ?? []);
    // Funciones del RAT: se otorgan por actividad, sin evaluación.
    const ratFaculty = pathname.match(/\/rat\/treatments\/[^/]+\/(review|decision)-authorities$/);
    if (ratFaculty) {
      const key = `rat:${ratFaculty[1]}`;
      if (method === "GET") return result(faculties[key] ?? []);
      if (key === facultyFailure) return result({ detail: "PRUEBA facultad no registrada" }, 409);
      const list = (faculties[key] ??= []);
      const sequence = list.filter((f) => f.subject_id === body.subject_id).length + 1;
      list.push({
        id: `f-${key}-${list.length + 1}`,
        subject_id: body.subject_id,
        action: body.action,
        sequence,
        reason: body.reason,
        reference: body.reference,
        created_by: "10000000-0000-0000-0000-000000000099",
        created_at: "2026-12-01T12:00:00Z",
        expires_at: body.expires_at,
      });
      return result(list.at(-1), 201);
    }
    const faculty = pathname.match(
      /\/assessments\/[^/]+\/(eipd-versions|base-fundamento-versions)\/v1\/(review|decision)-authorities(\/history)?$/
    );
    if (faculty) {
      const key = `${faculty[1] === "eipd-versions" ? "eipd" : "base"}:${faculty[2]}`;
      if (method === "GET") return result(faculties[key] ?? []);
      if (key === facultyFailure) return result({ detail: "PRUEBA facultad no registrada" }, 409);
      const list = (faculties[key] ??= []);
      const sequence = list.filter((f) => f.subject_id === body.subject_id).length + 1;
      list.push({
        id: `f-${key}-${list.length + 1}`,
        subject_id: body.subject_id,
        action: body.action,
        sequence,
        reason: body.reason,
        reference: body.reference,
        created_by: "10000000-0000-0000-0000-000000000099",
        created_at: "2026-12-01T12:00:00Z",
        expires_at: body.expires_at,
      });
      return result(list.at(-1), 201);
    }
    return result({ detail: "Ruta de prueba no implementada" }, 404);
  });
  await visit(page);
});
const main = (page: Page) => page.locator("main.prototype-work");
// Avisos del formulario: la barra común tiene los suyos (step-bar-status) y no cuentan aquí.
const formAlert = (page: Page) =>
  main(page)
    .getByRole("alert")
    .filter({ hasNotText: /^No se guardó / });
const formStatus = (page: Page) =>
  main(page)
    .getByRole("status")
    .filter({ hasNotText: /^Cambios guardados\.$/ });
// Sin permiso o sin datos, la barra no ofrece Guardar o lo deja deshabilitado.
const saveUnavailable = (page: Page) =>
  expect
    .poll(async () => {
      const save = page.getByTestId("step-save");
      return (await save.count()) === 0 || (await save.isDisabled());
    })
    .toBe(true);
async function mod(page: Page, name: string) {
  const mobile = page.getByRole("button", { name: "Abrir menú", exact: true });
  if (await mobile.isVisible()) await mobile.click();
  await page
    .getByRole("navigation", { name: "Módulos del espacio de trabajo" })
    .getByRole("button", { name, exact: true })
    .click();
}
async function section(page: Page, name: string, literal = false) {
  if (name === "Versiones registradas" && !literal) name = "Versiones EIPD";
  const trigger = page.locator("header").getByRole("button", { name: "Secciones", exact: true });
  if (await trigger.isVisible()) {
    await trigger.click();
    await page
      .getByRole("dialog", { name: "Secciones del módulo", exact: true })
      .getByRole("button", { name, exact: true })
      .click();
  } else {
    const bar = page.locator(".connected-desktop-sections");
    const stages = bar.getByRole("navigation", { name: "Etapas del módulo" });
    const inRow = () =>
      bar.locator(".connected-section-tabs").getByRole("link", { name, exact: true });
    if (await inRow().count()) await inRow().click();
    else if (await stages.getByRole("link", { name, exact: true }).count())
      await stages.getByRole("link", { name, exact: true }).click();
    else {
      // La sección vive en otra etapa: se abre la etapa y se elige la sección en la segunda fila.
      // La disponibilidad de EIPD e Infancia se consulta al guardar, así que se reintenta.
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const total = await stages.locator("> a, > button").count();
        for (let i = 0; i < total; i += 1) {
          await stages.locator("> a, > button").nth(i).click();
          // La segunda fila se repinta tras el cambio de etapa; en CI tarda más que en local.
          await inRow()
            .first()
            .waitFor({ timeout: 300 })
            .catch(() => undefined);
          if (await inRow().count()) {
            await inRow().click();
            return;
          }
        }
        await page.waitForTimeout(500);
      }
      throw new Error(`Sección no encontrada: ${name}`);
    }
  }
}
// Pestaña de etapa de la barra de escritorio (enlace o botón según esté disponible).
function stageTab(page: Page, name: string) {
  return page
    .locator("header")
    .getByRole("navigation", { name: "Etapas del módulo" })
    .locator("a, button")
    .filter({
      hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s*\\d+/\\d+)?$`),
    });
}
// A previously copied URL may still be opened while the menu explains a read failure.
async function openSavedRoute(page: Page, target: string, step = 0) {
  await page.evaluate(
    ({ target, step }) => {
      const params = new URLSearchParams(window.location.hash.split("?")[1]);
      params.delete("step");
      if (step) params.set("step", String(step));
      window.location.hash = `/licitud/${target}?${params}`;
    },
    { target, step }
  );
}
async function choose(page: Page, id = aid) {
  await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
  await dialog.getByLabel("Tratamiento del RAT", { exact: true }).selectOption(tid);
  await dialog.getByLabel("Finalidad de la evaluación", { exact: true }).selectOption(series);
  await dialog.getByLabel("Evaluación", { exact: true }).selectOption(id);
  await dialog.getByRole("button", { name: "Aplicar contexto", exact: true }).click();
  await expect(dialog).not.toBeVisible();
}
// Al abrir una evaluación se entra en el Resumen; la mayoría de las pruebas parten de
// Determinar aplicabilidad, así que este auxiliar pasa de una a otra.
async function legalEntry(page: Page) {
  await choose(page);
  await mod(page, "Bases de licitud");
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
}
async function legal(page: Page) {
  await legalEntry(page);
  await section(page, "Determinar aplicabilidad");
  await expect(
    main(page).getByRole("heading", { name: "Determinar aplicabilidad", exact: true })
  ).toBeVisible();
}
async function enable(page: Page) {
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Revisión manual");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(
    main(page).getByText("Determinación guardada en el servidor.", { exact: true })
  ).toBeVisible();
}

test("aplicabilidad: preguntas numeradas con ayuda que no escribe en el formulario", async ({
  page,
}) => {
  await legal(page);
  const area = main(page);
  await expect(area.getByText("S01-01 · ¿Corresponde documentar EIPD?")).toBeVisible();
  await expect(area.getByText("S02-02 · Fundamento sobre infancia y adolescencia.")).toBeVisible();
  await expect(area.getByTestId("ayuda-campo")).toHaveCount(4);
  const help = area.getByTestId("ayuda-campo").first();
  await help.getByText("¿Qué significa? Ayuda de S01-01").click();
  await expect(help.getByText("art. 15 ter")).toBeVisible();
  await expect(help.getByText("Información insuficiente:", { exact: false })).toBeVisible();
  await expect(area.getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue("");
});

test("aplicabilidad guardada, aislamiento, enlaces y reapertura desde servidor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await legal(page);
  await page.locator("header").getByRole("button", { name: "Secciones", exact: true }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Tratamiento y alcance de la EIPD", exact: true })
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await enable(page);
  await capture(page, "conectada-aplicabilidad-escritorio.png");
  await section(page, "Medidas de mitigación");
  await expect(
    main(page).getByRole("heading", { name: "Determinar aplicabilidad", exact: true })
  ).not.toBeVisible();
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Borrador uno");
  await choose(page, aid2);
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  await choose(page, aid);
  await section(page, "Base y fundamento");
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Borrador uno"
  );
  await page.reload();
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: script });
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Fundamento inicial"
  );
  await section(page, "Determinar aplicabilidad");
  await expect(
    main(page)
      .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
      .getByLabel("Corresponde", { exact: true })
  ).toBeChecked();
  expect(
    calls
      .filter((v) => v.path.endsWith("/applicability") && v.method === "POST")
      .every((v) => v.org === org)
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("Resumen de la evaluación muestra lo guardado, el siguiente paso y Próximamente", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  const next = main(page).getByRole("region", { name: "Siguiente paso recomendado" });
  await expect(next).toContainText("Determinar aplicabilidad");
  const stages = main(page).getByRole("region", { name: "Etapas de la evaluación" });
  await expect(stages.getByText("Próximamente", { exact: true })).toBeVisible();
  await expect(
    main(page).getByText("Esto no acredita cumplimiento", { exact: false })
  ).toBeVisible();
  await section(page, "Determinar aplicabilidad");
  await enable(page);
  await section(page, "Resumen de la evaluación");
  await expect(next).toContainText("Completar Base y fundamento");
  const completion = main(page).getByRole("region", { name: "Completar", exact: true });
  await expect(completion.getByText("Habilitada", { exact: true })).toBeVisible();
  await expect(main(page).getByText("Sin base elegida", { exact: true })).toBeVisible();
  await next.getByRole("button", { name: "Ir a Base y fundamento", exact: true }).click();
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
test("F1 la declaración de datos ficticios es única, está en la cinta y se conserva al navegar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  const ribbon = page.locator(".prototype-demo");
  const declaration = ribbon.getByLabel("Declaro que esta sesión usa solo datos ficticios");
  await expect(declaration).not.toBeChecked();
  await expect(
    main(page).getByLabel("Declaro que esta prueba utiliza únicamente datos ficticios.")
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ver pendientes (0)" })).toBeVisible();
  await declaration.check();
  await section(page, "Resumen de la evaluación");
  await section(page, "Determinar aplicabilidad");
  await expect(declaration).toBeChecked();
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Pendiente F1");
  await expect(page.getByRole("button", { name: "Ver pendientes (1)" })).toBeVisible();
  expect(errors).toEqual([]);
});
test("4c-2 la pestaña Preparar muestra el mismo avance que el Resumen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const chip = stageTab(page, "Preparar").locator(".connected-stage-progress");
  const summary = main(page).getByRole("region", { name: "Etapas de la evaluación" });
  const read = async () => {
    const [done, total] = (await chip.innerText()).split("/").map(Number);
    await expect(summary).toContainText(`${done} de ${total} secciones con datos guardados.`);
    return done;
  };
  const before = await read();
  // Los anexos son opcionales: sin anexos el avance no queda incompleto por eso.
  await expect(main(page)).toContainText("Opcional · sin anexos registrados");
  await expect(stageTab(page, "Preparar")).toHaveAccessibleDescription(
    `${before} de 2 secciones con datos guardados`
  );
  await expect(stageTab(page, "EIPD")).toHaveCount(0);
  await section(page, "Determinar aplicabilidad");
  await enable(page);
  await section(page, "Resumen de la evaluación");
  expect(await read()).toBe(before + 1);
  expect(errors).toEqual([]);
});
test("4c-3 el panel móvil marca la etapa actual y muestra el avance de Preparar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  await page.getByRole("button", { name: "Secciones", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
  const progress = drawer.getByText(/^\d+ de 2 secciones con datos guardados$/);
  await expect(progress).toHaveCount(1);
  const current = drawer.locator('[data-current-stage="true"]');
  await expect(current).toHaveCount(1);
  await expect(current.getByRole("button", { name: "Resumen de la evaluación" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  // El avance coincide con el de la pestaña de escritorio y con el del Resumen.
  const [done] = (await progress.innerText()).split(" ").map(Number);
  await page.keyboard.press("Escape");
  await expect(main(page).getByRole("region", { name: "Etapas de la evaluación" })).toContainText(
    `${done} de 2 secciones con datos guardados.`
  );
  await capture(page, "4c3-panel-movil.png");
  expect(errors).toEqual([]);
});
test("Las pestañas ponen los tres documentos al mismo nivel y Anexos como pestaña propia", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await legal(page);
  await enable(page);
  const stages = page
    .locator("header")
    .getByRole("navigation", { name: "Etapas del módulo" })
    .locator("a, button");
  await expect(stages).toHaveText([
    "Resumen de la evaluación",
    /^Preparar\s*\d+\/2$/,
    "Base y fundamento",
    "EIPD",
    "Infancia y adolescencia · Bloqueada",
    "Anexos de respaldo",
    "Versiones registradas",
    "Historial y descargas",
  ]);
  // Preparar solo agrupa lo previo: actividad, alcance y aplicabilidad.
  await stageTab(page, "Preparar").click();
  await expect(
    page.locator("header").locator(".connected-section-tabs").getByRole("link")
  ).toHaveText([
    "Actividad y evaluaciones",
    "Alcance de la evaluación",
    "Determinar aplicabilidad",
  ]);
  await stageTab(page, "Base y fundamento").click();
  await expect(page).toHaveURL(/#\/licitud\/base\?/);
  await stageTab(page, "Anexos de respaldo").click();
  await expect(page).toHaveURL(/#\/licitud\/anexos\?/);
  expect(calls.filter((call) => call.method !== "GET")).toHaveLength(1);
  expect(errors).toEqual([]);
});
test("4c-2 el panel móvil no repite Resumen como rótulo y botón", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await legal(page);
  await page.getByRole("button", { name: "Secciones", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
  await expect(
    drawer.getByRole("button", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Resumen", exact: true })).toHaveCount(0);
  await expect(drawer.getByRole("heading", { name: "Preparar", exact: true })).toBeVisible();
});
test("Versiones registradas distingue EIPD, Base y fundamento e Infancia", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Versiones registradas");
  const selector = main(page).getByRole("navigation", { name: "Versiones registradas" });
  const eipd = selector.getByRole("button", { name: "Documento EIPD", exact: true });
  const base = selector.getByRole("button", { name: "Documento Base y fundamento", exact: true });
  const child = selector.getByRole("button", {
    name: "Documento Infancia y adolescencia",
    exact: true,
  });
  await expect(eipd).toHaveAttribute("aria-current", "page");
  await expect(base).not.toHaveAttribute("aria-current", "page");
  await base.click();
  await expect(base).toHaveAttribute("aria-current", "page");
  await expect(eipd).not.toHaveAttribute("aria-current", "page");
  await child.click();
  await expect(child).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Bases de licitud › Versiones de infancia y adolescencia"
  );
  const banner = main(page).getByTestId("document-banner");
  await expect(banner).toHaveAttribute("data-document", "infancia");
  await expect(banner).toContainText("Documento: Infancia y adolescencia");
  await expect(banner).toContainText("Sin versiones registradas");
  await base.click();
  await expect(banner).toHaveAttribute("data-document", "base");
  await expect(banner).toContainText("Documento: Base y fundamento");
  await eipd.click();
  await expect(banner).toHaveAttribute("data-document", "eipd");
  await expect(banner).toContainText("Documento: EIPD");
  await expect(
    page
      .locator(".connected-section-tabs")
      .getByRole("link", { name: "Alcance guardado de la evaluación", exact: true })
  ).toBeVisible();
  await expect(selector.getByText("Consultas de solo lectura")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Resumen muestra el estado de cada documento", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const vid = "11111111-1111-4111-8111-111111111111";
  await page.route("**/eipd-versions/v1", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([
        {
          id: vid,
          version: 2,
          created_at: "2026-11-30T12:00:00Z",
          reason: "PRUEBA",
          bundle_hash: "a".repeat(64),
        },
      ]),
    });
  });
  await page.route("**/eipd-versions/v1/" + vid + "/review-state", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ version_id: vid, reviews: [] }),
    });
  });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const waiting = main(page).getByRole("region", { name: "Estado de los documentos registrados" });
  await expect(waiting).toContainText(
    "1 documento con una versión registrada sin revisión, a la espera de otra persona."
  );
  await expect(waiting).toContainText("EIPD");
  await expect(waiting).toContainText("Versión 2 · esperando revisión de otra persona");
  await expect(waiting.getByText("Sin versiones registradas")).toHaveCount(2);
  await waiting.getByRole("button", { name: "Abrir versiones de Infancia y adolescencia" }).click();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Bases de licitud › Versiones de infancia y adolescencia"
  );
  expect(errors).toEqual([]);
});
type CurrentCase = {
  name: string;
  kind?: "eipd" | "base";
  versions: number;
  decisions?: Record<number, object[]>;
  reasons?: Record<number, string>;
  latestReviews?: object[];
  fail?: boolean;
  accepted: string | RegExp;
  latest?: string | RegExp;
};
const acepta = (n: number) => ({
  sequence: 1,
  outcome: "acepta",
  reference: "SIMULADA-ACTA-" + n,
  created_at: "2026-11-20T10:00:00Z",
});
const currentCases: CurrentCase[] = [
  {
    name: "la última versión no aceptada y una anterior sí",
    versions: 3,
    decisions: { 2: [acepta(2)] },
    accepted: "Versión 2 · aceptada el 20-11-2026 · acta SIMULADA-ACTA-2",
    latest: "Versión 3 · registrada el 03-11-2026 · Sin revisión",
  },
  {
    name: "la última versión es la aceptada",
    versions: 2,
    decisions: { 2: [acepta(2)] },
    accepted: "Versión 2 · aceptada el 20-11-2026",
    latest: "es la versión aceptada",
  },
  {
    name: "ninguna versión aceptada",
    versions: 2,
    latestReviews: [{ outcome: "favorable" }],
    accepted: "Ninguna versión aceptada todavía.",
    latest: "Revisada (favorable), sin decisión",
  },
  {
    name: "decisión de requiere cambios en la última",
    versions: 2,
    decisions: {
      2: [{ sequence: 1, outcome: "requiere_cambios", reference: "X", created_at: "" }],
    },
    accepted: "Ninguna versión aceptada todavía.",
    latest: "Decisión de la organización: requiere cambios",
  },
  {
    name: "muchas versiones sin aceptación",
    versions: 12,
    accepted: "Ninguna entre las últimas 8 versiones",
    latest: "Versión 12",
  },
  {
    name: "Base y fundamento aceptada que requiere nueva revisión",
    kind: "base",
    versions: 2,
    decisions: { 1: [acepta(1)] },
    reasons: { 1: "Existe una revisión posterior a la decisión registrada" },
    accepted: "Requiere nueva revisión: Existe una revisión posterior a la decisión registrada.",
    latest: "Versión 2",
  },
  {
    name: "Base y fundamento aceptada sin diferencias",
    kind: "base",
    versions: 1,
    decisions: { 1: [acepta(1)] },
    accepted: "Sin diferencias detectadas con el material actual.",
    latest: "es la versión aceptada",
  },
  {
    name: "EIPD aceptada sin dato de correspondencia",
    versions: 1,
    decisions: { 1: [acepta(1)] },
    accepted: "La correspondencia con el material actual se comprueba al consultar la versión.",
  },
  {
    name: "el servidor falla",
    versions: 2,
    fail: true,
    accepted: "",
  },
];
for (const c of currentCases) {
  test(`Versiones registradas muestra el estado actual: ${c.name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const kind = c.kind ?? "eipd";
    const name = kind === "eipd" ? "eipd-versions" : "base-fundamento-versions";
    const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const json =
      (body: unknown, status = 200) =>
      async (route: import("@playwright/test").Route) => {
        if (route.request().method() === "OPTIONS") return route.fallback();
        return route.fulfill({
          status,
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify(body),
        });
      };
    await page.route(
      `**/${name}/v1`,
      json(
        Array.from({ length: c.versions }, (_, i) => ({
          id: id(i + 1),
          version: i + 1,
          created_at: `2026-11-0${Math.min(i + 1, 9)}T12:00:00Z`,
          reason: "P",
          bundle_hash: "a".repeat(64),
        }))
      )
    );
    await page.route(`**/${name}/v1/*/decision-state`, async (route) => {
      if (c.fail) return json({ detail: "PRUEBA falla" }, 503)(route);
      const n = Number(
        route
          .request()
          .url()
          .match(/(\d{12})\/decision-state/)?.[1]
      );
      return json({
        version_id: id(n),
        decisions: c.decisions?.[n] ?? [],
        authorities: [],
        can_decide: false,
        historical_acceptance_reason: c.reasons?.[n] ?? null,
      })(route);
    });
    await page.route(`**/${name}/v1/*/review-state`, (route) =>
      json({
        reviews: route.request().url().includes(id(c.versions)) ? (c.latestReviews ?? []) : [],
        authorities: [],
        can_review: false,
      })(route)
    );
    await legal(page);
    await section(page, "Versiones registradas");
    if (kind === "base")
      await main(page)
        .getByRole("navigation", { name: "Versiones registradas" })
        .getByRole("button", { name: "Documento Base y fundamento", exact: true })
        .click();
    const card = main(page).getByTestId("current-versions");
    if (c.fail) {
      await expect(card).toContainText("No se pudo consultar el estado actual");
      return;
    }
    await expect(card.getByTestId("current-accepted")).toContainText(c.accepted);
    if (c.latest) await expect(card.getByTestId("current-latest")).toContainText(c.latest);
    await expect(card).toContainText("Aceptar no activa la EIPD");
  });
}
test("estado actual de infancia no promete aceptación", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Versiones registradas");
  await main(page)
    .getByRole("navigation", { name: "Versiones registradas" })
    .getByRole("button", { name: "Documento Infancia y adolescencia", exact: true })
    .click();
  await expect(main(page).getByTestId("current-versions")).toContainText(
    "Todavía no hay versiones registradas"
  );
});
type DutyCase = {
  name: string;
  reviews: unknown[];
  reviewAuthorities?: unknown[];
  canReview?: boolean;
  decisionAuthorities?: unknown[];
  canDecide?: boolean;
  expected: string;
};
const grant = (subject: string, extra: object = {}) => ({
  id: "f-" + subject,
  subject_id: subject,
  action: "grant",
  sequence: 1,
  expires_at: null,
  ...extra,
});
const dutyCases: DutyCase[] = [
  {
    name: "revisión sin nadie con facultad",
    reviews: [],
    reviewAuthorities: [],
    canReview: false,
    expected: "nadie tiene la facultad de revisar",
  },
  {
    name: "revisión que puede hacer quien consulta",
    reviews: [],
    reviewAuthorities: [grant("a")],
    canReview: true,
    expected: "Tú puedes hacerla",
  },
  {
    name: "revisión de otras personas",
    reviews: [],
    reviewAuthorities: [grant("a"), grant("b"), grant("c", { action: "revoke", sequence: 2 })],
    canReview: false,
    expected: "La pueden hacer 2 personas con facultad, no tú",
  },
  {
    name: "decisión sin nadie con facultad",
    reviews: [{ outcome: "favorable" }],
    decisionAuthorities: [grant("a", { expires_at: "2020-01-01T00:00:00Z" })],
    canDecide: false,
    expected: "nadie tiene la facultad de decidir",
  },
  {
    name: "decisión que puede tomar quien consulta",
    reviews: [{ outcome: "favorable" }],
    decisionAuthorities: [grant("a")],
    canDecide: true,
    expected: "Tú puedes tomarla",
  },
];
for (const c of dutyCases) {
  test(`Resumen indica quién puede cumplir la función pendiente: ${c.name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const vid = "11111111-1111-4111-8111-111111111111";
    const json = (body: unknown) => async (route: import("@playwright/test").Route) => {
      if (route.request().method() === "OPTIONS") return route.fallback();
      return route.fulfill({
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(body),
      });
    };
    await page.route(
      "**/eipd-versions/v1",
      json([
        {
          id: vid,
          version: 2,
          created_at: "2026-11-30T12:00:00Z",
          reason: "P",
          bundle_hash: "a".repeat(64),
        },
      ])
    );
    await page.route(
      "**/eipd-versions/v1/" + vid + "/review-state",
      json({
        version_id: vid,
        reviews: c.reviews,
        authorities: c.reviewAuthorities ?? [],
        can_review: c.canReview ?? false,
      })
    );
    await page.route(
      "**/eipd-versions/v1/" + vid + "/decision-state",
      json({
        version_id: vid,
        decisions: [],
        authorities: c.decisionAuthorities ?? [],
        can_decide: c.canDecide ?? false,
      })
    );
    await legal(page);
    await section(page, "Resumen de la evaluación");
    const waiting = main(page).getByRole("region", {
      name: "Estado de los documentos registrados",
    });
    await expect(waiting.getByTestId("duty-eipd")).toContainText(c.expected);
    await expect(waiting.getByTestId("duty-base")).toHaveCount(0);
  });
}
// Las funciones se administran en Mi organización → Personas y roles: desde el Resumen del
// expediente se llega con el enlace «Administrar roles y facultades», que conserva el expediente.
async function openFunctionsAdmin(page: Page) {
  await section(page, "Resumen de la evaluación");
  await main(page).getByRole("link", { name: "Administrar roles y facultades" }).click();
  const block = main(page).getByRole("region", {
    name: "Facultades sobre los documentos",
    exact: true,
  });
  await expect(block.getByLabel("Evaluación", { exact: true })).not.toHaveValue("");
  return block.getByRole("region", { name: "Facultades de este expediente" });
}
test("Facultades de este expediente: matriz vacía y otorgamiento a EIPD y Base en una acción", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = [];
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await expect(region.getByTestId("functions-empty")).toBeVisible();
  await region.getByText("Otorgar o revocar facultades").click();
  const person = "10000000-0000-0000-0000-000000000042";
  await region.getByLabel("Elegir una persona de la organización").selectOption(person);
  await expect(region.getByLabel("Identificador de la persona destinataria")).toHaveCount(0);
  await region.getByRole("checkbox", { name: "Decisión" }).check();
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Designación de prueba");
  await region
    .getByLabel("Referencia de respaldo", { exact: true })
    .fill("[FICTICIA] Acta de prueba");
  await region
    .getByLabel(/Razón de compatibilidad/)
    .fill("[FICTICIA] Compatibilidad documentada de prueba");
  await region.getByRole("button", { name: "Registrar en los documentos" }).click();
  const outcomes = region.getByTestId("functions-outcomes");
  await expect(region.getByTestId("functions-outcomes-for")).toContainText(
    /Resultado de otorgar a .+:/
  );
  await expect(region.getByTestId("functions-outcomes-for")).not.toContainText(person);
  await expect(outcomes.getByRole("listitem")).toHaveCount(8);
  await expect(outcomes).not.toContainText("no se registró");
  await expect(outcomes).toContainText("RAT · Revisión: registrada");
  await expect(outcomes).toContainText("RAT · Decisión: registrada");
  await expect(outcomes).toContainText("Infancia y adolescencia · Revisión: registrada");
  await expect(outcomes).toContainText("Infancia y adolescencia · Decisión: registrada");
  const posts = calls.filter(
    (c) => c.method === "POST" && /-authorities$|\/authority$/.test(c.path)
  );
  // El RAT se otorga por actividad: su ruta no lleva evaluación.
  expect(
    posts
      .map((c) =>
        c.path.includes("/rat/")
          ? `rat/${c.path.split("/").at(-1)}`
          : c.path.split("/").slice(-3).join("/")
      )
      .sort()
  ).toEqual([
    "base-fundamento-versions/v1/decision-authorities",
    "base-fundamento-versions/v1/review-authorities",
    "eipd-child/v4/review-authorities",
    "eipd-versions/v1/decision-authorities",
    "eipd-versions/v1/review-authorities",
    "organization-acceptance/v1/authority",
    "rat/decision-authorities",
    "rat/review-authorities",
  ]);
  expect(
    posts
      .filter((c) => !c.path.includes("eipd-child") && !c.path.includes("organization-acceptance"))
      .every((c) => c.body.reason === "[FICTICIA] Designación de prueba")
  ).toBe(true);
  // La decisión de Infancia lleva la calidad con que se decide (Responsable por defecto).
  const acceptance = posts.filter((c) => c.path.includes("organization-acceptance"));
  expect(acceptance).toHaveLength(1);
  expect(acceptance[0].body).toMatchObject({
    data_kind: "ficticios",
    actor_id: person,
    expected_revision: 0,
    action: "otorgar",
    organization_role: "responsable",
    responsible_party_reference: null,
    faculty_reference: "[FICTICIA] Designación de prueba",
    evidence_reference: "[FICTICIA] Acta de prueba",
  });
  const matrix = region.getByTestId("functions-matrix");
  await expect(region.getByTestId("functions-legend")).toContainText(
    "«No disponible»: no se pudo consultar"
  );
  const row = matrix.getByRole("row").filter({ hasText: "revisora.prueba@example.test" });
  await expect(row.getByText("Vigente", { exact: true })).toHaveCount(8);
  const child = calls.filter(
    (c) => c.method === "POST" && /eipd-child\/v4\/review-authorities$/.test(c.path)
  );
  expect(child).toHaveLength(1);
  expect(child[0].body).toMatchObject({
    data_kind: "ficticios",
    actor_id: person,
    expected_revision: 0,
    action: "otorgar",
    faculty_reference: "[FICTICIA] Designación de prueba",
    evidence_reference: "[FICTICIA] Acta de prueba",
  });
  await capture(page, "paso3-facultades.png");
  expect(errors).toEqual([]);
});
test("Facultades de este expediente informa por documento cuando una actuación falla", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  facultyFailure = "base:review";
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await region.getByText("Otorgar o revocar facultades").click();
  const person = "10000000-0000-0000-0000-000000000042";
  await region.getByLabel("Elegir una persona de la organización").selectOption(person);
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Motivo");
  await region.getByLabel("Referencia de respaldo", { exact: true }).fill("[FICTICIA] Ref");
  await region.getByRole("button", { name: "Registrar en los documentos" }).click();
  const outcomes = region.getByTestId("functions-outcomes");
  await expect(outcomes).toContainText("Base y fundamento · Revisión: no se registró");
  await expect(outcomes).toContainText("EIPD · Revisión: registrada");
  const row = region
    .getByTestId("functions-matrix")
    .getByRole("row")
    .filter({ hasText: "revisora.prueba@example.test" });
  await expect(row.getByRole("cell", { name: "Vigente" })).toHaveCount(3);
  await expect(outcomes).toContainText("RAT · Revisión: registrada");
  expect(errors).toEqual([]);
});
const holder = "10000000-0000-0000-0000-000000000042";
const grantOf = (
  sequence: number,
  action: "grant" | "revoke",
  expires_at: string | null = null
) => ({
  id: `f-${sequence}`,
  subject_id: holder,
  action,
  sequence,
  reason: "[FICTICIA] Motivo",
  reference: "[FICTICIA] Ref",
  created_by: "10000000-0000-0000-0000-000000000099",
  created_at: "2026-12-01T12:00:00Z",
  expires_at,
});
test("Facultades de este expediente: el Encargado exige el responsable por cuya cuenta actúa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = [];
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await region.getByText("Otorgar o revocar facultades").click();
  const person = "10000000-0000-0000-0000-000000000042";
  await region.getByLabel("Elegir una persona de la organización").selectOption(person);
  // La calidad solo se pide cuando se otorga la decisión.
  await expect(region.getByLabel("Calidad con que decide")).toHaveCount(0);
  await region.getByRole("checkbox", { name: "Revisión" }).uncheck();
  await region.getByRole("checkbox", { name: "Decisión" }).check();
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Designación de prueba");
  await region
    .getByLabel("Referencia de respaldo", { exact: true })
    .fill("[FICTICIA] Acta de prueba");
  await region.getByLabel(/Razón de compatibilidad/).fill("[FICTICIA] Compatibilidad de prueba");
  await expect(region.getByText("No es el rol de acceso de la persona:")).toBeVisible();
  const send = region.getByRole("button", { name: "Registrar en los documentos" });
  await region.getByLabel("Calidad con que decide").selectOption("encargado");
  await expect(send).toBeDisabled();
  // Acción principal: con relleno propio, no un botón plano.
  await expect(send).toHaveClass(/bg-blue-700/);
  await region.getByLabel("Responsable por cuya cuenta actúa").fill("[FICTICIA] Responsable SpA");
  await expect(send).toBeEnabled();
  await send.click();
  const outcomes = region.getByTestId("functions-outcomes");
  await expect(outcomes).toContainText("Infancia y adolescencia · Decisión: registrada");
  await expect(outcomes).not.toContainText("Infancia y adolescencia · Revisión");
  const acceptance = calls.filter(
    (c) => c.method === "POST" && c.path.includes("organization-acceptance")
  );
  expect(acceptance).toHaveLength(1);
  expect(acceptance[0].body).toMatchObject({
    organization_role: "encargado",
    responsible_party_reference: "[FICTICIA] Responsable SpA",
  });
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: revocar la decisión de Infancia usa la revisión conocida", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = [
    {
      id: "30000000-0000-0000-0000-000000000001",
      actor_id: "10000000-0000-0000-0000-000000000042",
      revision: 1,
      action: "otorgar",
      created_at: "2026-12-01T12:00:00Z",
    },
  ];
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await region.getByText("Otorgar o revocar facultades").click();
  await region
    .getByLabel("Elegir una persona de la organización")
    .selectOption("10000000-0000-0000-0000-000000000042");
  await region.getByLabel("Actuación").selectOption("revoke");
  await region.getByRole("checkbox", { name: "Revisión" }).uncheck();
  await region.getByRole("checkbox", { name: "Decisión" }).check();
  await expect(region.getByText("indica la misma calidad con que se otorgó")).toBeVisible();
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Revocación de prueba");
  await region
    .getByLabel("Referencia de respaldo", { exact: true })
    .fill("[FICTICIA] Acta de revocación");
  await region.getByRole("button", { name: "Registrar en los documentos" }).click();
  await expect(region.getByTestId("functions-outcomes")).toContainText(
    "Infancia y adolescencia · Decisión: registrada"
  );
  const acceptance = calls.filter(
    (c) => c.method === "POST" && c.path.includes("organization-acceptance")
  );
  expect(acceptance[0].body).toMatchObject({ action: "revocar", expected_revision: 1 });
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: si no se puede consultar Infancia, la decisión no se inventa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await region.getByText("Otorgar o revocar facultades").click();
  await region
    .getByLabel("Elegir una persona de la organización")
    .selectOption("10000000-0000-0000-0000-000000000042");
  await region.getByRole("checkbox", { name: "Revisión" }).uncheck();
  await region.getByRole("checkbox", { name: "Decisión" }).check();
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Designación de prueba");
  await region
    .getByLabel("Referencia de respaldo", { exact: true })
    .fill("[FICTICIA] Acta de prueba");
  await region.getByLabel(/Razón de compatibilidad/).fill("[FICTICIA] Compatibilidad de prueba");
  await region.getByRole("button", { name: "Registrar en los documentos" }).click();
  await expect(region.getByTestId("functions-outcomes")).toContainText(
    "Infancia y adolescencia · Decisión: no se registró (no se pudo consultar la facultad de Infancia)"
  );
  expect(calls.some((c) => c.method === "POST" && c.path.includes("organization-acceptance"))).toBe(
    false
  );
});
test("Facultades de este expediente: la facultad de un Lector figura Inactiva y se conserva", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  faculties = {
    "eipd:review": [grantOf(1, "grant")],
    "eipd:decision": [grantOf(1, "grant"), grantOf(2, "revoke")],
    "base:review": [grantOf(1, "grant", "2099-01-01T00:00:00Z")],
  };
  members[1].role = "viewer";
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  const row = region
    .getByTestId("functions-matrix")
    .getByRole("row")
    .filter({ hasText: "revisora.prueba@example.test" });
  // Solo sustituye a «Vigente» (con o sin vencimiento); «Revocada» no cambia.
  await expect(row.getByText("Inactiva", { exact: true })).toHaveCount(2);
  await expect(row.getByText("Vigente", { exact: true })).toHaveCount(0);
  await expect(row.getByText("Revocada", { exact: true })).toHaveCount(1);
  await expect(region.getByTestId("functions-legend")).toContainText(
    "«Inactiva»: la facultad se conserva"
  );
  // No se escribe nada: la facultad se conserva sin registro nuevo.
  expect(calls.some((c) => c.method === "POST")).toBe(false);
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: cambiar un rol en Mi organización se refleja sin recargar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  faculties = {
    "eipd:review": [grantOf(1, "grant")],
    "base:review": [grantOf(1, "grant")],
  };
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const matrix = () =>
    main(page)
      .getByRole("region", { name: "Facultades de este expediente" })
      .getByTestId("functions-matrix")
      .getByRole("row")
      .filter({ hasText: "revisora.prueba@example.test" });
  await expect(matrix().getByText("Vigente", { exact: true })).toHaveCount(2);
  // Se baja a Lector en Mi organización y se vuelve a la pantalla que ya estaba abierta.
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const row = main(page)
    .getByRole("region", { name: "Personas y roles", exact: true })
    .getByTestId("members-list")
    .locator("tbody")
    .nth(1);
  await row
    .getByRole("combobox", { name: "Rol de revisora.prueba@example.test" })
    .selectOption({ label: "Lector" });
  await expect(row.getByTestId("member-ok")).toBeVisible();
  await mod(page, "Bases de licitud");
  await expect(matrix().getByText("Inactiva", { exact: true })).toHaveCount(2);
  await expect(matrix().getByText("Vigente", { exact: true })).toHaveCount(0);
  // Al devolverle el rol de Editor, vuelve a Vigente.
  await mod(page, "Mi organización");
  await row
    .getByRole("combobox", { name: "Rol de revisora.prueba@example.test" })
    .selectOption({ label: "Editor" });
  await expect(row.getByTestId("member-ok")).toContainText("ahora es Editor");
  await mod(page, "Bases de licitud");
  await expect(matrix().getByText("Vigente", { exact: true })).toHaveCount(2);
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: una persona quitada se nombra y su facultad figura Inactiva", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  faculties = { "eipd:review": [grantOf(1, "grant")] };
  memberEvents = [
    {
      id: "30000000-0000-0000-0000-000000000001",
      action: "removed",
      actor_profile_id: members[0].profile_id,
      actor_email: members[0].email,
      target_profile_id: holder,
      target_email: "revisora.prueba@example.test",
      role_before: "editor",
      role_after: null,
      created_at: "2026-01-03T11:00:00Z",
    },
  ];
  members = members.filter((m) => m.profile_id !== holder);
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  const row = region
    .getByTestId("functions-matrix")
    .getByRole("row")
    .filter({ hasText: "revisora.prueba@example.test · ya no pertenece" });
  await expect(row.getByRole("cell", { name: "Inactiva ya no pertenece" })).toHaveCount(1);
  await expect(row).not.toContainText(holder);
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: una persona quitada sin registro de la baja conserva su identificador", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  faculties = { "eipd:review": [grantOf(1, "grant")] };
  members = members.filter((m) => m.profile_id !== holder);
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const row = main(page)
    .getByRole("region", { name: "Facultades de este expediente" })
    .getByTestId("functions-matrix")
    .getByRole("row")
    .filter({ hasText: holder });
  await expect(row.getByRole("cell", { name: "Inactiva ya no pertenece" })).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: con un rol suficiente la facultad sigue Vigente", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  faculties = { "eipd:review": [grantOf(1, "grant")] };
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const row = main(page)
    .getByRole("region", { name: "Facultades de este expediente" })
    .getByTestId("functions-matrix")
    .getByRole("row")
    .filter({ hasText: "revisora.prueba@example.test" });
  await expect(row.getByText("Vigente", { exact: true })).toHaveCount(1);
  await expect(row.getByRole("cell", { name: /Inactiva/ })).toHaveCount(0);
});
test("una organización a la que ya no se pertenece ofrece ir a la propia, no reintentar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, "#/organizacion/resumen?organizationId=99999999-0000-0000-0000-000000000009");
  await expect(page.getByRole("alert")).toContainText(
    "No tienes acceso a la organización solicitada."
  );
  await expect(page.getByRole("button", { name: "Reintentar apertura", exact: true })).toHaveCount(
    0
  );
  await page.getByRole("button", { name: "Ir a mi organización", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`organizationId=${org}`));
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: el Resumen es de solo lectura y enlaza a Personas y roles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = [];
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  await expect(region.getByText("Otorgar o revocar facultades")).toHaveCount(0);
  await expect(region.getByRole("button", { name: "Registrar en los documentos" })).toHaveCount(0);
  await expect(
    region.getByRole("link", { name: "Administrar roles y facultades" })
  ).toHaveAttribute("href", /#\/organizacion\/facultades\?.*assessmentId=/);
  expect(errors).toEqual([]);
});
test("Facultades sobre los documentos: el registro muestra cada acto y la vista vuelve a la matriz", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const person = "10000000-0000-0000-0000-000000000042";
  childAuthorities = [
    {
      actor_id: person,
      action: "otorgar",
      revision: 1,
      organization_role: "responsable",
      created_at: "2026-12-18T15:30:00Z",
      faculty_reference: "[FICTICIA] Designación",
      evidence_reference: "[FICTICIA] Acta 12",
    },
  ];
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await expect(region.getByTestId("functions-matrix")).toBeVisible();
  await region.getByRole("button", { name: "Registro" }).click();
  const registry = region.getByTestId("functions-registry");
  await expect(
    registry.getByRole("row").filter({ hasText: "Infancia y adolescencia" })
  ).toContainText("Otorgada");
  await expect(registry).toContainText("[FICTICIA] Acta 12");
  await expect(region.getByTestId("functions-matrix")).toHaveCount(0);
  await region.getByRole("button", { name: "Matriz" }).click();
  await expect(region.getByTestId("functions-matrix")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Facultades sobre los documentos: se puede otorgar solo en los documentos marcados", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = [];
  await legal(page);
  const region = await openFunctionsAdmin(page);
  await region.getByText("Otorgar o revocar facultades").click();
  await region
    .getByLabel("Elegir una persona de la organización")
    .selectOption("10000000-0000-0000-0000-000000000042");
  await region.getByRole("checkbox", { name: "EIPD" }).uncheck();
  await region.getByRole("checkbox", { name: "Infancia y adolescencia" }).uncheck();
  await region.getByRole("checkbox", { name: "RAT", exact: true }).uncheck();
  await region.getByLabel("Motivo", { exact: true }).fill("[FICTICIA] Solo Base");
  await region.getByLabel("Referencia de respaldo", { exact: true }).fill("[FICTICIA] Acta");
  await region.getByRole("button", { name: "Registrar en los documentos" }).click();
  await expect(region.getByTestId("functions-outcomes").getByRole("listitem")).toHaveCount(1);
  const posts = calls.filter(
    (c) => c.method === "POST" && /-authorities$|\/authority$/.test(c.path)
  );
  expect(posts).toHaveLength(1);
  expect(posts[0].path).toContain("base-fundamento-versions");
  expect(errors).toEqual([]);
});
test("Facultades de este expediente: quien solo consulta no ve el formulario", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await visit(page, "", viewerHarness.script);
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  await expect(region).toContainText("Solo la propietaria o un administrador");
  await expect(region.getByRole("button", { name: "Registrar en los documentos" })).toHaveCount(0);
  expect(calls.some((c) => c.path === "/organizations/members")).toBe(false);
  expect(calls.some((c) => c.method === "POST")).toBe(false);
  expect(errors).toEqual([]);
});
test("Facultades de este expediente muestra la decisión de Infancia con su propio circuito", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const person = "10000000-0000-0000-0000-000000000042";
  childAuthorities = [
    { actor_id: person, action: "otorgar", revision: 1, organization_role: "responsable" },
  ];
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  const matrix = region.getByTestId("functions-matrix");
  await expect(matrix.getByRole("columnheader", { name: "Infancia y adolescencia" })).toBeVisible();
  const row = matrix.getByRole("row").filter({ hasText: "revisora.prueba@example.test" });
  await expect(row.locator('td[data-doc="infancia"]')).toContainText("Decisión: Vigente");
  await expect(region.getByTestId("functions-child-note")).toContainText("módulo de aceptación");
  expect(errors).toEqual([]);
});
test("Facultades de este expediente no inventa Infancia cuando no se puede consultar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  childAuthorities = null;
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Facultades de este expediente" });
  await expect(region.getByTestId("functions-child-note")).toBeVisible();
  await expect(region.getByTestId("functions-empty")).toBeVisible();
  await expect(region.getByTestId("functions-matrix")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("el área de trabajo no dibuja contorno de foco al cargar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await main(page).focus();
  await expect(main(page)).toBeFocused();
  await expect(main(page)).toHaveCSS("outline-style", "none");
  expect(errors).toEqual([]);
});
test("P1 Mi organización: dos pestañas y «Guardar cambios» al pie", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  const tabs = page.getByRole("navigation", { name: "Etapas del módulo" });
  await expect(tabs.getByRole("link", { name: "Datos de la organización" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(tabs.getByRole("link", { name: "Personas y roles" })).toBeVisible();
  await expect(main(page).getByTestId("members-list")).toBeHidden();
  // El botón de guardar vive en la barra del pie, no dentro del formulario.
  const bar = main(page).getByTestId("page-action-bar");
  await expect(bar.getByRole("button", { name: "Guardar cambios", exact: true })).toBeVisible();
  await expect(main(page).locator("form#organizacion-form button")).toHaveCount(0);
  // Cambiar de pestaña no descarta lo escrito.
  const name = main(page).getByLabel("Nombre de la organización", { exact: true });
  await name.fill("[FICTICIA] Organización P1");
  await tabs.getByRole("link", { name: "Personas y roles" }).click();
  await expect(name).toBeHidden();
  await expect(main(page).getByTestId("members-list")).toBeVisible();
  await expect(bar.getByRole("button", { name: "Guardar cambios", exact: true })).toBeVisible();
  await tabs.getByRole("link", { name: "Datos de la organización" }).click();
  await expect(name).toHaveValue("[FICTICIA] Organización P1");
  await expect(main(page).getByTestId("members-list")).toBeHidden();
  // La validación del formulario sigue igual: el nombre es obligatorio.
  await name.fill("");
  await bar.getByRole("button", { name: "Guardar cambios", exact: true }).click();
  await expect(main(page).getByText("El nombre de la organización es obligatorio.")).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});
test("Mi organización: un correo sin dominio completo se explica y no se envía", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  const bar = main(page).getByTestId("page-action-bar");
  const save = bar.getByRole("button", { name: "Guardar cambios", exact: true });
  // «abc@hh» pasa la validación del navegador pero el servidor lo rechaza: se avisa antes.
  await main(page).locator("#rep-email").fill("abc@hh");
  await save.click();
  await expect(
    main(page).getByText("El correo del representante legal no es válido.")
  ).toBeVisible();
  await main(page).locator("#rep-email").fill("");
  await main(page).locator("#dpo-email").fill("abc");
  await save.click();
  await expect(
    main(page).getByText("El correo del delegado de protección de datos no es válido.")
  ).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  await main(page).locator("#dpo-email").fill("delegado@empresa.cl");
  await save.click();
  await expect(main(page).getByText("no es válido")).toHaveCount(0);
  expect(calls.filter((v) => v.method === "PATCH")).toHaveLength(1);
  expect(errors).toEqual([]);
});
test("Mi organización: el enlace directo abre la pestaña Personas y roles", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#/organizacion/personas?organizationId=${org}`);
  const tabs = page.getByRole("navigation", { name: "Etapas del módulo" });
  await expect(tabs.getByRole("link", { name: "Personas y roles" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(main(page).getByTestId("members-list")).toBeVisible();
  await expect(main(page).getByLabel("Nombre de la organización", { exact: true })).toBeHidden();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Mi organización › Personas y roles"
  );
  expect(errors).toEqual([]);
});
test("Mi organización: ingresos en UF clasifican el tamaño y los datos nuevos se guardan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  const form = main(page).locator("form#organizacion-form");
  const sales = form.getByLabel(/^Ingresos anuales por ventas/);
  const size = form.locator("#organization-size");
  await sales.fill("2400");
  await expect(size).toContainText("Microempresa");
  await sales.fill("2400.5");
  await expect(size).toContainText("Pequeña empresa (PYME)");
  await sales.fill("30000");
  await expect(size).toContainText("Mediana empresa (PYME)");
  await sales.fill("100001");
  await expect(size).toContainText("Gran empresa");
  await form.getByText("Ver tabla de tamaños (Ley N.º 20.416)").click();
  await expect(form.getByRole("table")).toContainText("Más de 25.000 y hasta 100.000 UF");
  await sales.fill("30000");
  await form.getByLabel("Dirección", { exact: true }).fill("[FICTICIA] Av. Ejemplo 100");
  await form.getByLabel("Comuna", { exact: true }).fill("Providencia");
  await form.getByLabel("Región", { exact: true }).fill("Región Metropolitana");
  const rep = form.getByRole("group", { name: "Representante legal" });
  await rep.getByLabel("Nombre").fill("[FICTICIA] Ana Pérez");
  await rep.getByLabel("Correo").fill("ana@ejemplo.test");
  const dpo = form.getByRole("group", { name: "Delegado de protección de datos" });
  await dpo.getByLabel("Nombre").fill("[FICTICIA] Luis Soto");
  await dpo.getByLabel("Correo").fill("dpo@ejemplo.test");
  const bar = main(page).getByTestId("page-action-bar");
  await bar.getByRole("button", { name: "Guardar cambios", exact: true }).click();
  await expect(main(page).getByText("Datos actualizados.")).toBeVisible();
  const patch = calls.find((v) => v.method === "PATCH" && v.path === "/organizations");
  expect(patch?.body).toMatchObject({
    annual_sales_uf: "30000",
    address: "[FICTICIA] Av. Ejemplo 100",
    commune: "Providencia",
    region: "Región Metropolitana",
    legal_representative_name: "[FICTICIA] Ana Pérez",
    legal_representative_email: "ana@ejemplo.test",
    dpo_name: "[FICTICIA] Luis Soto",
    dpo_email: "dpo@ejemplo.test",
  });
  // El tamaño ya no se envía: lo calcula el servidor a partir de los ingresos.
  expect(patch?.body).not.toHaveProperty("size");
  expect(errors).toEqual([]);
});
test("Mi organización lista las personas con su rol y marca a quien consulta", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const list = people.getByTestId("members-list");
  await expect(list.locator("tbody")).toHaveCount(2);
  await expect(list.locator("tbody").first()).toContainText("Persona de prueba (tú)");
  await expect(list.locator("tbody").nth(1)).toContainText("revisora.prueba@example.test");
  await expect(list.locator("tbody").nth(1)).toContainText("Editor");
  await expect(people).toContainText("el rol por sí solo no las incluye");
  expect(calls.filter((v) => v.path === "/organizations/members")[0].org).toBeTruthy();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
});
test("Mi organización resume las facultades de cada persona y abre el expediente", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const list = people.getByTestId("members-list");
  // Quien consulta no tiene facultades: el resumen lo dice sin inventar nada.
  const own = list.locator("tbody").first().getByTestId("member-functions");
  await expect(own.locator("summary")).toHaveText("Facultades en expedientes · ninguna");
  const row = list.locator("tbody").nth(1);
  const details = row.getByTestId("member-functions");
  await expect(details.locator("summary")).toHaveText(
    "Facultades en expedientes · 4 facultades vigentes en 2 expedientes"
  );
  await details.locator("summary").click();
  await expect(details).toContainText("[FICTICIA] Actividad mixta · Evaluación n.º 1");
  await expect(details).toContainText("EIPD · Revisión: Vigente");
  await expect(details).toContainText("Base y fundamento · Decisión: Vigente");
  await expect(details).toContainText(
    "Infancia y adolescencia · Decisión: Vigente (calidad: Encargado)"
  );
  await expect(details).toContainText("[FICTICIA] Actividad mixta · Evaluación n.º 2");
  await expect(details).toContainText("EIPD · Decisión: Revocada");
  // Numerado: expedientes 1, 2… y, dentro de cada uno, sus facultades 1, 2…
  await expect(details.locator("ol").first().locator(":scope > li")).toHaveCount(2);
  await expect(details.locator("ol ol").first().locator(":scope > li")).toHaveCount(3);
  await expect(details.locator("ol ol").nth(1).locator(":scope > li")).toHaveCount(2);
  await expect(details.locator("ol").first()).toHaveCSS("list-style-type", "decimal");
  // Fecha y hora del último registro y, si lo hay, el vencimiento.
  await expect(details).toContainText(
    /EIPD · Revisión: Vigente · Registrada el \d{2}-\d{2}-\d{4} \d{2}:\d{2}/
  );
  await expect(details).toContainText(
    /Base y fundamento · Revisión: Vigente · Registrada el \d{2}-\d{2}-\d{4} \d{2}:\d{2} · vence el 31-12-2026 \d{2}:\d{2}/
  );
  await expect(details).toContainText(
    /Decisión: Vigente \(calidad: Encargado\) · Registrada el \d{2}-\d{2}-\d{4} \d{2}:\d{2}/
  );
  // Solo lectura: no se escribió nada.
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  await details
    .getByRole("link", { name: "Abrir expediente de [FICTICIA] Actividad mixta, evaluación n.º 2" })
    .click();
  await expect(page).toHaveURL(new RegExp(`#/licitud/resumen\\?.*assessmentId=${aid2}`));
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("Mi organización: un Lector ve sus facultades vigentes como Inactiva", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  members[1].role = "viewer";
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const row = main(page)
    .getByRole("region", { name: "Personas y roles", exact: true })
    .getByTestId("members-list")
    .locator("tbody")
    .nth(1);
  const details = row.getByTestId("member-functions");
  await details.locator("summary").click();
  await expect(details).toContainText("EIPD · Revisión: Inactiva");
  await expect(details).toContainText("EIPD · Decisión: Revocada");
  expect(errors).toEqual([]);
});
test("Mi organización: si no se pueden consultar las funciones no se afirma nada", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  mode = "functions-fail";
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  await expect(people.getByTestId("functions-unavailable")).toBeVisible();
  const row = people.getByTestId("members-list").locator("tbody").nth(1);
  await expect(row.getByTestId("member-functions")).toHaveCount(0);
  await row.getByRole("button", { name: "Quitar a revisora.prueba@example.test" }).click();
  await expect(row.getByTestId("remove-functions-count")).toHaveCount(0);
  await expect(row).toContainText("le retira el acceso a la organización");
});
test("Mi organización: el Propietario cambia el rol de otra persona y queda en el historial", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const list = people.getByTestId("members-list");
  // A sí mismo no se ofrece cambiar ni quitar.
  await expect(list.locator("tbody").first().getByRole("combobox")).toHaveCount(0);
  await expect(
    list
      .locator("tbody")
      .first()
      .getByRole("button", { name: /Quitar/ })
  ).toHaveCount(0);
  const row = list.locator("tbody").nth(1);
  const select = row.getByRole("combobox", { name: "Rol de revisora.prueba@example.test" });
  await expect(select.getByRole("option")).toHaveText(["Administrador", "Editor", "Lector"]);
  await select.selectOption({ label: "Lector" });
  await expect(row.getByTestId("member-ok")).toContainText(
    "revisora.prueba@example.test ahora es Lector."
  );
  await expect(row.getByTestId("member-ok")).toContainText(
    "Tenía 4 facultades vigentes en 2 expedientes; quedan inactivas mientras sea Lector."
  );
  await expect(row).toContainText("Solo consulta.");
  const patch = calls.find((c) => c.method === "PATCH");
  expect(patch?.path).toBe("/organizations/members/10000000-0000-0000-0000-000000000042");
  expect(patch?.body).toEqual({ role: "viewer" });
  const history = people.getByTestId("member-history");
  await history.locator("summary").click();
  await expect(history).toContainText(
    "Persona de prueba (persona.prueba@example.test) cambió a revisora.prueba@example.test de Editor a Lector."
  );
  expect(errors).toEqual([]);
});
test("Mi organización: quitar a una persona pide confirmación y se puede cancelar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const list = people.getByTestId("members-list");
  const row = list.locator("tbody").nth(1);
  await row.getByRole("button", { name: "Quitar a revisora.prueba@example.test" }).click();
  await expect(row).toContainText("le retira el acceso a la organización");
  await expect(row.getByTestId("remove-functions-count")).toHaveText(
    "Hoy tiene 4 facultades vigentes en 2 expedientes."
  );
  await row.getByRole("button", { name: "Cancelar" }).click();
  expect(calls.some((c) => c.method === "DELETE")).toBe(false);
  await expect(list.locator("tbody")).toHaveCount(2);
  await row.getByRole("button", { name: "Quitar a revisora.prueba@example.test" }).click();
  await row
    .getByRole("button", { name: "Confirmar: quitar a revisora.prueba@example.test" })
    .click();
  await expect(list.locator("tbody")).toHaveCount(1);
  await expect(people.getByTestId("member-ok")).toContainText(
    "revisora.prueba@example.test ya no pertenece a la organización."
  );
  expect(calls.filter((c) => c.method === "DELETE")).toHaveLength(1);
  const history = people.getByTestId("member-history");
  await history.locator("summary").click();
  await expect(history).toContainText("quitó a revisora.prueba@example.test (era Editor).");
  expect(errors).toEqual([]);
});
test("Mi organización muestra en español el motivo cuando no se permite el cambio", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  mode = "member-hierarchy";
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const list = main(page)
    .getByRole("region", { name: "Personas y roles", exact: true })
    .getByTestId("members-list");
  const row = list.locator("tbody").nth(1);
  await row
    .getByRole("combobox", { name: "Rol de revisora.prueba@example.test" })
    .selectOption({ label: "Administrador" });
  await expect(row.getByTestId("member-error")).toHaveText(
    "Un Administrador solo gestiona Editores y Lectores."
  );
  await expect(row).toContainText("Editor");
});
test("Mi organización: invitar muestra el enlace una sola vez y lo deja pendiente", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const form = people.getByRole("region", { name: "Invitar persona" });
  await expect(people).toContainText("No hay invitaciones pendientes.");
  await expect(form.getByLabel("Rol").getByRole("option")).toHaveText([
    "Administrador",
    "Editor",
    "Lector",
  ]);
  await form.getByLabel("Correo de la persona").fill("  Nueva.Persona@Example.test ");
  await form.getByLabel("Rol").selectOption({ label: "Lector" });
  await form.getByRole("button", { name: "Crear invitación" }).click();
  const created = people.getByTestId("invitation-created");
  await expect(created).toContainText("Este enlace se muestra una sola vez");
  // El aviso no termina en doble punto por la fecha («p. m.» + punto final).
  await expect(created).not.toContainText("..");
  await expect(created).toContainText("nueva.persona@example.test como Lector");
  const link =
    "http://localhost:3999/invitacion#codigo=CodigoDePrueba_abcdefghijklmnopqrstuvwxyz012345";
  await expect(people.getByTestId("invitation-link")).toHaveText(link);
  await created.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(created).toContainText("Enlace copiado.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  const post = calls.find((c) => c.method === "POST" && c.path === "/organizations/invitations");
  expect(post?.body).toEqual({
    email: "Nueva.Persona@Example.test",
    role: "viewer",
    job_title: null,
    area: null,
  });
  const pending = people.getByTestId("invitations-pending");
  await expect(pending).toContainText("nueva.persona@example.test · Lector");
  await expect(pending).toContainText("invitó persona.prueba@example.test");
  // La lista de pendientes no contiene el código: solo se ve al crear.
  await expect(pending).not.toContainText("CodigoDePrueba");
  const listCalls = calls.filter(
    (c) => c.method === "GET" && c.path === "/organizations/invitations"
  );
  expect(listCalls.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
test("Mi organización: la invitación pide Cargo y Área opcionales y los muestra pendientes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const form = people.getByRole("region", { name: "Invitar persona" });
  await form.getByLabel("Correo de la persona").fill("ana@example.test");
  await form.getByLabel("Cargo (opcional)").fill("  Jefa de TI ");
  await form.getByLabel("Área (opcional)").fill("Tecnología");
  await form.getByRole("button", { name: "Crear invitación" }).click();
  await expect(people.getByTestId("invitation-created")).toBeVisible();
  const post = calls.find((c) => c.method === "POST" && c.path === "/organizations/invitations");
  expect(post?.body).toEqual({
    email: "ana@example.test",
    role: "editor",
    job_title: "Jefa de TI",
    area: "Tecnología",
  });
  const pending = people.getByTestId("invitations-pending");
  await expect(pending).toContainText("Cargo: Jefa de TI");
  await expect(pending).toContainText("Área: Tecnología");
  // El formulario queda limpio para la siguiente invitación.
  await expect(form.getByLabel("Cargo (opcional)")).toHaveValue("");
  expect(errors).toEqual([]);
});
test("Mi organización: cancelar una invitación la pasa a anteriores", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const form = people.getByRole("region", { name: "Invitar persona" });
  await form.getByLabel("Correo de la persona").fill("otra@example.test");
  await form.getByRole("button", { name: "Crear invitación" }).click();
  await people.getByRole("button", { name: "Cancelar invitación a otra@example.test" }).click();
  await expect(people.getByTestId("invite-ok")).toHaveText(
    "Invitación a otra@example.test cancelada."
  );
  await expect(people).toContainText("No hay invitaciones pendientes.");
  await people.getByTestId("invitations-past").locator("summary").click();
  await expect(people.getByTestId("invitations-past")).toContainText(
    "otra@example.test · Editor · Cancelada"
  );
  // Cada invitación anterior indica cuándo se resolvió (o venció).
  await expect(people.getByTestId("invitations-past")).toContainText(/Cancelada · .*2026/);
  expect(calls.filter((c) => c.method === "DELETE")).toHaveLength(1);
  // El aviso de la acción anterior no se arrastra a la siguiente.
  await form.getByLabel("Correo de la persona").fill("otra2@example.test");
  await form.getByRole("button", { name: "Crear invitación" }).click();
  await expect(people.getByTestId("invitation-created")).toBeVisible();
  await expect(people.getByTestId("invite-ok")).toHaveCount(0);
});
test("Mi organización muestra en español por qué no se pudo invitar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  mode = "invite-fail";
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const form = people.getByRole("region", { name: "Invitar persona" });
  await form.getByLabel("Correo de la persona").fill("ya@example.test");
  await form.getByRole("button", { name: "Crear invitación" }).click();
  await expect(people.getByTestId("invite-error")).toHaveText("PRUEBA ya pertenece.");
  await expect(people.getByTestId("invitation-created")).toHaveCount(0);
});
test("Mi organización informa si no se puede consultar la lista de personas", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  mode = "members-fail";
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  await expect(
    main(page).getByRole("region", { name: "Personas y roles", exact: true })
  ).toContainText("No se pudo consultar la lista de personas.");
});
test("el encabezado de otros módulos no muestra finalidad", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await expect(page.getByTestId("connected-context-summary")).not.toContainText("Finalidad");
});
test("barra Anterior y Siguiente recorre las secciones y la guía explica la actual", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const bar = page.getByTestId("step-bar");
  await expect(bar.getByRole("button", { name: "Anterior", exact: true })).toBeDisabled();
  await expect(bar).toContainText("Sección 1 de");
  const guide = page.getByTestId("section-guide");
  await guide.getByText("Guía de esta sección").click();
  await expect(guide).toContainText("no acredita cumplimiento");
  // Panel de apoyo: estado de cambios, guía y espacio de Ayuda (sin contenido jurídico).
  const panel = page.getByTestId("section-side-panel");
  await expect(panel.getByTestId("section-status")).toContainText("Cambios por guardar: ninguno.");
  await expect(panel.getByTestId("section-help")).toContainText(
    "La ayuda de esta sección estará disponible próximamente."
  );
  await bar.getByRole("button", { name: /^Siguiente: / }).click();
  await expect(page.getByTestId("connected-destination")).toContainText("Alcance de la evaluación");
  await expect(bar).toContainText("Sección 2 de");
  await bar.getByRole("button", { name: /^Anterior: / }).click();
  await expect(page.getByTestId("connected-destination")).toContainText("Resumen de la evaluación");
  expect(errors).toEqual([]);
});
test("el Siguiente del Resumen no apunta a sí mismo aunque la URL arrastre un paso de otra sección", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await openSavedRoute(page, "resumen", 4);
  await expect(page).toHaveURL(/step=4/);
  const bar = page.getByTestId("step-bar");
  await expect(bar).toContainText("Sección 1 de");
  await expect(bar.getByRole("button", { name: /^Siguiente: / })).toHaveText(
    "Siguiente: Alcance de la evaluación"
  );
  expect(errors).toEqual([]);
});
test("el orden de la evaluación es alcance, determinar aplicabilidad y después Base y fundamento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Resumen de la evaluación");
  const bar = page.getByTestId("step-bar");
  const destination = page.getByTestId("connected-destination");
  for (const [next, after] of [
    ["Alcance de la evaluación", "Determinar aplicabilidad"],
    ["Determinar aplicabilidad", "Base y fundamento"],
    ["Base y fundamento", "Anexos de respaldo"],
  ]) {
    await bar.getByRole("button", { name: /^Siguiente: / }).click();
    await expect(destination).toContainText(next);
    await expect(bar.getByRole("button", { name: /^Siguiente: / })).toHaveText(
      `Siguiente: ${after}`
    );
  }
  // La primera pestaña de Preparar nombra la actividad y las evaluaciones, no solo el borrador.
  await expect(page.getByText("Evaluaciones y creación de borrador")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("2c-2b «Ver última versión registrada» abre un panel de solo lectura desde el formulario", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  const panel = main(page).getByTestId("last-version");
  await expect(panel).toHaveCSS("border-left-width", "8px");
  const open = panel.getByRole("button", { name: "Ver última versión registrada", exact: true });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(panel.getByRole("button", { name: "Abrir en Versiones registradas" })).toHaveCount(
    0
  );
  const writes = calls.filter((v) => v.method !== "GET").length;
  await open.click();
  await expect(panel).toContainText("Solo lectura");
  await expect(panel).toContainText("Base y fundamento");
  await expect(panel.getByTestId("last-version-none")).toBeVisible();
  await panel.getByRole("button", { name: "Ocultar última versión registrada" }).click();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.click();
  await panel.getByRole("button", { name: "Abrir en Versiones registradas" }).click();
  await expect(main(page).getByTestId("document-banner")).toHaveAttribute("data-document", "base");
  // Ver la última versión nunca escribe.
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});
test("2c-2c la barra Anterior · Guardar · Siguiente queda visible al pie de la ventana", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  const bar = page.getByTestId("step-bar");
  await page.evaluate(() => window.scrollTo(0, 0));
  const page_height = await page.evaluate(() => document.documentElement.scrollHeight);
  // La página es más alta que la ventana: sin sticky la barra quedaría fuera de la vista.
  expect(page_height).toBeGreaterThan(600);
  const box = await bar.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(600 + 1);
  await expect(bar.getByRole("button", { name: /^Siguiente: / })).toBeInViewport();
  expect(errors).toEqual([]);
});
test("2c-2c los pasos de la EIPD muestran una línea de estado y las versiones solo en el último", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(main(page).getByTestId("last-version")).toHaveCount(0);
  await expect(main(page).getByTestId("versions-status")).toContainText(
    "Estás editando el borrador."
  );
  await expect(
    main(page).getByRole("region", { name: "Versiones del documento EIPD", exact: true })
  ).toHaveCount(0);
  await expect(
    main(page).getByRole("region", { name: "Registrar versión EIPD", exact: true })
  ).toHaveCount(0);
  await main(page).getByRole("button", { name: "Ver versiones", exact: true }).click();
  await expect(
    main(page).getByRole("heading", { name: "Normativa y consulta a la Agencia", exact: true })
  ).toBeVisible();
  const register = main(page).getByRole("region", { name: "Registrar versión EIPD", exact: true });
  await expect(register).toBeVisible();
  const actions = main(page).getByRole("complementary", { name: /^Acciones y requisitos: / });
  await expect(actions).toBeVisible();
  expect((await register.boundingBox())!.y).toBeLessThan((await actions.boundingBox())!.y);
  expect(errors).toEqual([]);
});
test("2c-2d el resumen repetido de Base y fundamento queda plegado en el espacio conectado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  const summary = main(page).getByRole("region", {
    name: "Última base y fundamento consultados en el servidor",
    exact: true,
  });
  const details = summary.locator("details");
  await expect(details).not.toHaveAttribute("open", "");
  await expect(summary.getByText("Base de licitud propuesta guardada")).toBeHidden();
  await summary.getByText("Última base y fundamento consultados en el servidor").click();
  await expect(summary.getByText("Base de licitud propuesta guardada")).toBeVisible();
  expect(errors).toEqual([]);
});
test("2c-2b Historial y descargas repite la identidad de cada documento", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Historial y descargas");
  const list = main(page).getByTestId("historial-documents");
  for (const [key, name] of [
    ["eipd", "EIPD"],
    ["base", "Base y fundamento"],
    ["infancia", "Infancia y adolescencia"],
  ]) {
    const item = list.getByTestId(`historial-document-${key}`);
    await expect(item).toContainText(name);
    await expect(item).toContainText("Sin versiones registradas");
    await expect(item).toHaveCSS("border-left-width", "8px");
  }
  expect(errors).toEqual([]);
});
test("P4 Historial muestra la línea de tiempo, agrupada por día y con filtros", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const vid = "11111111-1111-4111-8111-111111111111";
  const json = (body: unknown) => async (route: import("@playwright/test").Route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body),
    });
  };
  await page.route(
    "**/eipd-versions/v1",
    json([
      {
        id: vid,
        version: 2,
        created_at: "2026-11-30T15:00:00Z",
        reason: "Motivo de prueba",
        bundle_hash: "a".repeat(64),
      },
    ])
  );
  await page.route(
    "**/eipd-versions/v1/" + vid + "/review-state",
    json({
      version_id: vid,
      reviews: [
        { id: "r1", sequence: 1, outcome: "favorable", created_at: "2026-12-01T15:00:00Z" },
      ],
    })
  );
  await page.route(
    "**/eipd-versions/v1/" + vid + "/decision-state",
    json({ version_id: vid, decisions: [] })
  );
  await legal(page);
  await section(page, "Historial y descargas");
  const timeline = main(page).getByTestId("history-timeline");
  await expect(timeline.getByRole("heading", { level: 4 })).toHaveCount(2);
  const events = timeline.locator("li");
  await expect(events).toHaveCount(2);
  // El más reciente va primero.
  await expect(events.nth(0)).toContainText("Revisión sobre la versión 2");
  await expect(events.nth(0)).toContainText("Favorable");
  await expect(events.nth(1)).toContainText("Versión 2 registrada");
  await expect(events.nth(1)).toContainText("Motivo de prueba");
  const filter = main(page).getByRole("radiogroup", { name: "Filtrar la línea de tiempo" });
  // R1: el filtro activo se lee (texto blanco sobre azul, no el azul oscuro de las etiquetas).
  const active = filter.getByText("Todo", { exact: true });
  await expect(active).toHaveCSS("color", "rgb(255, 255, 255)");
  await filter.getByText("Decisiones", { exact: true }).click();
  await expect(
    main(page).getByText("No hay registros para este filtro en la evaluación.")
  ).toBeVisible();
  await filter.getByText("Versiones", { exact: true }).click();
  await expect(events).toHaveCount(1);
  await expect(events.first()).toContainText("Versión 2 registrada");
  expect(errors).toEqual([]);
});
test("2c-2b los avisos de cambios pendientes identifican el documento", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  await main(page).getByRole("textbox", { name: "Fundamento", exact: true }).fill("[FICTICIA] x");
  await page.getByRole("button", { name: /^Ver pendientes/ }).click();
  const notice = page.getByTestId("pending-document");
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText("Documento: Base y fundamento");
  expect(errors).toEqual([]);
});
test("la barra guarda la base y fundamento y «Guardar y continuar» avanza solo si se guardó", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  const bar = page.getByTestId("step-bar");
  const save = bar.getByRole("button", { name: "Guardar", exact: true });
  await expect(save).toBeDisabled();
  await expect(bar.getByRole("button", { name: /^Siguiente: / })).toBeEnabled();
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Desde la barra");
  await expect(page.getByTestId("step-bar-note")).toContainText("cambios sin guardar");
  await expect(page.getByTestId("section-status")).toContainText(
    "Cambios por guardar: 1 formulario."
  );
  await expect(save).toBeEnabled();
  await expect(bar.getByRole("button", { name: /^Siguiente: / })).toHaveCount(0);
  // Un rechazo del servidor no cambia de sección ni pierde lo escrito.
  mode = "patch-fail";
  await bar.getByRole("button", { name: /^Guardar y continuar: / }).click();
  await expect(page.getByTestId("step-bar-status")).toContainText("No se guardó la base");
  await expect(page.getByTestId("step-bar-status")).toContainText("No se cambió de sección");
  await expect(page.getByTestId("connected-destination")).toContainText("Base y fundamento");
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Desde la barra"
  );
  mode = "ok";
  await bar.getByRole("button", { name: /^Guardar y continuar: / }).click();
  await expect(page.getByTestId("connected-destination")).not.toContainText("Base y fundamento");
  expect(calls.filter((v) => v.method === "PATCH" && v.body?.justification)).toHaveLength(2);
  expect(errors).toEqual([]);
});
test("la barra guarda sin avanzar y avisa por qué no puede guardar la determinación", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  const bar = page.getByTestId("step-bar");
  const save = bar.getByRole("button", { name: "Guardar", exact: true });
  await expect(save).toBeDisabled();
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Desde la barra");
  // Falta la declaración de datos ficticios: la barra explica y no guarda.
  await expect(save).toBeDisabled();
  await expect(page.getByTestId("step-bar-note")).toContainText("declaración de datos ficticios");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(
    main(page).getByText("Determinación guardada en el servidor.", { exact: true })
  ).toBeVisible();
  await expect(page.getByTestId("step-bar-status")).toContainText("Cambios guardados");
  await expect(save).toBeDisabled();
  await expect(page.getByTestId("connected-destination")).toContainText("Determinar aplicabilidad");
  expect(
    calls.filter((v) => v.path.endsWith("/applicability") && v.method === "POST")
  ).toHaveLength(1);
  expect(errors).toEqual([]);
});
test("con cambios sin guardar se puede continuar sin guardar y se conservan", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Sin guardar");
  await page.getByTestId("step-continue-unsaved").click();
  expect(calls.filter((v) => v.method === "PATCH")).toHaveLength(0);
  await section(page, "Base y fundamento");
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Sin guardar"
  );
  expect(errors).toEqual([]);
});
test("fuera de la secuencia, la barra ofrece un Siguiente con destino", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Actividad y evaluaciones");
  const bar = page.getByTestId("step-bar");
  await expect(bar.getByRole("button", { name: "Anterior", exact: true })).toBeDisabled();
  await bar.getByRole("button", { name: /^Siguiente: Resumen/ }).click();
  await expect(page.getByTestId("connected-destination")).toContainText("Resumen de la evaluación");
  expect(errors).toEqual([]);
});
test("aviso de determinación guardada tiene contraste alto a 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await legal(page);
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page).getByLabel("Fundamento sobre EIPD", { exact: true }).fill("[FICTICIA] x");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  const notice = main(page).getByText("Determinación guardada en el servidor.", { exact: true });
  await expect(notice).toBeVisible();
  const ratio = await notice.evaluate((node) => {
    const channels = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const light = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(node);
    const a = light(channels(style.color)) + 0.05;
    const b = light(channels(style.backgroundColor)) + 0.05;
    return Math.max(a, b) / Math.min(a, b);
  });
  expect(ratio).toBeGreaterThanOrEqual(7);
  expect(errors).toEqual([]);
});
test("barra de secciones a 1440px no recorta ninguna entrada", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await legal(page);
  const bar = page.locator(".connected-desktop-sections");
  const first = bar.getByRole("link", { name: "Resumen de la evaluación" });
  const last = bar.getByRole("link", { name: "Historial y descargas" });
  await expect(first).toBeVisible();
  await expect(last).toBeVisible();
  // Las tipografías cambian de un equipo a otro: la barra puede ocupar una o dos filas,
  // pero ninguna entrada puede quedar fuera de la pantalla ni oculta por desborde.
  for (const link of [first, last]) {
    const box = await link.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
  }
  const overflow = await bar.evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
test("abrir una evaluación entra en el Resumen y su siguiente paso es Determinar aplicabilidad", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Bases de licitud › Resumen de la evaluación"
  );
  await expect(
    main(page).getByRole("heading", { name: "Determinar aplicabilidad", exact: true })
  ).not.toBeVisible();
  await expect(main(page).getByTestId("summary-next")).toContainText(
    "Ir a Determinar aplicabilidad"
  );
  await main(page).getByTestId("summary-next").click();
  await expect(
    main(page).getByRole("heading", { name: "Determinar aplicabilidad", exact: true })
  ).toBeVisible();
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toBeHidden();
  expect(errors).toEqual([]);
});
function withScope(subject: object, sensitive: boolean) {
  records[aid].rat_context_snapshot = {
    ...detail,
    data_categories: [{ ...detail.data_categories[0], is_sensitive: sensitive }],
    data_subjects: [{ ...detail.data_subjects[0], ...subject }],
  };
}
const signalsNote = (page: Page) =>
  main(page).getByRole("note", { name: "Señales del alcance para infancia y adolescencia" });
test("señales de infancia: niños y niñas sugieren «Corresponde» sin decidir por la persona", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  withScope({ includes_children: true, includes_adolescents: false }, false);
  await legal(page);
  const note = signalsNote(page);
  await expect(note).toContainText("menores de 14 años");
  await expect(note).toContainText("art. 16 quáter");
  const group = main(page).getByRole("radiogroup", {
    name: "¿Corresponde documentar infancia y adolescencia?",
  });
  await expect(
    group.getByLabel(determinationText["corresponde"], { exact: true })
  ).not.toBeChecked();
  await note.getByRole("button", { name: "Usar la sugerencia: «Corresponde»" }).click();
  await expect(group.getByLabel(determinationText["corresponde"], { exact: true })).toBeChecked();
  // La sugerencia no escribe el fundamento ni guarda nada.
  await expect(main(page).getByLabel("Fundamento sobre infancia y adolescencia")).toHaveValue("");
  expect(calls.filter((c) => c.method !== "GET" && /applicab/i.test(c.path))).toEqual([]);
  expect(errors).toEqual([]);
});
test("señales de infancia: adolescentes con datos sensibles piden revisar las edades, sin sugerir", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  withScope({ includes_children: false, includes_adolescents: true }, true);
  await legal(page);
  const note = signalsNote(page);
  await expect(note).toContainText("14 y 15 años");
  await expect(note).toContainText("consentimiento de padres o representantes");
  await expect(note.getByRole("button")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("señales de infancia: adolescentes sin datos sensibles se tratan con reglas de adultos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  withScope({ includes_children: false, includes_adolescents: true }, false);
  await legal(page);
  const note = signalsNote(page);
  await expect(note).toContainText("reglas de los adultos");
  await expect(note).not.toContainText("14 y 15 años");
  await expect(note.getByRole("button")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("señales de infancia: sin menores en el alcance no hay señales", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  withScope({ includes_children: false, includes_adolescents: false }, true);
  await legal(page);
  await expect(signalsNote(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("la tarjeta activa de cada documento se lee con contraste suficiente", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Versiones registradas");
  const selector = main(page).getByRole("navigation", { name: "Versiones registradas" });
  for (const name of ["EIPD", "Base y fundamento", "Infancia y adolescencia"]) {
    const card = selector.getByRole("button", { name: `Documento ${name}`, exact: true });
    await card.click();
    await expect(card).toHaveAttribute("aria-current", "page");
    const ratio = await card.evaluate((node) => {
      const channels = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 4).map(Number);
      const light = (rgb: number[]) => {
        const [r, g, b] = rgb.slice(0, 3).map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = getComputedStyle(node);
      const back = channels(style.backgroundColor);
      // Un fondo transparente (clase de color no generada) se ve como el blanco de la página.
      const background = back.length === 4 && back[3] === 0 ? [255, 255, 255] : back;
      const a = light(channels(style.color)) + 0.05;
      const b = light(background) + 0.05;
      return Math.max(a, b) / Math.min(a, b);
    });
    expect(ratio, `contraste de la tarjeta ${name}`).toBeGreaterThanOrEqual(4.5);
  }
  expect(errors).toEqual([]);
});
test("conflicto conserva determinación pendiente y no habilita menú", async ({ page }) => {
  await legal(page);
  mode = "conflict";
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] No sobrescribir");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(formAlert(page)).toContainText("cambio concurrente");
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] No sobrescribir"
  );
  expect(Object.keys(determinations)).toHaveLength(0);
  expect(errors).toEqual([]);
});
test("móvil: foco, Escape, clic exterior y límites de pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await legal(page);
  await enable(page);
  await page.locator("header").getByRole("button", { name: "Secciones", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
  await drawer.getByRole("button").last().focus();
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
  await page.locator("header").getByRole("button", { name: "Secciones", exact: true }).click();
  await capture(page, "conectada-secciones-movil.png");
  const box = (await drawer.boundingBox())!;
  await page.mouse.click((box.width + 320) / 2, 300);
  await expect(drawer).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test("contexto rechazado no se aplica ni produce escrituras", async ({ page }) => {
  mode = "deny";
  await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
  await expect(dialog.getByRole("alert")).toContainText("sin acceso");
  await expect(
    dialog.getByRole("button", { name: "Aplicar contexto", exact: true })
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("RAT conserva campos entre secciones y nueva actividad al volver del catálogo", async ({
  page,
}) => {
  await choose(page);
  await mod(page, "Inventario de tratamientos");
  await section(page, "Información general");
  const name = main(page).getByRole("textbox", { name: "Nombre de la actividad *", exact: true });
  await name.fill("[FICTICIA] Nombre pendiente");
  await section(page, "Finalidades");
  await section(page, "Información general");
  await expect(name).toHaveValue("[FICTICIA] Nombre pendiente");
  await section(page, "Nueva actividad");
  const fresh = main(page).getByRole("textbox", { name: "Nombre de la actividad *", exact: true });
  await fresh.fill("[FICTICIA] Nueva actividad pendiente");
  await section(page, "Inventario de tratamientos");
  await section(page, "Nueva actividad");
  await expect(
    main(page).getByRole("textbox", { name: "Nombre de la actividad *", exact: true })
  ).toHaveValue("[FICTICIA] Nueva actividad pendiente");
  expect(errors).toEqual([]);
});

test("RAT: Historial de cambios muestra lo modificado, con nombres y sin escrituras", async ({
  page,
}) => {
  await choose(page);
  await mod(page, "Inventario de tratamientos");
  await section(page, "Historial de cambios");
  const history = main(page).getByRole("region", {
    name: "Historial de cambios de la actividad",
  });
  await expect(history.locator("ol > li")).toHaveCount(3);
  await expect(history.locator("ol > li").nth(0)).toContainText("Finalidades");
  await expect(history.locator("ol > li").nth(0)).toContainText(
    "Se agregó: PRUEBA finalidad nueva"
  );
  await expect(history.locator("ol > li").nth(0)).toContainText(
    "Se quitó: PRUEBA finalidad antigua"
  );
  await expect(history.locator("ol > li").nth(1)).toContainText(
    "Área: sin dato → PRUEBA Comercial"
  );
  await expect(history.locator("ol > li").nth(2)).toContainText(
    "Se creó la actividad «PRUEBA actividad»"
  );
  await expect(history).not.toContainText("a0000000");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  expect(errors).toEqual([]);
});

test("RAT: Versiones del RAT lista, abre el documento completo y registra con motivo", async ({
  page,
}) => {
  await choose(page);
  await mod(page, "Inventario de tratamientos");
  await section(page, "Versiones del RAT");
  const area = main(page).getByRole("region", { name: "Versiones registradas del RAT" });
  await area.getByRole("button", { name: /Abrir versión 1/ }).click();
  const article = area.getByRole("article", { name: "Versión 1 del RAT" });
  await expect(article).toContainText("PRUEBA primera versión");
  await expect(article).toContainText("PRUEBA finalidad registrada");
  await expect(article).not.toContainText("f0000000");
  await article.getByText("Ver documento completo de esta versión").click();
  await expect(article).toContainText("PRUEBA Proveedor");
  await area.getByRole("button", { name: "Registrar nueva versión" }).click();
  const submit = area.getByRole("button", { name: "Registrar versión", exact: true });
  await expect(submit).toBeDisabled();
  await area.getByLabel("Motivo de la versión *").fill("PRUEBA nuevo motivo");
  await submit.click();
  await expect(area.getByRole("status").filter({ hasText: "Versión 2 registrada." })).toBeVisible();
  const posts = calls.filter((v) => v.method === "POST");
  expect(posts).toHaveLength(1);
  expect(posts[0].body).toMatchObject({
    reason: "PRUEBA nuevo motivo",
    expected_latest_version: 1,
    expected_source_hash: "a".repeat(64),
  });
  expect(errors).toEqual([]);
});

test("RAT: la versión abierta ofrece Registro, Revisión y Decisión por actividad", async ({
  page,
}) => {
  await choose(page);
  await mod(page, "Inventario de tratamientos");
  await section(page, "Versiones del RAT");
  const area = main(page).getByRole("region", { name: "Versiones registradas del RAT" });
  await area.getByRole("button", { name: /Abrir versión 1/ }).click();
  const article = area.getByRole("article", { name: "Versión 1 del RAT" });
  const tabs = article.getByRole("tablist", { name: "Pasos de la versión" });
  await expect(tabs.getByRole("tab")).toHaveCount(3);
  await expect(tabs.getByRole("tab", { name: /1\. Registro/ })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await expect(article).toContainText("PRUEBA finalidad registrada");
  await tabs.getByRole("tab", { name: /2\. Revisión/ }).click();
  const review = article.getByRole("region", { name: "Revisión del RAT" });
  await expect(review).toContainText("Revisión de la versión 1");
  await expect(review).toContainText("Esta versión todavía no tiene revisiones.");
  await expect(review).toContainText("Se requiere una función de revisión vigente");
  await expect(review.getByRole("button", { name: /Registrar revisión del RAT/ })).toHaveCount(0);
  await expect(review.getByTestId("faculties-link")).toBeVisible();
  await tabs.getByRole("tab", { name: /3\. Decisión/ }).click();
  const decision = article.getByRole("region", { name: "Decisión sobre el RAT" });
  await expect(decision).toContainText("Decisión sobre la versión 1");
  await expect(decision).toContainText("Se requiere una función de decisión vigente");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  expect(calls.some((v) => v.path.includes("/assessments/") && v.path.includes("rat"))).toBe(false);
  expect(errors).toEqual([]);
});

test("cancelar validación lenta impide que una respuesta tardía cambie el contexto", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
  await dialog.getByLabel("Tratamiento del RAT", { exact: true }).selectOption(tid);
  await dialog.getByLabel("Finalidad de la evaluación", { exact: true }).selectOption(series);
  await dialog.getByLabel("Evaluación", { exact: true }).selectOption(aid);
  mode = "hold";
  await dialog.getByRole("button", { name: "Aplicar contexto", exact: true }).click();
  await expect.poll(() => !!releaseValidation).toBe(true);
  await expect(
    dialog.getByRole("button", { name: "Aplicar contexto", exact: true })
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  const response = page.waitForResponse((v) => v.url().endsWith(`/rat/treatments/${tid}`));
  releaseValidation!();
  await response;
  await expect(page.locator("header")).not.toContainText("Actividad mixta");
  await expect(
    main(page).getByRole("heading", { name: "Panel principal", exact: true })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("Atrás y Adelante restauran evaluación sin mezclar borradores", async ({ page }) => {
  await legal(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Contexto uno pendiente");
  await choose(page, aid2);
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  await page.goBack();
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Contexto uno pendiente"
  );
  await page.goForward();
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("respuesta de otra evaluación no habilita formularios ni permite guardar", async ({
  page,
}) => {
  mode = "wrong-applicability";
  await legal(page);
  await expect(formAlert(page)).toContainText("no corresponde al contexto");
  await saveUnavailable(page);
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

for (const target of ["eipd", "infancia", "preparar"]) {
  test(`enlace directo a ${target}: carga, error visible y reintento`, async ({ page }) => {
    if (target !== "eipd")
      await page.setViewportSize({ width: target === "infancia" ? 390 : 320, height: 844 });
    determinations[aid] = {
      ...applicability(aid),
      current: true,
      revision: 1,
      eipd: { state: "corresponde", reason: "[FICTICIA] EIPD" },
      infancia: { state: "corresponde", reason: "[FICTICIA] Infancia" },
    };
    mode = "app-hold-fail";
    await page.evaluate((hash) => {
      window.location.hash = hash;
    }, `#/licitud/${target}?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}`);
    await expect(formStatus(page)).toContainText("Cargando evaluación y aplicabilidad");
    await expect.poll(() => !!releaseApplicability).toBe(true);
    await capture(page, `lote1-${target}-cargando.png`);
    releaseApplicability!();
    await expect(formAlert(page)).toContainText("PRUEBA determinación no disponible");
    await expect(
      main(page).getByRole("button", { name: "Ir a Determinar aplicabilidad", exact: true })
    ).toBeVisible();
    await capture(page, `lote1-${target}-error.png`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    mode = "ok";
    await main(page).getByRole("button", { name: "Reintentar consulta", exact: true }).click();
    await expect(
      formAlert(page).filter({ hasText: "No se pudo consultar la aplicabilidad" })
    ).not.toBeVisible();
    await expect(page.locator(".prototype-demo")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/licitud/${target}\\?`));
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(errors).toEqual([]);
  });
}

test("recuperar aplicabilidad conserva borradores de determinación y base", async ({ page }) => {
  await legal(page);
  await enable(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Base pendiente conservada");
  await section(page, "Determinar aplicabilidad");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Determinación pendiente conservada");
  mode = "app-fail";
  await main(page)
    .getByRole("button", {
      name: "Consultar última determinación guardada",
      exact: true,
    })
    .click();
  await expect(formAlert(page)).toContainText("PRUEBA determinación no disponible");
  await openSavedRoute(page, "eipd");
  await expect(formAlert(page)).toContainText("PRUEBA determinación no disponible");
  await main(page)
    .getByRole("button", { name: "Ir a Determinar aplicabilidad", exact: true })
    .click();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Determinación pendiente conservada"
  );
  mode = "ok";
  await main(page)
    .getByRole("button", {
      name: "Consultar última determinación guardada",
      exact: true,
    })
    .click();
  await expect(formAlert(page)).not.toBeVisible();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Determinación pendiente conservada"
  );
  await section(page, "Base y fundamento");
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Base pendiente conservada"
  );
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("validación de enlace muestra carga fuera del diálogo y permite reintentar", async ({
  page,
}) => {
  mode = "hold";
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#/licitud/base?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}`);
  await expect(
    page.getByRole("status").filter({ hasText: "Consultando evaluación y contexto autorizado" })
  ).toBeVisible();
  await expect.poll(() => !!releaseValidation).toBe(true);
  mode = "deny";
  releaseValidation!();
  // The held treatment response is accepted; retry is exercised after a fresh denied link.
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toBeVisible();
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#/licitud/base?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid2}`);
  await expect(page.getByRole("alert")).toContainText("PRUEBA sin acceso");
  mode = "ok";
  await page.getByRole("button", { name: "Reintentar apertura", exact: true }).click();
  await expect(page.getByRole("alert")).not.toBeVisible();
  await expect(page).toHaveURL(new RegExp(`assessmentId=${aid2}`));
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("desconexión muestra ayuda en español y se recupera sin descartar el borrador", async ({
  page,
}) => {
  await legal(page);
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Texto pendiente durante desconexión");
  mode = "app-offline";
  await main(page)
    .getByRole("button", {
      name: "Consultar última determinación guardada",
      exact: true,
    })
    .click();
  await expect(formAlert(page)).toContainText(
    "No se pudo conectar con el servidor. Revisa la conexión y vuelve a intentar."
  );
  await expect(formAlert(page)).not.toContainText("Failed to fetch");
  mode = "ok";
  await main(page)
    .getByRole("button", {
      name: "Consultar última determinación guardada",
      exact: true,
    })
    .click();
  await expect(formAlert(page)).not.toBeVisible();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Texto pendiente durante desconexión"
  );
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

for (const width of [1280, 390]) {
  test(`contexto visible según módulo y retorno con borrador a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await section(page, "Base y fundamento");
    await main(page)
      .getByRole("textbox", { name: "Fundamento", exact: true })
      .fill("[FICTICIA] Lote 2 conservar");
    const context = page.getByTestId("connected-context-summary");
    await expect(context).toContainText("Organización: [FICTICIA] Organización conectada");
    await expect(context).toContainText("Tratamiento: [FICTICIA] Actividad mixta");
    await expect(context).toContainText("Evaluación n.º 1 · borrador");
    // Finalidad visible en el encabezado, sin abrir el detalle (Organización › Tratamiento › Finalidad).
    await expect(context).toContainText("Finalidad: [FICTICIA] Finalidad de prueba");
    await expect(context.getByText("[FICTICIA] Finalidad de prueba")).toHaveAttribute(
      "title",
      "[FICTICIA] Finalidad de prueba"
    );
    await page.getByRole("button", { name: "Ver contexto completo", exact: true }).click();
    const detailPanel = page.getByRole("dialog", { name: "Contexto seleccionado", exact: true });
    await expect(
      detailPanel.getByText("[FICTICIA] Finalidad de prueba", { exact: true })
    ).toBeVisible();
    await expect(
      detailPanel.getByText("Evaluación n.º 1 · borrador", { exact: true })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    for (const moduleName of ["Autoevaluación", "Mi organización", "Panel principal"]) {
      await mod(page, moduleName);
      await expect(context).toHaveText("Organización: [FICTICIA] Organización conectada");
    }
    await mod(page, "Inventario de tratamientos");
    await expect(context).toContainText("Tratamiento: [FICTICIA] Actividad mixta");
    await expect(context).not.toContainText("Finalidad");
    await expect(context).not.toContainText("versión");
    await mod(page, "Bases de licitud");
    await expect(context).toContainText("Evaluación n.º 1 · borrador");
    await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
      "[FICTICIA] Lote 2 conservar"
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await capture(page, `lote2-contexto-licitud-${width}.png`);
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(errors).toEqual([]);
  });
}

test("Continuar identifica evaluación y versión recordadas sin cambiar el destino", async ({
  page,
}) => {
  await legal(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Continuar versión uno");
  await choose(page, aid2);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Continuar versión dos");
  await mod(page, "Panel principal");
  const resume = main(page).getByRole("button", { name: /^Continuar en Base y fundamento/ });
  await expect(resume).toContainText("Organización: [FICTICIA] Organización conectada");
  await expect(resume).toContainText("Tratamiento: [FICTICIA] Actividad mixta");
  await expect(resume).toContainText(
    "Finalidad y evaluación: [FICTICIA] Finalidad de prueba · evaluación n.º 2 · borrador"
  );
  await expect(page.getByTestId("connected-context-summary")).not.toContainText("versión");
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await capture(page, "lote2-continuar-320.png");
  await resume.click();
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Continuar versión dos"
  );
  await choose(page, aid);
  await section(page, "Base y fundamento");
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Continuar versión uno"
  );
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("Guardar determinación explica requisitos faltantes y los actualiza sin escribir", async ({
  page,
}) => {
  await legal(page);
  const save = page.getByTestId("step-save");
  await expect(save).toBeDisabled();
  await expect(
    main(page).getByText(/Para guardar, completa:.*declaración de datos ficticios/)
  ).toBeVisible();
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await expect(save).toHaveAccessibleDescription(/fundamento sobre EIPD/);
  await save.scrollIntoViewIfNeeded();
  await expect(save).toHaveText("Guardar");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  await capture(page, "lote3-requisitos-faltantes.png");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Análisis de prueba");
  await expect(save).not.toHaveAccessibleDescription(/fundamento sobre EIPD/);
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await expect(save).toBeEnabled();
  await expect(main(page).getByText(/Requisitos completos/)).toBeVisible();
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar infancia y adolescencia?" })
    .getByLabel(determinationText["informacion_insuficiente"], { exact: true })
    .check();
  await expect(save).toBeDisabled();
  await expect(save).toHaveAccessibleDescription(/fundamento sobre infancia y adolescencia/);
  await main(page)
    .getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
    .fill("[FICTICIA] Información pendiente de contraste");
  await expect(save).toBeEnabled();
  await capture(page, "lote3-requisitos-completos.png");
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("3b-2: la barra común es el único guardado y la única navegación del espacio conectado", async ({
  page,
}) => {
  await legal(page);
  await expect(
    main(page).getByRole("button", { name: "Guardar determinación", exact: true })
  ).toHaveCount(0);
  await expect(page.getByTestId("step-save")).toHaveCount(1);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(
    main(page).getByRole("button", { name: "Guardar borrador EIPD", exact: true })
  ).toHaveCount(0);
  await section(page, "Valorar riesgos");
  await expect(
    main(page).getByRole("button", { name: "Guardar valoración de riesgos", exact: true })
  ).toHaveCount(0);
  await expect(main(page).getByRole("navigation", { name: "Cambiar paso EIPD" })).toHaveCount(0);
  await expect(page.getByTestId("step-bar")).toHaveCount(1);
  // Los botones de la barra tienen estilo de botón, no de texto plano.
  await expect(page.getByTestId("step-bar").getByRole("button").last()).toHaveCSS(
    "border-top-width",
    "1px"
  );
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("evaluación de solo consulta explica el bloqueo indicado por servidor", async ({ page }) => {
  mode = "app-readonly";
  await legal(page);
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toBeDisabled();
  await saveUnavailable(page);
  await expect(
    main(page).getByText(/El servidor indica que esta evaluación es de solo consulta/)
  ).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("rol de consulta ve el directorio pero no pide ni ve la lista con correos", async ({
  page,
}) => {
  await visit(page, "", viewerHarness.script);
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  await expect(people).toContainText("El correo y la administración de personas");
  await expect(people.getByTestId("members-directory")).toBeVisible();
  await expect(people.getByTestId("members-list")).toHaveCount(0);
  expect(calls.some((v) => v.path === "/organizations/members")).toBe(false);
});
test("rol de consulta ve motivos en aplicabilidad, RAT y organización sin escrituras", async ({
  page,
}) => {
  await visit(page, "", viewerHarness.script);
  await legal(page);
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toBeDisabled();
  await saveUnavailable(page);
  await expect(
    main(page)
      .getByText(/Tu rol permite solo consulta/)
      .first()
  ).toBeVisible();
  await mod(page, "Inventario de tratamientos");
  await section(page, "Información general");
  await expect(
    main(page).getByText(
      "Tu rol permite solo consulta del RAT; no puedes crear ni modificar actividades de tratamiento.",
      { exact: true }
    )
  ).toBeVisible();
  await expect(
    main(page).getByRole("textbox", { name: "Nombre de la actividad *", exact: true })
  ).toBeDisabled();
  await mod(page, "Mi organización");
  await expect(
    main(page).getByText(
      "Tu rol permite consultar los datos de la organización, pero no modificarlos.",
      { exact: true }
    )
  ).toBeVisible();
  await expect(main(page).getByLabel("Nombre de la organización", { exact: true })).toBeDisabled();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await capture(page, "lote3-organizacion-consulta-320.png");
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("editor puede editar RAT pero recibe explicación de solo consulta en organización", async ({
  page,
}) => {
  await visit(page, "", editorHarness.script);
  await choose(page);
  await mod(page, "Inventario de tratamientos");
  await section(page, "Información general");
  await expect(
    main(page).getByRole("textbox", { name: "Nombre de la actividad *", exact: true })
  ).toBeEnabled();
  await mod(page, "Mi organización");
  await expect(main(page).getByLabel("Nombre de la organización", { exact: true })).toBeDisabled();
  await expect(
    main(page).getByText(
      "Tu rol permite consultar los datos de la organización, pero no modificarlos.",
      { exact: true }
    )
  ).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("contexto explica dependencia y evaluación faltante conservando selección opcional", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
  await expect(
    dialog.getByLabel("Finalidad de la evaluación", { exact: true })
  ).toHaveAccessibleDescription(/Selecciona primero un tratamiento/);
  await expect(dialog.getByLabel("Evaluación", { exact: true })).toHaveAccessibleDescription(
    /después una finalidad/
  );
  const apply = dialog.getByRole("button", { name: "Aplicar contexto", exact: true });
  await expect(apply).toBeEnabled();
  await expect(apply).toHaveAccessibleDescription(/Puedes aplicar solo la organización/);
  await dialog.getByLabel("Tratamiento del RAT", { exact: true }).selectOption(tid);
  await expect(dialog.getByLabel("Finalidad de la evaluación", { exact: true })).toBeEnabled();
  await expect(apply).toHaveAccessibleDescription(/Puedes aplicar organización y tratamiento/);
  await dialog.getByLabel("Finalidad de la evaluación", { exact: true }).selectOption(series);
  await expect(apply).toBeDisabled();
  await expect(apply).toHaveAccessibleDescription(
    /Selecciona una evaluación para la finalidad elegida/
  );
  await capture(page, "lote3-evaluacion-faltante.png");
  await dialog.getByLabel("Evaluación", { exact: true }).selectOption(aid);
  await expect(apply).toBeEnabled();
  await expect(apply).toHaveAccessibleDescription(/El contexto está listo/);
  await capture(page, "lote3-contexto-requisitos.png");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

const availability = (page: Page) =>
  main(page).getByRole("region", { name: "Disponibilidad de formularios", exact: true });
const relocation = (page: Page) =>
  main(page).getByRole("region", { name: "Cambio de sección", exact: true });
for (const state of ["pendiente", "corresponde", "no_corresponde", "informacion_insuficiente"]) {
  test(`resultado guardado explica accesos para ambos temas: ${state}`, async ({ page }) => {
    await legal(page);
    await expect(availability(page)).toContainText("Sin determinación guardada");
    for (const topic of ["EIPD", "infancia y adolescencia"]) {
      await main(page)
        .getByRole("radiogroup", { name: `¿Corresponde documentar ${topic}?` })
        .getByLabel(determinationText[state], { exact: true })
        .check();
      if (state !== "pendiente")
        await main(page)
          .getByLabel(`Fundamento sobre ${topic}`, { exact: true })
          .fill(`[FICTICIA] Análisis ${topic}`);
    }
    await expect(
      availability(page).getByRole("button", { name: "Completar EIPD", exact: true })
    ).not.toBeVisible();
    await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
    await page.getByTestId("step-save").click();
    await expect(
      main(page).getByText("Determinación guardada en el servidor.", { exact: true })
    ).toBeVisible();
    await expect(availability(page)).toContainText("Accesos según la determinación guardada");
    for (const topic of ["EIPD", "infancia y adolescencia"]) {
      const button = availability(page).getByRole("button", {
        name: `Completar ${topic}`,
        exact: true,
      });
      if (state === "corresponde") await expect(button).toBeVisible();
      else await expect(button).not.toBeVisible();
    }
    if (state === "corresponde") {
      await main(page)
        .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
        .getByLabel(determinationText["no_corresponde"], { exact: true })
        .check();
      await availability(page).getByRole("button", { name: "Completar EIPD", exact: true }).click();
      await expect(page).toHaveURL(/\/licitud\/eipd\?/);
    } else {
      await expect(availability(page)).toContainText("El formulario no está habilitado");
      await availability(page)
        .getByRole("button", { name: "Ir a Versiones registradas", exact: true })
        .click();
      await expect(page).toHaveURL(/\/licitud\/revisar\?/);
    }
    expect(calls.filter((v) => v.method === "POST")).toHaveLength(1);
    expect(errors).toEqual([]);
  });
}

test("resultado positivo de EIPD no habilita infancia y ofrece acceso directo", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await expect(
    availability(page).getByRole("button", { name: "Completar EIPD", exact: true })
  ).toBeVisible();
  await expect(
    availability(page).getByRole("button", {
      name: "Completar infancia y adolescencia",
      exact: true,
    })
  ).not.toBeVisible();
  await availability(page).scrollIntoViewIfNeeded();
  await capture(page, "lote4-resultado-eipd.png");
  await availability(page).getByRole("button", { name: "Completar EIPD", exact: true }).click();
  await expect(page).toHaveURL(/\/licitud\/eipd\?/);
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(1);
  expect(errors).toEqual([]);
});
for (const target of ["eipd", "infancia", "preparar"]) {
  test(`reubicación desde ${target} explica causa y conserva borradores`, async ({ page }) => {
    if (target !== "eipd")
      await page.setViewportSize({ width: target === "infancia" ? 390 : 320, height: 844 });
    determinations[aid] = {
      ...applicability(aid),
      current: true,
      revision: 1,
      eipd: { state: "corresponde", reason: "[FICTICIA] EIPD guardada" },
      infancia: { state: "corresponde", reason: "[FICTICIA] Infancia guardada" },
    };
    await legal(page);
    if (target === "eipd") {
      await section(page, "Tratamiento y alcance de la EIPD");
      await main(page)
        .getByRole("textbox", { name: "Notas del borrador EIPD (opcional)", exact: true })
        .fill("[FICTICIA] Conservar al reubicar");
      await section(page, "Determinar aplicabilidad");
    }
    mode = "app-hold";
    await main(page)
      .getByRole("button", {
        name: "Consultar última determinación guardada",
        exact: true,
      })
      .click();
    await expect.poll(() => !!releaseApplicability).toBe(true);
    await openSavedRoute(page, target);
    const topic = target === "eipd" ? "eipd" : "infancia";
    determinations[aid] = {
      ...determinations[aid],
      revision: 2,
      [topic]: { state: "no_corresponde", reason: "[FICTICIA] Cambio guardado" },
    };
    mode = "ok";
    releaseApplicability!();
    await expect(relocation(page)).toContainText("No corresponde");
    await expect(relocation(page)).toContainText("se conservan durante esta visita");
    await expect(
      relocation(page).getByRole("button", { name: "Ir a Versiones registradas", exact: true })
    ).toBeVisible();
    await expect(page).toHaveURL(/\/licitud\/aplicabilidad\?/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await capture(page, `lote4-reubicacion-${target}.png`);
    if (target === "eipd") {
      await expect(relocation(page)).toContainText("Hay cambios sin guardar en esta evaluación");
      determinations[aid] = {
        ...determinations[aid],
        revision: 3,
        eipd: { state: "corresponde", reason: "[FICTICIA] Aplicabilidad restaurada" },
      };
      await main(page)
        .getByRole("button", {
          name: "Consultar última determinación guardada",
          exact: true,
        })
        .click();
      await expect(relocation(page)).not.toBeVisible();
      await availability(page).getByRole("button", { name: "Completar EIPD", exact: true }).click();
      await expect(
        main(page).getByRole("textbox", { name: "Notas del borrador EIPD (opcional)", exact: true })
      ).toHaveValue("[FICTICIA] Conservar al reubicar");
    }
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(errors).toEqual([]);
  });
}

test("determinación desasociada explica revisión y conserva acceso a consulta", async ({
  page,
}) => {
  determinations[aid] = {
    ...applicability(aid),
    revision: 1,
    current: false,
    eipd: { state: "corresponde", reason: "[FICTICIA] Alcance anterior" },
  };
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#/licitud/eipd?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}`);
  await expect(relocation(page)).toContainText("requiere revisión");
  await expect(availability(page)).toContainText("requiere revisión");
  await expect(
    availability(page).getByRole("button", { name: "Completar EIPD", exact: true })
  ).not.toBeVisible();
  await expect(
    availability(page).getByRole("button", { name: "Ir a Versiones registradas", exact: true })
  ).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("enlace sin determinación explica ausencia de guardado y permite cerrar el aviso", async ({
  page,
}) => {
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#/licitud/eipd?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}`);
  await expect(relocation(page)).toContainText("todavía no hay una determinación guardada");
  await expect(relocation(page)).not.toContainText("requiere revisión");
  await expect(availability(page)).toContainText("Sin determinación guardada");
  await relocation(page).getByRole("button", { name: "Cerrar aviso", exact: true }).click();
  await expect(relocation(page)).not.toBeVisible();
  await expect(availability(page)).toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

const storedDraft = (page: Page) =>
  main(page).getByRole("region", {
    name: "Estado guardado y borrador de aplicabilidad",
    exact: true,
  });
const querySaved = (page: Page) =>
  main(page).getByRole("button", { name: "Consultar última determinación guardada", exact: true });
function serverDetermination(revision: number, reason = "[FICTICIA] Fundamento del servidor") {
  const value = {
    ...applicability(aid),
    current: true,
    revision,
    eipd: { state: "corresponde", reason },
    infancia: { state: "pendiente", reason: "" },
  };
  return {
    ...value,
    history: [
      ...value.history.filter((v: any) => v.revision !== revision),
      {
        revision,
        created_at: "2026-10-25T19:45:00+00:00",
        created_by: "a0000000-0000-0000-0000-000000000099",
        eipd: value.eipd,
        infancia: value.infancia,
      },
    ],
  };
}
test("lote 5: distingue ausencia de registro y consulta sin escrituras", async ({ page }) => {
  await legal(page);
  await expect(storedDraft(page)).toContainText("Todavía no hay una determinación guardada");
  await expect(storedDraft(page)).not.toContainText("Registrada por");
  await expect(querySaved(page)).toHaveAccessibleDescription(
    /Conserva tus cambios pendientes y no guarda el formulario/
  );
  await querySaved(page).focus();
  await page.keyboard.press("Enter");
  await expect(formStatus(page)).toContainText("Consulta completada");
  await expect(
    main(page).getByText("Determinación guardada en el servidor.", { exact: true })
  ).not.toBeVisible();
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});
test("lote 5: presenta revisión fecha y autor real disponible sin inventar nombre", async ({
  page,
}) => {
  determinations[aid] = serverDetermination(1);
  await legal(page);
  await expect(storedDraft(page)).toContainText("Revisión de aplicabilidad 1");
  // Una persona que no figura en el directorio no se muestra por su identificador.
  await expect(storedDraft(page)).toContainText(
    "Registrada por: Persona que ya no pertenece a la organización"
  );
  await expect(storedDraft(page)).not.toContainText("a0000000-0000-0000-0000-000000000099");
  await expect(storedDraft(page)).toContainText(/25.*oct.*2026/);
  await expect(storedDraft(page)).toContainText("16:45");
  // No se inventa un nombre.
  await expect(storedDraft(page)).not.toContainText("no entrega su nombre");
  await expect(storedDraft(page)).toContainText("El formulario coincide");
  await main(page).getByText("Historial de determinaciones (1)", { exact: true }).click();
  const history = main(page)
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "Historial de determinaciones" }) });
  await expect(history).toContainText("Revisión de aplicabilidad 1");
  await expect(history).toContainText("Registrada por");
  await expect(history).not.toContainText("Versión 1");
  expect(errors).toEqual([]);
});
test("2c-2e «Registrada por» muestra el nombre de la persona y oculta su identificador", async ({
  page,
}) => {
  const known = "10000000-0000-0000-0000-000000000099";
  const value: any = serverDetermination(1);
  value.history = value.history.map((v: any) => ({ ...v, created_by: known }));
  determinations[aid] = value;
  await legal(page);
  await expect(storedDraft(page)).toContainText("Registrada por: Persona de prueba");
  await expect(storedDraft(page)).not.toContainText(known);
  // Los nombres salen del directorio, que ven todos los roles.
  expect(calls.some((c) => c.path === "/organizations/members/directory")).toBe(true);
  expect(errors).toEqual([]);
});
test("2c-2e las fechas de «Estado actual» van en dd-mm-aaaa", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await expect(page.locator("body")).not.toContainText(/aceptada el \d{4}-\d{2}-\d{2}/);
  expect(errors).toEqual([]);
});
test("lote 5: consulta limpia carga lo guardado y retira éxito de escritura anterior", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  determinations[aid] = serverDetermination(2, "[FICTICIA] Nueva determinación externa");
  const posts = calls.filter((v) => v.method === "POST").length;
  await querySaved(page).click();
  await expect(storedDraft(page)).toContainText("Revisión de aplicabilidad 2");
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Nueva determinación externa"
  );
  await expect(
    main(page).getByText("Determinación guardada en el servidor.", { exact: true })
  ).not.toBeVisible();
  await expect(formStatus(page)).toContainText("El formulario muestra la determinación consultada");
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(posts);
  expect(errors).toEqual([]);
});
test("lote 5: conflicto abre historial y consulta compara sin reemplazar borrador", async ({
  page,
}) => {
  determinations[aid] = serverDetermination(1);
  await legal(page);
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Mi borrador local");
  determinations[aid] = serverDetermination(2, "[FICTICIA] Guardado por otra ventana");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(formAlert(page)).toContainText("cambio concurrente");
  const history = main(page)
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "Historial de determinaciones" }) });
  await expect(history).toHaveAttribute("open", "");
  await expect(storedDraft(page)).toContainText("Revisión de aplicabilidad 1");
  await querySaved(page).click();
  await expect(storedDraft(page)).toContainText("Revisión de aplicabilidad 2");
  await expect(storedDraft(page)).toContainText("[FICTICIA] Guardado por otra ventana");
  await expect(storedDraft(page)).toContainText("[FICTICIA] Mi borrador local");
  await expect(storedDraft(page)).toContainText("Cambió el fundamento.");
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Mi borrador local"
  );
  await expect(formAlert(page)).not.toBeVisible();
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(1);
  expect(determinations[aid].eipd.reason).toBe("[FICTICIA] Guardado por otra ventana");
  await page.getByTestId("step-save").click();
  await expect(storedDraft(page)).toContainText("Revisión de aplicabilidad 3");
  const writes = calls.filter((v) => v.method === "POST");
  expect(writes[1].body.expected_revision).toBe(2);
  expect(writes[1].body.eipd.reason).toBe("[FICTICIA] Mi borrador local");
  expect(errors).toEqual([]);
});
test("lote 5: confirmación adyacente a Guardar se retira al editar y ante error de consulta", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  const savedNotice = main(page).getByText("Determinación guardada en el servidor.", {
    exact: true,
  });
  await expect(savedNotice).toBeVisible();
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Edición posterior");
  await expect(savedNotice).not.toBeVisible();
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(savedNotice).toBeVisible();
  mode = "app-fail";
  await querySaved(page).click();
  await expect(formAlert(page)).toContainText("determinación no disponible");
  await expect(savedNotice).not.toBeVisible();
  mode = "ok";
  await querySaved(page).click();
  await expect(formAlert(page)).not.toBeVisible();
  await expect(savedNotice).not.toBeVisible();
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(2);
  expect(errors).toEqual([]);
});
test("lote 5: fallo de guardado conserva ambos temas sin confirmación falsa", async ({ page }) => {
  await legal(page);
  await enable(page);
  for (const topic of ["EIPD", "infancia y adolescencia"]) {
    await main(page)
      .getByRole("radiogroup", { name: `¿Corresponde documentar ${topic}?` })
      .getByLabel(determinationText["informacion_insuficiente"], { exact: true })
      .check();
    await main(page)
      .getByLabel(`Fundamento sobre ${topic}`, { exact: true })
      .fill(`[FICTICIA] Pendiente ${topic}`);
  }
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  mode = "conflict";
  await page.getByTestId("step-save").click();
  await expect(formAlert(page)).toBeVisible();
  await expect(
    main(page).getByText("Determinación guardada en el servidor.", { exact: true })
  ).not.toBeVisible();
  for (const topic of ["EIPD", "infancia y adolescencia"]) {
    await expect(main(page).getByLabel(`Fundamento sobre ${topic}`, { exact: true })).toHaveValue(
      `[FICTICIA] Pendiente ${topic}`
    );
  }
  await expect(availability(page)).toContainText("EIPD: Corresponde");
  expect(determinations[aid].revision).toBe(1);
  expect(errors).toEqual([]);
});
test("lote 5: metadatos ausentes o fecha inválida no inventan fecha ni autor", async ({ page }) => {
  determinations[aid] = { ...serverDetermination(1), history: [] };
  await legal(page);
  await expect(storedDraft(page)).toContainText("Fecha no disponible");
  await expect(storedDraft(page)).toContainText("Registrada por: No disponible");
  determinations[aid] = serverDetermination(2);
  determinations[aid].history[0].created_at = "fecha inválida";
  await querySaved(page).click();
  await expect(storedDraft(page)).toContainText("Fecha no disponible");
  await expect(storedDraft(page)).not.toContainText("Invalid Date");
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});
for (const width of [1280, 390, 320]) {
  test(`lote 5: comparación consulta y guardado legibles a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    determinations[aid] = serverDetermination(1);
    await legal(page);
    await main(page)
      .getByLabel("Fundamento sobre EIPD", { exact: true })
      .fill("[FICTICIA] Conservar mi análisis antes de guardar");
    await querySaved(page).focus();
    await expect(querySaved(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(storedDraft(page)).toContainText("Tu borrador tiene cambios sin guardar");
    for (const topic of ["EIPD", "infancia y adolescencia"]) {
      await expect(
        storedDraft(page).getByText(`¿Corresponde documentar ${topic}?:`, { exact: true })
      ).toHaveCount(2);
      await expect(
        storedDraft(page).getByText(`Fundamento sobre ${topic}:`, { exact: true })
      ).toHaveCount(2);
    }
    await storedDraft(page).scrollIntoViewIfNeeded();
    await capture(page, `lote5-comparacion-${width}.png`);
    await querySaved(page).scrollIntoViewIfNeeded();
    await capture(page, `lote5-consulta-${width}.png`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
    await page.getByTestId("step-save").click();
    const notice = main(page).getByText("Determinación guardada en el servidor.", { exact: true });
    await expect(notice).toBeVisible();
    await capture(page, `lote5-guardado-${width}.png`);
    expect(errors).toEqual([]);
  });
}

test("lote 5: consulta lenta bloquea duplicados y conserva el borrador tras terminar", async ({
  page,
}) => {
  determinations[aid] = serverDetermination(1);
  await legal(page);
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Análisis durante consulta");
  const before = calls.filter(
    (v) => v.path.endsWith("/applicability") && v.method === "GET"
  ).length;
  mode = "app-hold";
  await querySaved(page).click();
  await expect.poll(() => !!releaseApplicability).toBe(true);
  await expect(
    main(page).getByRole("button", { name: "Consultando determinación…", exact: true })
  ).toBeDisabled();
  await expect(page.getByTestId("step-save")).toBeDisabled();
  mode = "ok";
  releaseApplicability!();
  await expect(querySaved(page)).toBeEnabled();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Análisis durante consulta"
  );
  await expect(formStatus(page)).toContainText("Tus cambios pendientes se conservaron");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Nuevo cambio después de consultar");
  await expect(main(page).getByText(/Consulta completada/)).not.toBeVisible();
  expect(calls.filter((v) => v.path.endsWith("/applicability") && v.method === "GET")).toHaveLength(
    before + 1
  );
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});

test("6A destinos únicos directos con nombre común y sin escrituras", async ({ page }) => {
  await legal(page);
  const header = page.locator("header");
  const documents = header.getByRole("link", { name: "Versiones registradas", exact: true });
  await expect(documents).toHaveAttribute("href", new RegExp(`assessmentId=${aid}`));
  await expect(header.getByText("Revisar y decidir", { exact: true })).toHaveCount(0);
  await documents.focus();
  await documents.press("Enter");
  await expect(page).toHaveURL(/#\/licitud\/revisar\?/);
  await expect(
    main(page).getByRole("heading", { name: "Versiones registradas", exact: true })
  ).toBeVisible();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Bases de licitud › Versiones registradas"
  );
  await expect(documents).toHaveAttribute("aria-current", "page");
  const menu = header.locator(".connected-section-tabs");
  await expect(menu.getByRole("link")).toHaveText([
    "Alcance guardado de la evaluación",
    "Versiones de Base y fundamento",
    "Versiones EIPD",
    "Versiones de infancia y adolescencia",
  ]);
  await menu.getByRole("link", { name: "Alcance guardado de la evaluación", exact: true }).click();
  await expect(
    main(page).getByRole("heading", { name: "Alcance guardado de la evaluación", exact: true })
  ).toBeVisible();
  await expect(
    main(page).getByText("Versiones del documento EIPD guardadas", { exact: true })
  ).not.toBeVisible();
  await documents.click();
  await expect(
    main(page).getByText("Versiones del documento EIPD guardadas", { exact: true })
  ).toBeVisible();
  await capture(page, "6a-documentos-escritorio.png");
  const history = header.getByRole("link", { name: "Historial y descargas", exact: true });
  await history.click();
  await expect(
    main(page).getByRole("heading", { name: "Historial y descargas", exact: true })
  ).toBeVisible();
  await expect(history).toHaveAttribute("aria-current", "page");
  await expect(documents).not.toHaveAttribute("aria-current");
  await page.goBack();
  await expect(documents).toHaveAttribute("aria-current", "page");
  await page.goForward();
  await expect(history).toHaveAttribute("aria-current", "page");
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

test("Versiones registradas: cuatro cajas en el orden del recorrido y RAT usado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const picker = main(page).getByRole("navigation", { name: "Versiones registradas", exact: true });
  await expect(picker.getByRole("button")).toHaveText([
    /^Alcance de la evaluación/,
    /^Base y fundamento/,
    /^EIPD/,
    /^Infancia y adolescencia/,
  ]);
  // Se abre en EIPD, como antes; el RAT usado se ve en todas las cajas.
  await expect(picker.getByRole("button", { name: "Documento EIPD" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  const rat = main(page).getByTestId("rat-used-reference");
  await expect(rat).toContainText("RAT usado · evaluación n.º 1 · al 18-12-2026");
  await expect(rat).toContainText("Finalidad: [FICTICIA] Finalidad de prueba");
  await expect(rat).toContainText("Categorías de datos:");
  await expect(rat).toContainText("Titulares:");
  await expect(rat).toContainText("El RAT actual coincide con este.");
  await expect(rat).not.toContainText("El RAT cambió después");
  await expect(rat.getByTestId("rat-link-version")).toHaveText(
    "Esta evaluación se basa en RAT versión 1."
  );
  await expect(rat).not.toContainText("Hay una versión más reciente del RAT");
  // La caja de alcance abre el alcance guardado.
  await picker.getByRole("button", { name: "Alcance de la evaluación", exact: true }).click();
  await expect(page).toHaveURL(/step=3/);
  await expect(picker.getByRole("button", { name: "Alcance de la evaluación" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(
    main(page).getByRole("heading", { name: "Alcance guardado de la evaluación", exact: true })
  ).toBeVisible();
  await expect(rat).toBeVisible();
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});
test("Versiones registradas: avisa cuando el RAT cambió después de la evaluación", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  ratCurrent = false;
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const rat = main(page).getByTestId("rat-used-reference");
  await expect(rat).toContainText("El RAT cambió después de esta evaluación.");
  await expect(rat).not.toContainText("El RAT actual coincide con este.");
  expect(errors).toEqual([]);
});
test("Versiones registradas: avisa si hay una versión más reciente del RAT o cambios sin registrar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  ratLink = { ...ratLink, latest_version: 2, has_newer_version: true };
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const rat = main(page).getByTestId("rat-used-reference");
  await expect(rat).toContainText("Esta evaluación se basa en RAT versión 1.");
  await expect(rat).toContainText("Hay una versión más reciente del RAT (versión 2).");
  expect(errors).toEqual([]);
});
test("Versiones registradas: muestra si la versión del RAT en que se basa fue aceptada", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  ratReviews = [{ outcome: "favorable" }];
  ratDecisions = [{ outcome: "acepta" }];
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const rat = main(page).getByTestId("rat-used-reference");
  await expect(rat.getByTestId("rat-link-version")).toHaveText(
    "Esta evaluación se basa en RAT versión 1."
  );
  await expect(rat.getByTestId("rat-link-decision")).toHaveText(
    "Esa versión del RAT está aceptada por la organización. Revisión: Favorable. Es solo un aviso: no certifica cumplimiento legal."
  );
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});
test("Versiones registradas: la versión del RAT sin decisión no se presenta como aceptada", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const decision = main(page).getByTestId("rat-link-decision");
  await expect(decision).toContainText("aún no tiene decisión de la organización");
  await expect(decision).toContainText("Sin revisión registrada.");
  await expect(decision).not.toContainText("aceptada");
  expect(errors).toEqual([]);
});
test("Versiones registradas: la versión del RAT rechazada se dice tal cual", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  ratReviews = [{ outcome: "desfavorable" }];
  ratDecisions = [{ outcome: "rechaza" }];
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  await expect(main(page).getByTestId("rat-link-decision")).toContainText(
    "Esa versión del RAT está rechazada por la organización. Revisión: Desfavorable."
  );
  expect(errors).toEqual([]);
});
test("Versiones registradas: informa si la evaluación se tomó con un RAT sin registrar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  ratLink = {
    linked: true,
    linked_version: null,
    linked_at: "2026-12-18T12:00:00Z",
    latest_version: null,
    has_newer_version: false,
    rat_has_unregistered_changes: true,
  };
  await legal(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Versiones registradas", exact: true })
    .click();
  const rat = main(page).getByTestId("rat-used-reference");
  await expect(rat.getByTestId("rat-link-unregistered")).toContainText("cambios sin registrar");
  await expect(rat).not.toContainText("Esta evaluación se basa en RAT versión");
  expect(errors).toEqual([]);
});
test("6A grupos múltiples y nota EIPD conservada al consultar y continuar", async ({ page }) => {
  await legal(page);
  await enable(page);
  const writes = calls.filter((call) => call.method !== "GET").length;
  const header = page.locator("header");
  const stages = header.getByRole("navigation", { name: "Etapas del módulo" });
  const group = header.locator(".connected-section-tabs");
  await stages.getByRole("link", { name: "EIPD", exact: true }).click();
  await expect(group.getByRole("link")).toHaveCount(7);
  await group.getByRole("link", { name: "Tratamiento y alcance de la EIPD", exact: true }).click();
  const note = main(page).getByRole("textbox", {
    name: "Notas del borrador EIPD (opcional)",
    exact: true,
  });
  await note.fill("[FICTICIA] Nota del bloque 6A sin guardar");
  await expect(stages.getByRole("link", { name: "EIPD", exact: true })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await expect(
    group.getByRole("link", { name: "Tratamiento y alcance de la EIPD", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await group.getByRole("link", { name: "Describir riesgos", exact: true }).click();
  await expect(page).toHaveURL(/step=2/);
  await expect(group.getByRole("link", { name: "Describir riesgos", exact: true })).toHaveAttribute(
    "aria-current",
    "page"
  );
  await group.getByRole("link", { name: "Tratamiento y alcance de la EIPD", exact: true }).click();
  await header.getByRole("link", { name: "Versiones registradas", exact: true }).click();
  await mod(page, "Panel principal");
  await main(page)
    .getByRole("button", { name: /^Continuar en Versiones registradas/ })
    .click();
  await expect(
    main(page).getByRole("heading", { name: "Versiones registradas", exact: true })
  ).toBeVisible();
  await page.goBack();
  await expect(
    main(page).getByRole("heading", { name: "Panel principal", exact: true })
  ).toBeVisible();
  await page.goBack();
  await expect(
    main(page).getByRole("heading", { name: "Versiones registradas", exact: true })
  ).toBeVisible();
  await page.goBack();
  await expect(note).toHaveValue("[FICTICIA] Nota del bloque 6A sin guardar");
  await expect(page).toHaveURL(new RegExp(`assessmentId=${aid}`));
  expect(calls.filter((call) => call.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});

for (const width of [390, 320]) {
  test(`6A Secciones conserva destino activo y nombre en ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await section(page, "Versiones registradas");
    await expect(
      main(page).getByRole("heading", { name: "Versiones registradas", exact: true })
    ).toBeVisible();
    await expect(page.getByTestId("connected-destination")).toContainText("Versiones registradas");
    await page.getByRole("button", { name: "Secciones", exact: true }).click();
    const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
    await expect(
      drawer.getByRole("button", { name: "Versiones EIPD", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await capture(page, `6a-secciones-${width}.png`);
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("6A el borrador EIPD no aparece en Versiones registradas y un enlace antiguo abre la primera", async ({
  page,
}) => {
  await legal(page);
  const header = page.locator("header");
  await header.getByRole("link", { name: "Versiones registradas", exact: true }).click();
  await expect(
    header
      .locator(".connected-section-tabs")
      .getByRole("link", { name: "Borrador EIPD guardado", exact: true })
  ).toHaveCount(0);
  await expect(
    main(page).getByRole("region", { name: "Borrador EIPD guardado para consulta", exact: true })
  ).toHaveCount(0);
  await visit(
    page,
    `#/licitud/revisar?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}&step=1`
  );
  await expect(
    main(page).getByText("Versiones del documento EIPD guardadas", { exact: true })
  ).toBeVisible();
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

test("6A enlace anterior conserva IDs y nombre único del inventario", async ({ page }) => {
  const hash = `#/licitud/revisar?organizationId=${org}&treatmentId=${tid}&assessmentId=${aid}`;
  await visit(page, hash);
  await expect(
    main(page).getByRole("heading", { name: "Versiones registradas", exact: true })
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`assessmentId=${aid}$`));
  await mod(page, "Inventario de tratamientos");
  await section(page, "Inventario de tratamientos");
  await expect(
    main(page).getByRole("heading", { name: "Inventario de tratamientos", exact: true })
  ).toBeVisible();
  await expect(page.getByTestId("connected-destination")).toHaveText("Inventario de tratamientos");
  await section(page, "Información general");
  await expect(
    main(page).getByRole("heading", { name: "Información general", exact: true })
  ).toBeVisible();
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

for (const scenario of [
  {
    name: "sin registro",
    revision: 0,
    current: false,
    state: "pendiente",
    reason: "Todavía no hay una determinación guardada",
  },
  {
    name: "pendiente",
    revision: 1,
    current: true,
    state: "pendiente",
    reason: "Pendiente de analizar",
  },
  {
    name: "no corresponde",
    revision: 1,
    current: true,
    state: "no_corresponde",
    reason: "No corresponde",
  },
  {
    name: "información insuficiente",
    revision: 1,
    current: true,
    state: "informacion_insuficiente",
    reason: "Información insuficiente",
  },
  {
    name: "asociación por revisar",
    revision: 1,
    current: false,
    state: "corresponde",
    reason: "revisar su asociación",
  },
]) {
  test(`6B disponibilidad explica ${scenario.name} sin ofrecer editor`, async ({ page }) => {
    determinations[aid] = {
      ...applicability(aid),
      revision: scenario.revision,
      current: scenario.current,
      eipd: { state: scenario.state, reason: "[FICTICIA]" },
      infancia: { state: scenario.state, reason: "[FICTICIA]" },
    };
    await legal(page);
    const group = main(page).getByTestId("availability-panel");
    await stageTab(page, "EIPD · Bloqueada").click();
    await expect(group).toContainText(scenario.reason);
    await expect(group.getByRole("heading", { name: "EIPD · Bloqueada" })).toBeFocused();
    await expect(
      main(page).getByRole("link", { name: "Tratamiento y alcance de la EIPD", exact: true })
    ).toHaveCount(0);
    await group.getByRole("button", { name: "Ir a Determinar aplicabilidad", exact: true }).click();
    await expect(
      main(page).getByRole("heading", { name: "Determinar aplicabilidad", exact: true })
    ).toBeVisible();
    await expect(
      main(page).getByRole("button", {
        name: "Consultar última determinación guardada",
        exact: true,
      })
    ).toBeVisible();
    expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("6B disponibilidad de cada tema depende de lo guardado y no del borrador", async ({
  page,
}) => {
  determinations[aid] = serverDetermination(1);
  await legal(page);
  const header = page.locator("header");
  const eipdGroup = header.locator(".connected-section-tabs");
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar infancia y adolescencia?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
    .fill("[FICTICIA] Sin guardar");
  const childGroup = main(page).getByTestId("availability-panel");
  await stageTab(page, "Infancia y adolescencia · Bloqueada").click();
  await expect(childGroup).toContainText("Pendiente de analizar");
  await expect(
    childGroup.getByRole("link", { name: "Completar infancia y adolescencia", exact: true })
  ).toHaveCount(0);
  await stageTab(page, "EIPD").click();
  await expect(eipdGroup.getByRole("link")).toHaveCount(7);
  await eipdGroup.getByRole("link", { name: "Describir riesgos", exact: true }).click();
  await expect(page).toHaveURL(/step=2/);
  await expect(
    main(page).getByRole("heading", { name: "Describir riesgos", exact: true })
  ).toBeVisible();
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByRole("textbox", { name: "Nombre de la edición (texto libre)", exact: true })
    .fill("[FICTICIA] Edición libre");
  await expect(main(page)).toContainText("no registra otra versión ni una revisión documental");
  await section(page, "Determinar aplicabilidad");
  await expect(
    main(page).getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
  ).toHaveValue("[FICTICIA] Sin guardar");
  expect(determinations[aid].revision).toBe(1);
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
});

test("P2 Determinar aplicabilidad: «Efecto» explica cada respuesta y lo bloqueado va enmarcado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  const eipd = main(page).getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" });
  const effect = main(page).getByTestId("determination-effect").first();
  await eipd.getByLabel("Corresponde", { exact: true }).check();
  await expect(effect).toContainText("Al guardar, se habilita EIPD.");
  await eipd.getByLabel("No corresponde", { exact: true }).check();
  await expect(effect).toContainText("queda bloqueada; los documentos anteriores se conservan");
  await eipd.getByLabel("Pendiente de analizar", { exact: true }).check();
  await expect(effect).toContainText("queda bloqueada hasta que decidas");
  // El estado va después de las tarjetas, y lo bloqueado se enmarca con un aviso visible.
  const status = main(page).getByRole("heading", { name: "Estado de Preparar", exact: true });
  await expect(status).toBeVisible();
  await stageTab(page, "EIPD · Bloqueada").click();
  const panel = main(page).getByTestId("availability-panel");
  await expect(panel).toContainText("Bloqueada hasta determinar la aplicabilidad");
  expect(calls.some((v) => v.method !== "GET")).toBe(false);
  expect(errors).toEqual([]);
});
test("6B cargar y fallar la consulta no se presentan como No corresponde", async ({ page }) => {
  determinations[aid] = serverDetermination(1);
  await legal(page);
  mode = "app-hold-fail";
  await querySaved(page).click();
  await expect.poll(() => !!releaseApplicability).toBe(true);
  const group = main(page).getByTestId("availability-panel");
  await stageTab(page, "EIPD · Bloqueada").click();
  await expect(group).toContainText("Consultando la determinación guardada");
  await expect(
    group.getByRole("link", { name: "Tratamiento y alcance de la EIPD", exact: true })
  ).toHaveCount(0);
  releaseApplicability!();
  await expect(group).toContainText("No se pudo consultar la disponibilidad");
  await expect(group).not.toContainText("indica «No corresponde»");
  mode = "ok";
  await group.getByRole("button", { name: "Ir a Determinar aplicabilidad", exact: true }).click();
  await querySaved(page).click();
  await expect(stageTab(page, "EIPD")).toBeVisible();
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
});

for (const width of [1280, 390, 320]) {
  test(`6B disponibilidad visible y legible en ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    determinations[aid] = serverDetermination(1);
    await legal(page);
    if (width < 768) {
      await page.getByRole("button", { name: "Secciones", exact: true }).click();
      const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
      await expect(drawer).toContainText("Infancia y adolescencia · Bloqueada");
      await expect(drawer).toContainText("Pendiente de analizar");
      await drawer.getByText(/La determinación guardada está/).scrollIntoViewIfNeeded();
      await expect(
        drawer.getByRole("button", { name: "Completar infancia y adolescencia", exact: true })
      ).toHaveCount(0);
    } else {
      await stageTab(page, "Infancia y adolescencia · Bloqueada").click();
      await expect(main(page).getByTestId("availability-panel")).toContainText(
        "Pendiente de analizar"
      );
    }
    await capture(page, `6b-disponibilidad-${width}.png`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  });
}

test("7A escritorio: la etapa se elige con teclado y sus secciones quedan en la segunda fila", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  const writes = calls.filter((v) => v.method !== "GET").length;
  const row = page.locator("header .connected-section-tabs");
  const prepare = stageTab(page, "Preparar");
  await prepare.focus();
  await page.keyboard.press("Enter");
  await expect(prepare).toHaveAttribute("aria-current", "page");
  await expect(
    row.getByRole("link", { name: "Actividad y evaluaciones", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await expect(main(page)).toBeFocused();
  const eipd = stageTab(page, "EIPD");
  await eipd.focus();
  await page.keyboard.press("Enter");
  await expect(eipd).toHaveAttribute("aria-current", "page");
  await expect(prepare).not.toHaveAttribute("aria-current", "page");
  await expect(row.getByRole("link")).toHaveCount(7);
  await row.getByRole("link", { name: "Describir riesgos", exact: true }).click();
  await expect(page).toHaveURL(/step=2/);
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
});

test("7A la barra de escritorio no deja ventanas abiertas ni roba el foco del formulario", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  const nav = page.locator(".connected-desktop-sections");
  await expect(nav.locator("details")).toHaveCount(0);
  const help = main(page).getByLabel("Fundamento sobre EIPD", { exact: true });
  await help.focus();
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();
});

async function tabTo(page: Page, target: import("@playwright/test").Locator) {
  for (let i = 0; i < 50; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}
for (const width of [390, 320]) {
  test(`7A paneles con teclado, fondo, foco y borrador conservado a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await enable(page);
    await section(page, "Tratamiento y alcance de la EIPD");
    const note = main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true });
    await note.fill("[FICTICIA] Conservar en recorrido 7A");
    const writes = calls.filter((v) => v.method !== "GET").length;
    const menu = page.getByRole("button", { name: "Abrir menú", exact: true });
    const sections = page.locator("header").getByRole("button", { name: "Secciones", exact: true });
    for (const [trigger, name, closeName] of [
      [menu, "Menú principal", "Cerrar menú"],
      [sections, "Secciones del módulo", "Cerrar secciones"],
    ] as const) {
      await trigger.focus();
      await page.keyboard.press("Enter");
      const drawer = page.getByRole("dialog", { name, exact: true });
      const close = drawer.getByRole("button", { name: closeName, exact: true });
      await expect(close).toBeFocused();
      await expect(close).toHaveCSS("outline-style", "solid");
      await page.keyboard.press("Shift+Tab");
      await expect(drawer.getByRole("button").last()).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await drawer
        .getByText(name === "Menú principal" ? "CumpleIA" : name, { exact: true })
        .click();
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
      await page.keyboard.press("Space");
      await expect(drawer).toBeVisible();
      const box = (await drawer.boundingBox())!;
      await page.mouse.click((box.x + box.width + width) / 2, 400);
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
    }
    await sections.press("Enter");
    const drawer = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
    const target = drawer.getByRole("button", {
      name: "Necesidad y proporcionalidad",
      exact: true,
    });
    await tabTo(page, target);
    await page.keyboard.press("Enter");
    await expect(drawer).toBeHidden();
    await expect(main(page)).toBeFocused();
    const header = (await page.locator("header").boundingBox())!;
    const work = (await main(page).boundingBox())!;
    expect(work.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    await menu.press("Enter");
    await tabTo(
      page,
      page
        .getByRole("dialog", { name: "Menú principal", exact: true })
        .getByRole("button", { name: "Panel principal", exact: true })
    );
    await page.keyboard.press("Space");
    await expect(main(page)).toBeFocused();
    await menu.press("Enter");
    await tabTo(
      page,
      page
        .getByRole("dialog", { name: "Menú principal", exact: true })
        .getByRole("button", { name: "Bases de licitud", exact: true })
    );
    await page.keyboard.press("Enter");
    await sections.press("Enter");
    await tabTo(
      page,
      drawer.getByRole("button", { name: "Tratamiento y alcance de la EIPD", exact: true })
    );
    await page.keyboard.press("Enter");
    await expect(note).toHaveValue("[FICTICIA] Conservar en recorrido 7A");
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
    expect(errors).toEqual([]);
    await capture(page, `7a-retorno-${width}.png`);
  });
}

test("7A selección de escritorio coloca el foco bajo la cabecera y Escape no roba foco al formulario", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  const nav = page.locator(".connected-desktop-sections");
  const tab = stageTab(page, "EIPD");
  await tab.focus();
  await page.keyboard.press("Enter");
  await expect(main(page)).toBeFocused();
  const header = (await page.locator("header").boundingBox())!;
  expect((await main(page).boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
  const note = main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true });
  await note.fill("[FICTICIA] Foco de edición 7A");
  const writes = calls.filter((v) => v.method !== "GET").length;
  await page.keyboard.press("Escape");
  await expect(note).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect(note).toHaveValue("[FICTICIA] Foco de edición 7A");
  const context = page.getByRole("button", { name: "Cambiar contexto", exact: true });
  await context.focus();
  await page.keyboard.press("Enter");
  await expect(nav.locator("details")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(context).toBeFocused();
  await expect(note).toHaveValue("[FICTICIA] Foco de edición 7A");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  await capture(page, "7a-escritorio.png");
});

test("7A al pasar a estrecho el foco de la barra vuelve a Secciones visible", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  const trigger = page.locator("header").getByRole("button", { name: "Secciones", exact: true });
  // En CI la barra se repinta al terminar de cargar la disponibilidad y puede quitar el foco
  // justo antes del cambio de ancho; se repite el gesto completo hasta que quede estable.
  await expect(async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await stageTab(page, "Preparar").focus();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(trigger).toBeFocused({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
});

async function expectAccessibleReferences(page: Page) {
  const invalid = await page.evaluate(() => {
    const attributes = ["aria-labelledby", "aria-describedby", "aria-controls", "aria-owns"];
    return Array.from(
      document.querySelectorAll<HTMLElement>(attributes.map((a) => `[${a}]`).join(","))
    )
      .filter((element) => element.getClientRects().length > 0)
      .flatMap((element) =>
        attributes.flatMap((attribute) =>
          (element.getAttribute(attribute) ?? "")
            .split(/\s+/)
            .filter(Boolean)
            .flatMap((id) => {
              const targets = Array.from(document.querySelectorAll<HTMLElement>("[id]")).filter(
                (node) => node.id === id
              );
              return targets.length !== 1 ||
                (attribute === "aria-labelledby" && targets[0].getClientRects().length === 0)
                ? [`${attribute}: ${id} (${targets.length} destinos)`]
                : [];
            })
        )
      );
  });
  expect(invalid).toEqual([]);
}

test("7B un main real con nombre y título por destino dentro de la envoltura del dashboard", async ({
  page,
}) => {
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.getByRole("main", { name: "Panel principal", exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Módulos del espacio de trabajo", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Módulos de la maqueta", exact: true })
  ).toHaveCount(0);
  await legal(page);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(
    page.getByRole("main", { name: "Área de trabajo: Determinar aplicabilidad", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Área de trabajo: Determinar aplicabilidad",
      exact: true,
    })
  ).toHaveCount(1);
  await expect(page).toHaveTitle("Determinar aplicabilidad · Bases de licitud | CumpleIA");
  await expectAccessibleReferences(page);
  await section(page, "Versiones registradas");
  await expect(main(page).getByRole("tabpanel")).toHaveCount(0);
  await expect(
    main(page).getByRole("region", { name: "Versiones registradas de la evaluación", exact: true })
  ).toBeVisible();
  await expectAccessibleReferences(page);
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
});

for (const width of [1100, 390]) {
  test(`7B paneles relacionados, título, foco y ayuda consultable a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    const trigger = page.locator("header").getByRole("button", { name: "Secciones", exact: true });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const id = await trigger.getAttribute("aria-controls");
    await expect(
      page.getByRole("dialog", { name: "Secciones del módulo", exact: true })
    ).toHaveAttribute("id", id!);
    await expectAccessibleReferences(page);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    const query = main(page).getByRole("button", {
      name: "Consultar última determinación guardada",
      exact: true,
    });
    await query.focus();
    await expect(query).toHaveAccessibleDescription(
      /Conserva tus cambios pendientes y no guarda el formulario/
    );
    await expect(
      main(page).getByText(/Para guardar, completa:.*declaración de datos ficticios/)
    ).toBeVisible();
    await capture(page, `7b-ayuda-${width}.png`);
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  });
}

test("7B evaluaciones montadas mantienen identificadores únicos y ayudas en su contexto", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  const note = main(page).getByRole("textbox", {
    name: "Notas del borrador EIPD (opcional)",
    exact: true,
  });
  await note.fill("[FICTICIA] Conservar contexto accesible 7B");
  await expect(
    main(page).getByLabel("Nombre de la edición (texto libre)", { exact: true })
  ).toHaveAccessibleDescription(/No es el identificador ni el número de versión/);
  const writes = calls.filter((v) => v.method !== "GET").length;
  await choose(page, aid2);
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  await section(page, "Versiones registradas");
  await expectAccessibleReferences(page);
  await choose(page, aid);
  await section(page, "Necesidad y proporcionalidad");
  const response = main(page).getByLabel("Necesario para la finalidad", { exact: true });
  await expect(response).toHaveAccessibleDescription(/Sin declarar/);
  await response.selectOption("pendiente");
  await expect(response).toHaveAccessibleDescription(/Pendiente: usa esta opción/);
  await expectAccessibleReferences(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(note).toHaveValue("[FICTICIA] Conservar contexto accesible 7B");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});

test("la ayuda del paso 2 de la EIPD lleva rótulo, no escribe y no altera otros pasos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  const help = page.getByTestId("section-help");
  // Otro paso: sigue el aviso anterior, sin contenido jurídico.
  await expect(help).toContainText("La ayuda de esta sección estará disponible próximamente.");
  await expect(help.getByTestId("help-content")).toHaveCount(0);
  await section(page, "Necesidad y proporcionalidad");
  const writes = calls.filter((v) => v.method !== "GET").length;
  const notice = help.getByTestId("help-notice");
  // El rótulo está siempre visible, sin abrir la ayuda.
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("Borrador pendiente de validación jurídica");
  await expect(notice).toContainText("ni acredita cumplimiento");
  const content = help.getByTestId("help-content");
  await content.getByText("Ver la ayuda de este paso").click();
  await expect(content).toContainText("Art. 15 ter");
  await expect(content).toContainText("Art. 3, letra c");
  await expect(content).toContainText("Ejemplo ficticio");
  await expect(content).not.toContainText(/suficiente|correcto/i);
  // Ayuda por campo: descripción accesible en los campos del paso.
  const analysis = main(page).getByRole("textbox", { name: "Análisis de necesidad", exact: true });
  await expect(analysis).toHaveAccessibleDescription(/alternativa menos intrusiva/);
  // Abrir la ayuda no escribe nada ni modifica el formulario.
  await expect(analysis).toHaveValue("");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  await expect(page.getByTestId("section-status")).toContainText("Cambios por guardar: ninguno.");
  expect(errors).toEqual([]);
});

test("7B estado confirmado explica consulta sin atribuirla falsamente al rol", async ({ page }) => {
  records[aid].status = "confirmado";
  determinations[aid] = {
    ...applicability(aid),
    revision: 1,
    current: true,
    editable: false,
    eipd: { state: "corresponde", reason: "[FICTICIA] Prueba de consulta" },
  };
  await legal(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  const field = main(page).getByLabel("Referencia del documento EIPD", { exact: true });
  await expect(field).toBeDisabled();
  await expect(
    main(page).getByRole("group", {
      name: "Documento de consulta · evaluación n.º 1",
      exact: true,
    })
  ).toHaveAccessibleDescription(/solo puede editarse mientras la evaluación está en borrador/);
  await expect(
    main(page).getByText(
      "Tu rol permite consultar este documento, pero no editarlo ni guardarlo.",
      { exact: true }
    )
  ).toHaveCount(0);
  await expectAccessibleReferences(page);
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
});

test.describe("7B interacción táctil", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("metodología se puede abrir y cerrar tocando su encabezado sin guardar", async ({
    page,
  }) => {
    await legal(page);
    await enable(page);
    await section(page, "Valorar riesgos");
    const writes = calls.filter((v) => v.method !== "GET").length;
    const summary = main(page).getByText("Metodología CUMPLEIA-CUALITATIVA-1 y criterios", {
      exact: true,
    });
    await summary.tap();
    await expect(summary.locator("..")).toHaveAttribute("open", "");
    await expect(main(page).getByRole("table")).toBeVisible();
    await summary.tap();
    await expect(summary.locator("..")).not.toHaveAttribute("open", "");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(main(page).getByRole("table")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(summary.locator("..")).not.toHaveAttribute("open", "");
    await expect(summary).toBeFocused();
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  });
});

for (const width of [1280, 390, 320]) {
  for (const longNames of [false, true]) {
    test(`8A cabecera y primer campo a ${width}px nombres ${longNames ? "largos" : "normales"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const original = detail.name;
      try {
        if (longNames) {
          detail.name =
            "[FICTICIA] Actividad de atención y seguimiento de solicitudes de participantes con un nombre extendido para comprobar el contexto seleccionado";
          records[aid].purpose_snapshot =
            "[FICTICIA] Finalidad extensa para comprobar la lectura completa del contexto y la identificación de la evaluación elegida sin perder acceso al formulario ni a las acciones de navegación durante esta prueba controlada.";
        }
        await legal(page);
        await enable(page);
        await section(page, "Tratamiento y alcance de la EIPD");
        await page.evaluate(() => window.scrollTo(0, 0));
        const field = main(page).getByRole("textbox", {
          name: "Referencia del documento EIPD",
          exact: true,
        });
        const metrics = {
          header: (await page.locator("header").boundingBox())!.height,
          fieldY: (await field.boundingBox())!.y,
        };
        const key = `${width}-${longNames ? "largos" : "normales"}`;
        const dir = process.env.CONTEXT_EVIDENCE;
        if (dir) {
          await mkdir(dir, { recursive: true });
          if (process.env.CONTEXT_BEFORE === "1") {
            await writeFile(path.join(dir, `antes-${key}.json`), JSON.stringify(metrics));
            await page.screenshot({ path: path.join(dir, `antes-${key}.png`) });
            return;
          }
          const before = JSON.parse(await readFile(path.join(dir, `antes-${key}.json`), "utf8"));
          expect(metrics.header).toBeLessThanOrEqual(before.header);
          expect(metrics.fieldY).toBeLessThan(before.fieldY);
          await writeFile(
            path.join(dir, `despues-${key}.json`),
            JSON.stringify({ before, after: metrics })
          );
          await page.screenshot({ path: path.join(dir, `despues-${key}.png`) });
        }
        await expect(
          main(page).getByRole("complementary", { name: "Alcance de la evaluación", exact: true })
        ).toHaveCount(0);
        await expect(field).toBeVisible();
        await page.getByRole("button", { name: "Ver contexto completo", exact: true }).click();
        const contextDetail = page.getByRole("dialog", {
          name: "Contexto seleccionado",
          exact: true,
        });
        await expect(contextDetail.getByText(detail.name, { exact: true })).toBeVisible();
        await expect(
          contextDetail.getByText(records[aid].purpose_snapshot, { exact: true })
        ).toBeVisible();
        await expect(
          contextDetail.getByText("Evaluación n.º 1 · borrador", { exact: true })
        ).toBeVisible();
        await expectAccessibleReferences(page);
        if (dir && longNames) await page.screenshot({ path: path.join(dir, `detalle-${key}.png`) });
        await page.keyboard.press("Escape");

        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
        ).toBeTruthy();
      } finally {
        detail.name = original;
      }
    });
  }
}

for (const width of [1280, 390]) {
  test(`8A detalle de contexto conserva borrador y foco a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await legal(page);
    await enable(page);
    await section(page, "Tratamiento y alcance de la EIPD");
    const note = main(page).getByRole("textbox", {
      name: "Notas del borrador EIPD (opcional)",
      exact: true,
    });
    await note.fill("[FICTICIA] Conservar al consultar contexto 8A");
    const writes = calls.filter((v) => v.method !== "GET").length;
    const url = page.url();
    const trigger = page.getByRole("button", { name: "Ver contexto completo", exact: true });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: "Contexto seleccionado", exact: true });
    await expect(panel).toBeVisible();
    const close = panel.getByRole("button", { name: "Cerrar detalle", exact: true });
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await expectAccessibleReferences(page);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(note).toHaveValue("[FICTICIA] Conservar al consultar contexto 8A");
    await trigger.click();
    await page
      .locator(".prototype-drawer-backdrop:visible")
      .click({ position: { x: width - 4, y: 450 } });
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(page.url()).toBe(url);
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  });
}

test("8A distingue evaluación activa de versión documental histórica", async ({ page }) => {
  const historic = {
    id: "b0000000-0000-0000-0000-000000000001",
    organization_id: org,
    treatment_id: tid,
    assessment_id: aid2,
    version: 1,
    resolution_binding_version: 4,
    stored_coverage: "contexto_v4",
    data_kind: "ficticios",
    document: {
      schema_version: 1,
      document_reference: "SIMULADA-8A-HISTORICA-001",
      document_version: "[FICTICIA] Edición histórica",
      notes: "[FICTICIA] Documento conservado",
    },
    context_snapshot: {
      context_schema_version: 4,
      organization_id: org,
      treatment_id: tid,
      assessment_id: aid2,
      child_adolescent_assessment: { assessment: { schema_version: 1 } },
    },
    document_hash: "a".repeat(64),
    context_hash: "b".repeat(64),
    child_material_hash: "c".repeat(64),
    created_by: org,
    created_at: "2026-10-16T10:00:00Z",
    authorizes_action: false,
    can_confirm: false,
  };
  await page.route("**/eipd-child/v4/resolutions", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([historic]),
    });
  });
  await page.route("**/eipd-child/v4/resolutions/*/reviews", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: "[]",
    });
  });
  await page.route("**/eipd-child/v4/policy", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({
        policy: {
          policy_schema_version: 1,
          policy_reference: "m3-t1-infancia-pruebas-negativas-v1",
          sources_status: "pendiente",
          acceptance_status: "pendiente",
          activation: "deshabilitada",
          allowed_decisions: ["requiere_cambios", "no_continuar"],
          global_policy_identity: {
            policy_version: 1,
            policy_reference: "PRUEBA",
            policy_hash: "d".repeat(64),
          },
        },
        policy_hash: "e".repeat(64),
        authorizes_action: false,
        can_confirm: false,
      }),
    });
  });
  await choose(page, aid2);
  await mod(page, "Bases de licitud");
  await section(page, "Versiones registradas");
  await main(page).getByRole("button", { name: "Documento Infancia y adolescencia" }).click();

  await main(page).getByRole("button", { name: "Abrir versión documental 1", exact: true }).click();
  await expect(
    main(page).getByRole("heading", {
      name: "Versión documental de infancia 1 consultada",
      exact: true,
    })
  ).toBeVisible();
  await expect(main(page).getByText("SIMULADA-8A-HISTORICA-001", { exact: true })).toBeVisible();
  await expect(page.getByTestId("connected-context-summary")).toContainText(
    "Evaluación n.º 2 · borrador"
  );
  await page.getByRole("button", { name: "Ver contexto completo", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Contexto seleccionado", exact: true })
      .getByText("Evaluación n.º 2 · borrador", { exact: true })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  expect(errors).toEqual([]);
  // 10B: internal targets retain the exact historical object and clear the sticky header.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    // La franja del recorrido lleva a Revisión y a Decisión.
    const strip = main(page).getByTestId("version-journey");
    const targets: [() => Locator, string][] = [
      [
        () => strip.getByRole("tab", { name: /^2\. Revisión/ }),
        "Revisión del documento · versión de infancia 1",
      ],
      [
        () => strip.getByRole("tab", { name: /^3\. Decisión/ }),
        "Decisión de la organización · versión de infancia 1",
      ],
    ];
    for (const [button, title] of targets) {
      await button().click();
      await expect(main(page).getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
    await strip.getByRole("tab", { name: /^2\. Revisión/ }).click();
    await capture(page, `10b-revisiones-${width}.png`);
    await strip.getByRole("tab", { name: /^1\. Registro/ }).click();
    await expect(
      main(page).getByRole("heading", {
        name: "Versión documental de infancia 1 consultada",
        exact: true,
      })
    ).toBeVisible();
    await capture(page, `10b-accesos-${width}.png`);
    await main(page)
      .getByRole("button", { name: "Abrir versión documental 1", exact: true })
      .evaluate((node) => node.scrollIntoView({ block: "center" }));
    await capture(page, `10b-consultar-version-${width}.png`);
  }
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
});
test("P3b Infancia abre la versión más reciente y deja el selector de anteriores", async ({
  page,
}) => {
  const historic = {
    id: "b0000000-0000-0000-0000-000000000001",
    organization_id: org,
    treatment_id: tid,
    assessment_id: aid2,
    version: 1,
    resolution_binding_version: 4,
    stored_coverage: "contexto_v4",
    data_kind: "ficticios",
    document: {
      schema_version: 1,
      document_reference: "SIMULADA-8A-HISTORICA-001",
      document_version: "[FICTICIA] Edición histórica",
      notes: "[FICTICIA] Documento conservado",
    },
    context_snapshot: {
      context_schema_version: 4,
      organization_id: org,
      treatment_id: tid,
      assessment_id: aid2,
      child_adolescent_assessment: { assessment: { schema_version: 1 } },
    },
    document_hash: "a".repeat(64),
    context_hash: "b".repeat(64),
    child_material_hash: "c".repeat(64),
    created_by: org,
    created_at: "2026-10-16T10:00:00Z",
    authorizes_action: false,
    can_confirm: false,
  };
  const latest = {
    ...historic,
    id: "b0000000-0000-0000-0000-000000000002",
    version: 2,
    document: { ...historic.document, document_reference: "SIMULADA-P3B-RECIENTE-002" },
    created_at: "2026-10-17T10:00:00Z",
  };
  await page.route("**/eipd-child/v4/resolutions", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([historic, latest]),
    });
  });
  await page.route("**/eipd-child/v4/resolutions/*/reviews", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: "[]",
    });
  });
  await page.route("**/eipd-child/v4/policy", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    return route.fulfill({
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({
        policy: {
          policy_schema_version: 1,
          policy_reference: "m3-t1-infancia-pruebas-negativas-v1",
          sources_status: "pendiente",
          acceptance_status: "pendiente",
          activation: "deshabilitada",
          allowed_decisions: ["requiere_cambios", "no_continuar"],
          global_policy_identity: {
            policy_version: 1,
            policy_reference: "PRUEBA",
            policy_hash: "d".repeat(64),
          },
        },
        policy_hash: "e".repeat(64),
        authorizes_action: false,
        can_confirm: false,
      }),
    });
  });
  await choose(page, aid2);
  await mod(page, "Bases de licitud");
  await section(page, "Versiones registradas");
  await main(page).getByRole("button", { name: "Documento Infancia y adolescencia" }).click();

  const open = (n: number) =>
    main(page).getByRole("heading", {
      name: `Versión documental de infancia ${n} consultada`,
      exact: true,
    });
  // Entra sola a la más reciente.
  await expect(open(2)).toBeVisible();
  await expect(main(page).getByText("SIMULADA-P3B-RECIENTE-002", { exact: true })).toBeVisible();
  const picker = main(page).getByRole("navigation", {
    name: "Versiones de infancia y adolescencia registradas",
  });
  await expect(picker.getByRole("button", { name: "Abrir versión documental 2" })).toHaveAttribute(
    "aria-current",
    "true"
  );
  await picker.getByRole("button", { name: "Abrir versión documental 1" }).click();
  await expect(open(1)).toBeVisible();
  await expect(main(page).getByText("SIMULADA-8A-HISTORICA-001", { exact: true })).toBeVisible();
  // Abrir una anterior no la reemplaza por la última al volver a dibujar.
  await expect(open(2)).toHaveCount(0);
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  expect(errors).toEqual([]);
  // 10B: internal targets retain the exact historical object and clear the sticky header.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    // La franja del recorrido lleva a Revisión y a Decisión.
    const strip = main(page).getByTestId("version-journey");
    const targets: [() => Locator, string][] = [
      [
        () => strip.getByRole("tab", { name: /^2\. Revisión/ }),
        "Revisión del documento · versión de infancia 1",
      ],
      [
        () => strip.getByRole("tab", { name: /^3\. Decisión/ }),
        "Decisión de la organización · versión de infancia 1",
      ],
    ];
    for (const [button, title] of targets) {
      await button().click();
      await expect(main(page).getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
    await strip.getByRole("tab", { name: /^2\. Revisión/ }).click();
    await capture(page, `10b-revisiones-${width}.png`);
    await strip.getByRole("tab", { name: /^1\. Registro/ }).click();
    await expect(
      main(page).getByRole("heading", {
        name: "Versión documental de infancia 1 consultada",
        exact: true,
      })
    ).toBeVisible();
    await capture(page, `10b-accesos-${width}.png`);
    await main(page)
      .getByRole("button", { name: "Abrir versión documental 1", exact: true })
      .evaluate((node) => node.scrollIntoView({ block: "center" }));
    await capture(page, `10b-consultar-version-${width}.png`);
  }
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
});

test.describe("8A consulta táctil", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("detalle completo se consulta y cierra mediante toque sin cambiar selección", async ({
    page,
  }) => {
    await legal(page);
    const url = page.url();
    await page.getByRole("button", { name: "Ver contexto completo", exact: true }).tap();
    const panel = page.getByRole("dialog", { name: "Contexto seleccionado", exact: true });
    await expect(panel.getByText("[FICTICIA] Finalidad de prueba", { exact: true })).toBeVisible();
    await panel.getByRole("button", { name: "Cerrar detalle", exact: true }).tap();
    await expect(panel).toBeHidden();
    expect(page.url()).toBe(url);
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
  });
});

for (const width of [320, 390, 865, 1100, 1280, 1920]) {
  test(`8B siete pasos con una vía principal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await legal(page);
    await enable(page);
    const writes = calls.filter((v) => v.method !== "GET").length;
    const labels = [
      "Tratamiento y alcance de la EIPD",
      "Necesidad y proporcionalidad",
      "Describir riesgos",
      "Valorar riesgos",
      "Medidas de mitigación",
      "Riesgo residual y seguimiento",
      "Normativa y consulta a la Agencia",
    ];
    await expect(
      page.locator("header").getByRole("button", { name: "Secciones", exact: true })
    ).toBeVisible({ visible: width < 1200 });
    for (const [index, label] of labels.entries()) {
      await section(page, label);
      await expect(main(page).getByRole("heading", { name: label, exact: true })).toBeVisible();
      await expect(
        main(page).getByText(`Paso ${index + 1} de 7 · EIPD`, { exact: true })
      ).toBeVisible();
      await expect(
        main(page).getByRole("navigation", { name: "Pasos documentales EIPD" })
      ).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      ).toBeTruthy();
    }
    await section(page, labels[2]);
    const note = main(page).getByRole("textbox", {
      name: "Notas del borrador EIPD (opcional)",
      exact: true,
    });
    await note.fill("[FICTICIA] Conservar recorrido 8B");
    // La barra común es la única vía: con cambios pendientes se sigue sin guardar.
    await page.getByTestId("step-continue-unsaved").click();
    await expect(main(page).getByText("Paso 4 de 7 · EIPD", { exact: true })).toBeVisible();
    // La barra común es la única vía: con cambios pendientes se sigue sin guardar.
    await page.getByTestId("step-continue-unsaved").click();
    await expect(main(page).getByText("Paso 5 de 7 · EIPD", { exact: true })).toBeVisible();
    await page.goBack();
    await expect(main(page).getByText("Paso 4 de 7 · EIPD", { exact: true })).toBeVisible();
    await page.goForward();
    await expect(main(page).getByText("Paso 5 de 7 · EIPD", { exact: true })).toBeVisible();
    await section(page, labels[2]);
    await expect(note).toHaveValue("[FICTICIA] Conservar recorrido 8B");
    await expectAccessibleReferences(page);
    await capture(page, `8b-${width}.png`);
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  });
}

test("8B al ampliar ventana el panel cierra y devuelve foco a la barra visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await legal(page);
  await enable(page);
  await section(page, "Describir riesgos");
  await page.getByRole("button", { name: "Secciones", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Secciones del módulo", exact: true })
  ).toBeVisible();
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect(
    page.getByRole("dialog", { name: "Secciones del módulo", exact: true })
  ).toBeHidden();
  await expect(
    page.locator(".connected-desktop-sections .connected-section-tabs a[aria-current='page']")
  ).toBeFocused();
  await expect(main(page).getByText("Paso 3 de 7 · EIPD", { exact: true })).toBeVisible();
});

for (const width of [320, 390, 865, 1100, 1199]) {
  test(`8B Escape cierra Secciones en aperturas repetidas a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await legal(page);
    await enable(page);
    await section(page, "Describir riesgos");
    const note = main(page).getByRole("textbox", {
      name: "Notas del borrador EIPD (opcional)",
      exact: true,
    });
    await note.fill("[FICTICIA] Repetir Escape 8B");
    const writes = calls.filter((v) => v.method !== "GET").length;
    const trigger = page.getByRole("button", { name: "Secciones", exact: true });
    const panel = page.getByRole("dialog", { name: "Secciones del módulo", exact: true });
    for (let cycle = 0; cycle < 5; cycle++) {
      await trigger.click();
      await expect(panel).toBeVisible();
      await expect(
        panel.getByRole("button", { name: "Cerrar secciones", exact: true })
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(trigger).toBeFocused();
      await note.click();
      await page.keyboard.press("Escape");
      await expect(note).toBeFocused();
      await expect(note).toHaveValue("[FICTICIA] Repetir Escape 8B");
    }
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
    expect(errors).toEqual([]);
  });
}

const pendingButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Ver pendientes (${count})`, exact: true });
const pendingDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Unidades de trabajo pendientes", exact: true });

test("9A consulta inicial no implica guardado ni crea pendientes", async ({ page }) => {
  await legal(page);
  await expect(pendingButton(page, 0)).toBeVisible();
  await pendingButton(page, 0).click();
  await expect(
    pendingDialog(page).getByText("No hay cambios pendientes informados.", { exact: false })
  ).toBeVisible();
  await expect(pendingDialog(page).getByText("Guardado confirmado", { exact: true })).toHaveCount(
    0
  );
  await expect(pendingDialog(page).locator("li")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(pendingButton(page, 0)).toBeFocused();
  expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

test("9A determinación y siete pasos EIPD cuentan dos unidades; guardar limpia solo una", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Pendiente EIPD 9A");
  await expect(pendingButton(page, 1)).toBeVisible();
  await section(page, "Necesidad y proporcionalidad");
  await expect(pendingButton(page, 1)).toBeVisible();
  await section(page, "Describir riesgos");
  await expect(pendingButton(page, 1)).toBeVisible();
  await section(page, "Determinar aplicabilidad");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Determinación pendiente 9A");
  await expect(pendingButton(page, 2)).toBeVisible();
  await pendingButton(page, 2).click();
  await expect(pendingDialog(page).locator("li")).toHaveCount(2);
  await expect(
    pendingDialog(page).getByRole("heading", { name: "Borrador EIPD · siete pasos" })
  ).toBeVisible();
  await expect(
    pendingDialog(page).getByRole("heading", { name: "Determinación de aplicabilidad" })
  ).toBeVisible();
  await expect(pendingDialog(page).locator("li").first()).toContainText(
    "[FICTICIA] Finalidad de prueba"
  );
  await expect(
    pendingDialog(page).getByText("[FICTICIA] Pendiente EIPD 9A", { exact: true })
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(pendingButton(page, 1)).toBeVisible();
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Pendiente EIPD 9A");
  expect(errors).toEqual([]);
});

test("9A error y reintento de consulta conservan pendiente y no anuncian guardado", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Mantener 9A");
  mode = "app-offline";
  await main(page)
    .getByRole("button", { name: "Consultar última determinación guardada", exact: true })
    .click();
  await expect(formAlert(page)).toBeVisible();
  await expect(pendingButton(page, 1)).toBeVisible();
  await pendingButton(page, 1).click();
  await expect(pendingDialog(page)).toContainText("Error; revisa el formulario");
  await page.keyboard.press("Escape");
  mode = "ok";
  await main(page)
    .getByRole("button", { name: "Consultar última determinación guardada", exact: true })
    .click();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Mantener 9A"
  );
  await expect(pendingButton(page, 1)).toBeVisible();
  await pendingButton(page, 1).click();
  await expect(pendingDialog(page)).toContainText("Cambios sin guardar");
  await expect(pendingDialog(page).getByText("Guardado confirmado", { exact: true })).toHaveCount(
    0
  );
  expect(calls.filter((v) => v.method === "POST")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("9A dos evaluaciones mantienen dos borradores EIPD con identidad separada", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Primera evaluación");
  await choose(page, aid2);
  await section(page, "Determinar aplicabilidad");
  const active = page.locator("[data-work-pane]:visible");
  await active
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await active
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Segunda determinación");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(
    active.getByText("Determinación guardada en el servidor.", { exact: true })
  ).toBeVisible();
  await section(page, "Tratamiento y alcance de la EIPD");
  await active
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Segunda evaluación");
  await pendingButton(page, 2).click();
  await expect(pendingDialog(page).locator("li")).toHaveCount(2);
  await expect(pendingDialog(page)).toContainText("Evaluación n.º 1");
  await expect(pendingDialog(page)).toContainText("Evaluación n.º 2");
  expect(errors).toEqual([]);
});

for (const width of [320, 1280]) {
  test(`9A pendientes legibles, cierre y foco a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await enable(page);
    await main(page)
      .getByLabel("Fundamento sobre EIPD", { exact: true })
      .fill("[FICTICIA] Pendiente visible");
    const writes = calls.filter((v) => v.method !== "GET").length;
    await pendingButton(page, 1).click();
    await expect(
      pendingDialog(page).getByRole("button", { name: "Cerrar pendientes" })
    ).toBeFocused();
    expect(await pendingDialog(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(
      true
    );
    await capture(page, `9a-pendientes-${width}.png`);
    await page.keyboard.press("Escape");
    await expect(pendingButton(page, 1)).toBeFocused();
    await pendingButton(page, 1).click();
    const panel = await pendingDialog(page).boundingBox();
    await page.mouse.click(panel!.x + panel!.width + 5, panel!.y + 30);
    await expect(pendingDialog(page)).not.toBeVisible();
    await expect(pendingButton(page, 1)).toBeFocused();
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
    expect(errors).toEqual([]);
  });
}

test("9A valoración y anexo son unidades separadas del borrador EIPD", async ({ page }) => {
  await legal(page);
  await enable(page);
  await section(page, "Valorar riesgos");
  await main(page)
    .getByLabel("Horizonte temporal de la valoración", { exact: true })
    .fill("[FICTICIA] 24 meses");
  await expect(pendingButton(page, 1)).toBeVisible();
  await section(page, "Anexos de respaldo");
  await main(page)
    .getByLabel("Descripción del anexo", { exact: true })
    .fill("[FICTICIA] Anexo pendiente");
  await expect(pendingButton(page, 2)).toBeVisible();
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] EIPD sin guardar");
  await expect(pendingButton(page, 3)).toBeVisible();
  await pendingButton(page, 3).click();
  await expect(
    pendingDialog(page).getByRole("heading", { name: "Valoración de riesgos", exact: true })
  ).toBeVisible();
  await expect(
    pendingDialog(page).getByRole("heading", {
      name: "Anexo de respaldo en preparación",
      exact: true,
    })
  ).toBeVisible();
  await expect(
    pendingDialog(page).getByRole("heading", { name: "Borrador EIPD · siete pasos", exact: true })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("9A preparación temporal e infancia se cuentan separadas sin registrar versiones", async ({
  page,
}) => {
  mode = "9a-child";
  await legal(page);
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar infancia y adolescencia?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
    .fill("[FICTICIA] Alcance mixto de prueba");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(pendingButton(page, 0)).toBeVisible();
  await section(page, "Preparar nueva versión documental de infancia");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await main(page)
    .getByLabel("Nombre de la edición (texto libre)", { exact: true })
    .filter({ visible: true })
    .fill("[FICTICIA] Preparación 9A");
  await section(page, "Completar infancia y adolescencia");
  await main(page)
    .getByLabel("Análisis de edad y alcance", { exact: true })
    .fill("[FICTICIA] Edad por revisar");
  await expect(pendingButton(page, 2)).toBeVisible();
  await pendingButton(page, 2).click();
  await expect(pendingDialog(page)).toContainText(
    "Preparación temporal: se registra mediante una nueva versión documental."
  );
  await expect(
    pendingDialog(page).getByRole("heading", {
      name: "Antecedentes de infancia y adolescencia",
      exact: true,
    })
  ).toBeVisible();
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("D4 el aviso verde de guardado de Base y fundamento no sobrevive al cambio de sección", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Aviso temporal D4");
  await page.getByTestId("step-save").click();
  const notice = main(page).getByText("Borrador guardado. Los cambios se guardaron correctamente", {
    exact: false,
  });
  await expect(notice).toBeVisible();
  await section(page, "Anexos de respaldo");
  await section(page, "Base y fundamento");
  await expect(notice).toHaveCount(0);
});

test("D5 el aviso «Cambios guardados.» de la barra no desaparece solo tras guardar el borrador EIPD", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Nombre de la edición (texto libre)", { exact: true })
    .fill("[FICTICIA] Edición D5");
  await page.getByTestId("step-save").click();
  await expect(page.getByTestId("step-bar-status")).toContainText("Cambios guardados");
  await page.waitForTimeout(2000);
  await expect(page.getByTestId("step-bar-status")).toContainText("Cambios guardados");
  // El aviso va sobre la barra, dentro de la ventana, no cortado bajo ella.
  const noteBox = await page.getByTestId("step-bar-status").boundingBox();
  const barBox = await page.getByTestId("step-bar").boundingBox();
  expect(noteBox!.y + noteBox!.height).toBeLessThanOrEqual(barBox!.y + 1);
  expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(900);
});

test("D3 cada pendiente dice qué hacer y se pueden descartar con confirmación", async ({
  page,
}) => {
  mode = "9a-child";
  await legal(page);
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar infancia y adolescencia?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
    .fill("[FICTICIA] Alcance mixto D3");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(pendingButton(page, 0)).toBeVisible();
  await section(page, "Completar infancia y adolescencia");
  await main(page)
    .getByLabel("Análisis de edad y alcance", { exact: true })
    .fill("[FICTICIA] Edad por revisar D3");
  await expect(pendingButton(page, 1)).toBeVisible();
  await pendingButton(page, 1).click();
  const dialog = pendingDialog(page);
  await expect(dialog.getByTestId("pending-action")).toContainText(
    "pulsa «Guardar» en la barra de Completar infancia y adolescencia"
  );
  await dialog.getByRole("button", { name: "Descartar todos los pendientes", exact: true }).click();
  await expect(dialog).toContainText("Se perderá 1 pendiente de esta visita");
  await dialog.getByRole("button", { name: "Mantener pendientes", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "Sí, descartar y recargar", exact: true })
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "Descartar todos los pendientes", exact: true }).click();
  await page.evaluate(() => {
    (window as unknown as { __d3?: boolean }).__d3 = true;
  });
  await dialog.getByRole("button", { name: "Sí, descartar y recargar", exact: true }).click();
  await page.waitForLoadState("load");
  // La marca de window desaparece solo si la página se recargó de verdad.
  expect(await page.evaluate(() => (window as unknown as { __d3?: boolean }).__d3)).toBeUndefined();
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(1);
});

test("9B Panel vuelve al formulario EIPD y a determinación con sus notas intactas", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] EIPD destino 9B");
  await section(page, "Determinar aplicabilidad");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Determinación destino 9B");
  const writes = calls.filter((v) => v.method !== "GET").length;
  await mod(page, "Panel principal");
  await pendingLink(page, "Borrador EIPD · siete pasos");
  await expect(pendingDialog(page)).not.toBeVisible();
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] EIPD destino 9B");
  await expect(main(page)).toBeFocused();
  await pendingLink(page, "Determinación de aplicabilidad");
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Determinación destino 9B"
  );
  await expect(pendingButton(page, 2)).toBeVisible();
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});

async function twoEipdDrafts(page: Page) {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Evaluación uno 9B");
  await choose(page, aid2);
  await section(page, "Determinar aplicabilidad");
  const active = page.locator("[data-work-pane]:visible");
  await active
    .getByRole("radiogroup", { name: "¿Corresponde documentar EIPD?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await active
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Segunda determinación");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await expect(
    active.getByText("Determinación guardada en el servidor.", { exact: true })
  ).toBeVisible();
  await section(page, "Tratamiento y alcance de la EIPD");
  await active
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Evaluación dos 9B");
}

test("9B pendiente de otra evaluación anticipa destino, cancela y confirma sin mezclar notas", async ({
  page,
}) => {
  await twoEipdDrafts(page);
  const before = page.url(),
    writes = calls.filter((v) => v.method !== "GET").length;
  await pendingButton(page, 2).click();
  const first = pendingDialog(page).locator("li").filter({ hasText: "Evaluación n.º 1" });
  await first
    .getByRole("button", { name: "Ir a Borrador EIPD · siete pasos", exact: true })
    .click();
  const confirmation = pendingDialog(page).getByRole("region", {
    name: "Confirmar destino pendiente",
  });
  await expect(confirmation).toContainText("Antes de cambiar de contexto");
  await expect(confirmation).toContainText("Destino: Tratamiento y alcance de la EIPD");
  await expect(confirmation).toContainText("evaluación n.º 1");
  await expect(confirmation).toContainText("evaluación n.º 2");
  await confirmation.getByRole("button", { name: "Cancelar cambio", exact: true }).click();
  expect(page.url()).toBe(before);
  await expect(
    first.getByRole("button", { name: "Ir a Borrador EIPD · siete pasos", exact: true })
  ).toBeFocused();
  await first
    .getByRole("button", { name: "Ir a Borrador EIPD · siete pasos", exact: true })
    .click();
  await capture(page, "9b-confirmar-pendiente.png");
  await confirmation
    .getByRole("button", { name: "Abrir pendiente en este contexto", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`assessmentId=${aid}(?:&|$)`));
  await expect(
    page
      .locator("[data-work-pane]:visible")
      .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Evaluación uno 9B");
  await expect(pendingButton(page, 2)).toBeVisible();
  await pendingButton(page, 2).click();
  await pendingDialog(page)
    .locator("li")
    .filter({ hasText: "Evaluación n.º 2" })
    .getByRole("button", { name: "Ir a Borrador EIPD · siete pasos", exact: true })
    .click();
  await confirmation
    .getByRole("button", { name: "Abrir pendiente en este contexto", exact: true })
    .click();
  await expect(
    page
      .locator("[data-work-pane]:visible")
      .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Evaluación dos 9B");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});

test("9B Cambiar contexto explica destino antes de Aplicar y cancelar preserva pantalla y texto", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Cancelar contexto 9B");
  const before = page.url(),
    writes = calls.filter((v) => v.method !== "GET").length;
  await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
  await dialog.getByLabel("Evaluación", { exact: true }).selectOption(aid2);
  const preview = dialog.getByRole("region", { name: "Antes de aplicar contexto" });
  await expect(preview).toContainText("Destino al aplicar: Resumen de la evaluación");
  await expect(preview).toContainText("evaluación n.º 2");
  await expect(preview).toContainText("Aplicar no los guarda ni copia sus datos");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect(page.url()).toBe(before);
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Cancelar contexto 9B");
  await choose(page, aid2);
  await expect(page).toHaveURL(new RegExp(`resumen.*assessmentId=${aid2}`));
  await expect(pendingButton(page, 1)).toBeVisible();
  await pendingLink(page, "Borrador EIPD · siete pasos");
  await pendingDialog(page)
    .getByRole("button", { name: "Abrir pendiente en este contexto", exact: true })
    .click();
  await expect(
    page
      .locator("[data-work-pane]:visible")
      .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Cancelar contexto 9B");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
  expect(errors).toEqual([]);
});

test("9B consulta fresca reubica EIPD bloqueada y recupera el pendiente al habilitarse", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Conservar al bloquear 9B");
  await mod(page, "Panel principal");
  determinations[aid] = {
    ...determinations[aid],
    revision: 2,
    eipd: { state: "no_corresponde", reason: "[FICTICIA] Cambio externo" },
  };
  await pendingLink(page, "Borrador EIPD · siete pasos");
  await expect(main(page).getByRole("region", { name: "Cambio de sección" })).toContainText(
    "No corresponde"
  );
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).not.toBeVisible();
  await expect(pendingButton(page, 1)).toBeVisible();
  determinations[aid] = {
    ...determinations[aid],
    revision: 3,
    eipd: { state: "corresponde", reason: "[FICTICIA] Rehabilitada" },
  };
  await pendingLink(page, "Borrador EIPD · siete pasos");
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Conservar al bloquear 9B");
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toBeVisible();
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("9B error y cancelación de validación lenta no cambian destino ni eliminan el borrador", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("[FICTICIA] Validación pendiente 9B");
  await mod(page, "Panel principal");
  const before = page.url();
  mode = "deny";
  await pendingLink(page, "Determinación de aplicabilidad");
  await expect(pendingDialog(page).getByRole("alert")).toContainText("Los borradores se conservan");
  expect(page.url()).toBe(before);
  mode = "hold";
  await pendingDialog(page)
    .getByRole("button", { name: "Ir a Determinación de aplicabilidad", exact: true })
    .click();
  await expect.poll(() => !!releaseValidation).toBe(true);
  await pendingDialog(page).getByRole("button", { name: "Cerrar pendientes", exact: true }).click();
  mode = "ok";
  releaseValidation?.();
  await expect(pendingDialog(page)).not.toBeVisible();
  expect(page.url()).toBe(before);
  await pendingLink(page, "Determinación de aplicabilidad");
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "[FICTICIA] Validación pendiente 9B"
  );
  expect(errors).toEqual([]);
});

test("9B recupera la creación de evaluación en su panel original sin crear otra", async ({
  page,
}) => {
  await legal(page);
  await section(page, "Actividad y evaluaciones");
  await page
    .locator("[data-work-pane]:visible")
    .getByLabel("Tratamiento del RAT", { exact: true })
    .selectOption(tid);
  // Con una evaluación ya guardada el formulario de creación está plegado.
  await page
    .locator("[data-work-pane]:visible")
    .getByRole("button", { name: "Crear otra evaluación", exact: true })
    .click();
  await page
    .locator('[data-work-pane]:visible textarea[aria-label="Fundamento"]:visible')
    .fill("[FICTICIA] Creación temporal 9B");
  await choose(page, aid2);
  await pendingLink(page, "Creación de evaluación (sin registrar)");
  await pendingDialog(page)
    .getByRole("button", { name: "Abrir pendiente en este contexto", exact: true })
    .click();
  await expect(
    page.locator('[data-work-pane]:visible textarea[aria-label="Fundamento"]:visible')
  ).toHaveValue("[FICTICIA] Creación temporal 9B");
  await expect(page).toHaveURL(new RegExp(`catalogo.*assessmentId=${aid}`));
  expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

for (const width of [320, 1280]) {
  test(`9B cabecera estable al alternar aviso y abrir pendiente con teclado a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await enable(page);
    const header = page.locator("header.prototype-top");
    const height = await header.evaluate((el) => el.getBoundingClientRect().height);
    const reason = main(page).getByLabel("Fundamento sobre EIPD", { exact: true });
    const original = await reason.inputValue();
    await reason.fill("[FICTICIA] Cabecera 9B");
    expect(await header.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
    await pendingTrigger(page).focus();
    await page.keyboard.press("Enter");
    await pendingDialog(page)
      .getByRole("button", { name: "Ir a Determinación de aplicabilidad", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect(pendingDialog(page)).not.toBeVisible();
    await expect(main(page)).toBeFocused();
    await reason.fill(original);
    await expect(pendingButton(page, 0)).toBeVisible();
    expect(await header.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
    expect(errors).toEqual([]);
  });
}

test("9B preparación temporal bloqueada se conserva y se recupera al habilitar infancia", async ({
  page,
}) => {
  mode = "9a-child";
  await legal(page);
  await main(page)
    .getByRole("radiogroup", { name: "¿Corresponde documentar infancia y adolescencia?" })
    .getByLabel(determinationText["corresponde"], { exact: true })
    .check();
  await main(page)
    .getByLabel("Fundamento sobre infancia y adolescencia", { exact: true })
    .fill("[FICTICIA] Infancia 9B");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await section(page, "Preparar nueva versión documental de infancia");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await main(page)
    .getByLabel("Nombre de la edición (texto libre)", { exact: true })
    .filter({ visible: true })
    .fill("[FICTICIA] Temporal 9B");
  await mod(page, "Panel principal");
  const enabled = structuredClone(determinations[aid]);
  determinations[aid] = {
    ...enabled,
    revision: 2,
    infancia: { state: "no_corresponde", reason: "[FICTICIA] Cambio externo" },
  };
  await pendingLink(page, "Preparación de nueva versión de infancia");
  await expect(main(page).getByRole("region", { name: "Cambio de sección" })).toContainText(
    "No corresponde"
  );
  await expect(pendingButton(page, 1)).toBeVisible();
  determinations[aid] = { ...enabled, revision: 3 };
  await pendingLink(page, "Preparación de nueva versión de infancia");
  await expect(
    main(page)
      .getByLabel("Nombre de la edición (texto libre)", { exact: true })
      .filter({ visible: true })
  ).toHaveValue("[FICTICIA] Temporal 9B");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("10A EIPD general explica guardado sin ofrecer actuaciones formales de infancia", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  const panel = main(page).getByRole("complementary", {
    name: "Acciones y requisitos: Borrador EIPD general · evaluación n.º 1",
    exact: true,
  });
  await expect(panel).toContainText("Editar y guardar borrador: Disponible.");
  await expect(panel).toContainText("Registrar revisión o decisión documental: Disponible.");
  await expect(panel).toContainText("en Versiones registradas");
  await expect(panel).not.toContainText("no está integrado");
  await expect(panel).toContainText("Confirmar o activar EIPD: Próximamente.");
  await expect(
    main(page).getByRole("button", { name: "Registrar revisión ficticia", exact: true })
  ).toHaveCount(0);
  const before = calls.filter((v) => v.method !== "GET").length;
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
    .fill("[FICTICIA] Capacidad 10A");
  await section(page, "Versiones registradas");
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(
    main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true })
  ).toHaveValue("[FICTICIA] Capacidad 10A");
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(before);
  expect(errors).toEqual([]);
});

for (const width of [320, 1280]) {
  test(`10A acciones de EIPD legibles sin desbordamiento a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await legal(page);
    await enable(page);
    await section(page, "Tratamiento y alcance de la EIPD");
    const panel = main(page).getByRole("complementary", {
      name: "Acciones y requisitos: Borrador EIPD general · evaluación n.º 1",
      exact: true,
    });
    await panel.scrollIntoViewIfNeeded();
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await capture(page, `10a-capacidades-${width}.png`);
    const stickyHeight = await page
      .locator("header.prototype-top")
      .evaluate((el) => el.getBoundingClientRect().height);
    await panel.evaluate(
      (el, height) => window.scrollBy(0, el.getBoundingClientRect().top - height - 8),
      stickyHeight
    );
    await capture(page, `10a-capacidades-inicio-${width}.png`);
    expect(errors).toEqual([]);
  });
}

test("12A historial realiza una sola validación por destino restaurado", async ({ page }) => {
  await legal(page);
  await section(page, "Base y fundamento");
  await main(page)
    .getByRole("textbox", { name: "Fundamento", exact: true })
    .fill("[FICTICIA] Historial 12A");
  // «Anterior» cambia de sección con una sola entrada de historial.
  await page
    .getByTestId("step-bar")
    .getByRole("button", { name: /^Anterior: / })
    .click();
  calls.length = 0;
  await page.goBack();
  await expect(main(page).getByRole("textbox", { name: "Fundamento", exact: true })).toHaveValue(
    "[FICTICIA] Historial 12A"
  );
  expect(calls.filter((v) => v.path === `/rat/treatments/${tid}`)).toHaveLength(1);
  expect(
    calls.filter((v) => v.path === `/licitud/treatments/${tid}/assessments/${aid}`)
  ).toHaveLength(1);
  calls.length = 0;
  await page.goForward();
  await expect(page).toHaveURL(/licitud\/aplicabilidad/);
  await expect
    .poll(
      () => calls.filter((v) => v.path === `/licitud/treatments/${tid}/assessments/${aid}`).length
    )
    .toBe(1);
  expect(calls.filter((v) => v.path === `/rat/treatments/${tid}`)).toHaveLength(1);
  expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

for (const width of [390, 1280]) {
  test(`M1/M2 las maquetas de Políticas y Evidencias abren en solo lectura a ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await legalEntry(page);
    const menu = async () => {
      const open = page.getByRole("button", { name: "Abrir menú", exact: true });
      if (await open.isVisible()) await open.click();
      return page.getByRole("navigation", { name: "Módulos del espacio de trabajo" });
    };
    // Políticas y referencias normativas
    await (
      await menu()
    )
      .getByRole("button", { name: "Políticas y referencias normativas · Maqueta", exact: true })
      .click();
    const policies = main(page).getByTestId("policies-preview");
    await expect(page.getByTestId("connected-destination")).toHaveText(
      "Políticas y referencias normativas › Referencias normativas"
    );
    await expect(policies.getByTestId("maqueta-ribbon")).toContainText("MAQUETA · no guarda datos");
    expect(page.url()).toContain("#/documentos/referencias");
    await policies.getByLabel("Buscar en fuentes y artículos").fill("delegado");
    await expect(
      policies.getByRole("region", { name: "Artículos que coinciden" }).getByRole("button", {
        name: /Art\. 50 · Delegado de protección de datos/,
      })
    ).toBeVisible();
    await policies.getByLabel("Buscar en fuentes y artículos").fill("");
    await policies.getByRole("button", { name: "Abrir fuente Decreto 662" }).click();
    const source = policies.getByRole("region", { name: "Fuente Decreto 662" });
    await expect(source).toContainText("Por verificar");
    await expect(source).not.toContainText("Vigente");
    await section(page, "Plantillas");
    await expect(policies.getByRole("heading", { name: "Plantillas" })).toBeVisible();
    await expect(policies.getByText("Borrador de trabajo; no es asesoría jurídica.")).toHaveCount(
      6
    );
    await capture(page, `m1-politicas-ref-${width}.png`);
    await section(page, "Mis políticas");
    await policies
      .getByRole("button", {
        name: "Abrir Procedimiento de ejercicio de derechos de titulares, versión 1",
      })
      .click();
    await policies.getByRole("tab", { name: "Revisión (1)" }).click();
    await expect(policies.getByText("Revisión n.º 1")).toBeVisible();
    await policies.getByRole("tab", { name: "Decisión de la organización (1)" }).click();
    await expect(policies.getByText("Decisión n.º 1")).toBeVisible();
    await expect(
      policies.getByRole("button", { name: /Guardar|Enviar a revisión|Exportar/ })
    ).toHaveCount(0);
    await section(page, "Historial y descargas");
    await expect(
      policies.getByRole("region", { name: "Fuentes citadas por tus políticas" })
    ).toContainText("Ley 21.719");
    // Carpeta de evidencias
    await (
      await menu()
    )
      .getByRole("button", { name: "Carpeta de evidencias · Maqueta", exact: true })
      .click();
    const evidence = main(page).getByTestId("evidence-preview");
    await expect(page.getByTestId("connected-destination")).toHaveText(
      "Carpeta de evidencias › Resumen"
    );
    await expect(evidence.getByTestId("maqueta-ribbon")).toBeVisible();
    await expect(evidence.getByRole("note")).toContainText("Esto no acredita cumplimiento");
    await section(page, "Evidencias");
    await expect(evidence.getByRole("status")).toHaveText("3 de 3 evidencias");
    await evidence.getByRole("button", { name: "Abrir evidencia EV1" }).click();
    await expect(evidence.getByRole("region", { name: "Ficha de la evidencia" })).toContainText(
      "SIMULADA-DESIGNACION-DELEGADO-001.pdf"
    );
    await section(page, "Bitácora e integridad");
    await expect(
      evidence.getByRole("table", { name: "Eventos de la bitácora" }).locator("tbody tr")
    ).toHaveCount(6);
    await section(page, "Paquetes de exportación");
    await expect(evidence.getByText("En la maqueta no hay paquetes generados")).toBeVisible();
    await capture(page, `m1-m2-maqueta-${width}.png`);
    expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
    expect(errors).toEqual([]);
  });
}
test("M1/M2 el panel principal ofrece las maquetas y deja la navegación del resto intacta", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  await page.getByRole("button", { name: "Panel principal", exact: true }).first().click();
  await main(page)
    .getByRole("button", { name: "Carpeta de evidencias Ver maqueta →", exact: true })
    .click();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Carpeta de evidencias › Resumen"
  );
  expect(errors).toEqual([]);
});

test("12A cambiar pasos EIPD no consulta ni escribe y Atrás conserva las notas", async ({
  page,
}) => {
  await legal(page);
  await enable(page);
  await section(page, "Describir riesgos");
  const note = main(page).getByLabel("Notas del borrador EIPD (opcional)", { exact: true });
  await note.fill("[FICTICIA] Conteo de solicitudes por paso 12A");
  calls.length = 0;
  await section(page, "Valorar riesgos");
  await expect(main(page).getByText("Paso 4 de 7 · EIPD", { exact: true })).toBeVisible();
  await section(page, "Medidas de mitigación");
  await expect(main(page).getByText("Paso 5 de 7 · EIPD", { exact: true })).toBeVisible();
  expect(calls).toEqual([]);
  await page.goBack();
  await expect(main(page).getByText("Paso 4 de 7 · EIPD", { exact: true })).toBeVisible();
  expect(calls.filter((v) => v.path === `/rat/treatments/${tid}`)).toHaveLength(1);
  expect(
    calls.filter((v) => v.path === `/licitud/treatments/${tid}/assessments/${aid}`)
  ).toHaveLength(1);
  await section(page, "Describir riesgos");
  await expect(note).toHaveValue("[FICTICIA] Conteo de solicitudes por paso 12A");
  expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

for (const failure of ["absent", "network", "provider", "api401", "api403", "api503"]) {
  test(`12B clasifica ${failure} y recupera consulta conservando borradores`, async ({ page }) => {
    if (failure === "absent") await page.setViewportSize({ width: 390, height: 844 });
    await legal(page);
    await enable(page);
    await section(page, "Describir riesgos");
    await main(page)
      .getByLabel("Notas del borrador EIPD (opcional)")
      .fill("[FICTICIA] Nota 12B conservada");
    await section(page, "Determinar aplicabilidad");
    await main(page)
      .getByLabel("Fundamento sobre EIPD", { exact: true })
      .fill("[FICTICIA] Determinación 12B pendiente");
    calls.length = 0;
    if (failure.startsWith("api"))
      mode =
        failure === "api401"
          ? "app-unauthorized"
          : failure === "api403"
            ? "app-forbidden"
            : "app-fail";
    else
      await page.evaluate((kind) => {
        (globalThis as any).__testSessionResult = {
          data: { session: null },
          error:
            kind === "absent"
              ? null
              : kind === "network"
                ? { name: "AuthRetryableFetchError", status: 0 }
                : { name: "AuthApiError", status: 503 },
        };
      }, failure);
    await main(page)
      .getByRole("button", { name: "Consultar última determinación guardada", exact: true })
      .click();
    const alert = formAlert(page);
    const auth = failure === "absent" || failure === "api401";
    await expect(alert).toContainText(
      auth
        ? "No hay una sesión válida"
        : failure === "network"
          ? "No se pudo conectar"
          : failure === "provider"
            ? "No se pudo comprobar la sesión"
            : failure === "api403"
              ? "sin permiso"
              : "PRUEBA determinación no disponible"
    );
    if (!auth) await expect(alert).not.toContainText("sesión expiró");
    const link = main(page).getByRole("link", {
      name: "Iniciar sesión en otra pestaña",
      exact: true,
    });
    if (auth) {
      await expect(link).toHaveAttribute("href", "/login");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(
        main(page).getByText("La pestaña nueva no recupera tus borradores pendientes.", {
          exact: false,
        })
      ).toBeVisible();
    } else await expect(link).not.toBeVisible();
    await openSavedRoute(page, "eipd");
    await expect(formAlert(page)).toBeVisible();
    await expect(main(page).getByLabel("Notas del borrador EIPD (opcional)")).not.toBeVisible();
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
    await capture(page, `12b-${failure}-error.png`);
    mode = "ok";
    await page.evaluate(() => {
      delete (globalThis as any).__testSessionResult;
    });
    if (failure.startsWith("api"))
      await main(page).getByRole("button", { name: "Reintentar consulta", exact: true }).click();
    else await page.getByRole("button", { name: "Reintentar apertura", exact: true }).click();
    await expect(formAlert(page)).not.toBeVisible();
    await expect(main(page).getByLabel("Notas del borrador EIPD (opcional)")).toHaveValue(
      "[FICTICIA] Nota 12B conservada"
    );
    await section(page, "Determinar aplicabilidad");
    await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
      "[FICTICIA] Determinación 12B pendiente"
    );
    await expect(
      main(page).getByText("Determinación guardada en el servidor.", { exact: true })
    ).not.toBeVisible();
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(errors).toEqual([]);
  });
}

for (const failure of ["absent", "network"]) {
  test(`12B cambio de contexto con ${failure} permite reintentar sin perder selección ni notas`, async ({
    page,
  }) => {
    await legal(page);
    const note = main(page).getByLabel("Fundamento sobre EIPD", { exact: true });
    await note.fill("[FICTICIA] Nota antes de consultar contextos 12B");
    calls.length = 0;
    await page.evaluate((kind) => {
      (globalThis as any).__testSessionResult = {
        data: { session: null },
        error: kind === "absent" ? null : { name: "AuthRetryableFetchError", status: 0 },
      };
    }, failure);
    await page.getByRole("button", { name: "Cambiar contexto", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Contexto de trabajo", exact: true });
    await expect(dialog.getByRole("alert")).toContainText(
      failure === "absent" ? "No hay una sesión válida" : "No se pudo conectar"
    );
    await expect(
      dialog.getByRole("button", { name: "Aplicar contexto", exact: true })
    ).toBeDisabled();
    await expect(
      dialog.getByText("No hay evaluaciones guardadas para este tratamiento.", { exact: false })
    ).not.toBeVisible();
    if (failure === "absent")
      await expect(
        dialog.getByRole("link", { name: "Iniciar sesión en otra pestaña", exact: true })
      ).toBeVisible();
    else
      await expect(
        dialog.getByRole("link", { name: "Iniciar sesión en otra pestaña", exact: true })
      ).not.toBeVisible();
    await page.evaluate(() => {
      delete (globalThis as any).__testSessionResult;
    });
    await dialog
      .getByRole("button", { name: "Reintentar consulta de contextos", exact: true })
      .click();
    await expect(dialog.getByRole("alert")).not.toBeVisible();
    await expect(dialog.getByLabel("Tratamiento del RAT", { exact: true })).toHaveValue(tid);
    await expect(dialog.getByLabel("Evaluación", { exact: true })).toHaveValue(aid);
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(note).toHaveValue("[FICTICIA] Nota antes de consultar contextos 12B");
    expect(calls.some((v) => v.method !== "GET")).toBe(false);
    expect(errors).toEqual([]);
  });
}

test("alcance mixto: ida y vuelta al RAT, comparación explícita y borradores conservados", async ({
  page,
}) => {
  mode = "scope-ok";
  await legal(page);
  await enable(page);
  await section(page, "Tratamiento y alcance de la EIPD");
  await main(page)
    .getByLabel("Notas del borrador EIPD (opcional)")
    .fill("PRUEBA conservar EIPD al revisar alcance");
  await section(page, "Determinar aplicabilidad");
  await main(page)
    .getByLabel("Fundamento sobre EIPD", { exact: true })
    .fill("PRUEBA fundamento pendiente");
  await section(page, "Alcance de la evaluación");
  const scope = main(page).getByRole("region", { name: "Revisar alcance asociado" });
  await scope.getByRole("button", { name: "Revisar titulares y edades en el RAT" }).click();
  await expect(page).toHaveURL(/rat\/titulares/);
  await main(page)
    .getByRole("button", { name: /Volver.*alcance/ })
    .click();
  await scope.getByRole("button", { name: "Consultar RAT actual para revisar alcance" }).click();
  await scope.getByLabel(/Hijos de clientes/).check();
  await scope.getByRole("button", { name: "Comparar alcance guardado y propuesto" }).click();
  await expect(scope.getByRole("region", { name: "Alcance guardado", exact: true })).toBeVisible();
  await expect(scope.getByRole("region", { name: "Alcance propuesto", exact: true })).toBeVisible();
  const fields = [
    "Código de categoría",
    "Categoría",
    "Incluye niños y niñas",
    "Incluye adolescentes",
    "Notas sobre los titulares y edades (opcional)",
  ];
  for (const name of ["Alcance guardado", "Alcance propuesto"]) {
    const labels = await scope
      .getByRole("region", { name, exact: true })
      .locator("dt")
      .allTextContents();
    const positions = fields.map((label) => labels.indexOf(label));
    expect(positions.every((pos) => pos >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  }

  await scope.getByLabel("Motivo del cambio de alcance").fill("PRUEBA incorporar hijos");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await scope.getByRole("button", { name: "Actualizar alcance de esta evaluación" }).click();
  await expect(scope.getByText(/Alcance actualizado en esta evaluación/)).toBeVisible();
  await scope
    .getByRole("button", { name: "Volver a determinar aplicabilidad en esta evaluación" })
    .click();
  await expect(main(page).getByLabel("Fundamento sobre EIPD", { exact: true })).toHaveValue(
    "PRUEBA fundamento pendiente"
  );
  await openSavedRoute(page, "eipd");
  // The stored determination is stale; the draft remains in its mounted work unit.
  await page.getByRole("button", { name: /Ver pendientes/ }).click();
  await expect(
    page.getByRole("dialog").getByText("Borrador EIPD · siete pasos", { exact: true })
  ).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar pendientes" }).click();
  await openSavedRoute(page, "aplicabilidad");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await page.getByTestId("step-save").click();
  await section(page, "Tratamiento y alcance de la EIPD");
  await expect(main(page).getByLabel("Notas del borrador EIPD (opcional)")).toHaveValue(
    "PRUEBA conservar EIPD al revisar alcance"
  );
  expect(calls.filter((c) => c.path.endsWith("/scope-review") && c.method === "POST")).toHaveLength(
    1
  );
  expect(calls.filter((c) => c.path.endsWith("/assessments") && c.method === "POST")).toHaveLength(
    0
  );
  expect(errors).toEqual([]);
});
test("alcance mixto: conflicto conserva propuesta y motivo sin guardar", async ({ page }) => {
  mode = "scope-conflict";
  await legal(page);
  await section(page, "Alcance de la evaluación");
  const scope = main(page).getByRole("region", { name: "Revisar alcance asociado" });
  await scope.getByRole("button", { name: "Consultar RAT actual para revisar alcance" }).click();
  await scope.getByLabel(/Hijos de clientes/).check();
  await scope.getByRole("button", { name: "Comparar alcance guardado y propuesto" }).click();
  await scope.getByLabel("Motivo del cambio de alcance").fill("PRUEBA motivo conservado");
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await scope.getByRole("button", { name: "Actualizar alcance de esta evaluación" }).click();
  await expect(scope.getByRole("alert")).toContainText("El RAT cambió");
  await expect(scope.getByLabel("Motivo del cambio de alcance")).toHaveValue(
    "PRUEBA motivo conservado"
  );
  await expect(scope.getByLabel(/Hijos de clientes/)).toBeChecked();
  expect(errors).toEqual([]);
});

test("2c-3 el menú lateral muestra la persona y su rol al pie", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await legalEntry(page);
  const account = page.getByTestId("rail-account");
  await expect(account).toBeVisible();
  await expect(account).toContainText("PP");
  await expect(account).toContainText("Persona de prueba");
  await expect(account).toContainText("Propietario");
  // Queda al pie de la ventana, no al final del contenido.
  const box = await account.boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(800 - 40);
  expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  // Solo informativo: no es un control ni muestra el identificador interno.
  await expect(account.getByRole("button")).toHaveCount(0);
  await expect(account).not.toContainText("10000000-0000");
  expect(errors).toEqual([]);
});
test("2c-3 con menú estrecho queda el círculo con iniciales y el menú móvil muestra el rol", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await legalEntry(page);
  const narrow = page.getByTestId("rail-account");
  await expect(narrow.getByText("PP", { exact: true })).toBeVisible();
  await expect(narrow).toHaveAttribute("title", "Persona de prueba · Propietario");
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Menú principal" });
  await expect(drawer.getByTestId("rail-account")).toContainText("Propietario");
  expect(errors).toEqual([]);
});
for (const width of [1280, 320]) {
  test(`usuario de sesión visible en organización y contexto sin perder pendientes a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mod(page, "Mi organización");
    const identity = main(page).getByRole("region", {
      name: "Usuario de esta sesión",
      exact: true,
    });
    await expect(identity.getByText("Persona de prueba", { exact: true })).toBeVisible();
    await expect(identity.getByText("persona.prueba@example.test", { exact: true })).toBeVisible();
    await expect(identity.getByText("Propietario", { exact: true })).toBeVisible();
    await main(page)
      .getByLabel("Nombre de la organización", { exact: true })
      .fill("[FICTICIA] Pendiente identidad");
    const writes = calls.filter((v) => v.method !== "GET").length;
    await page.getByRole("button", { name: "Ver contexto completo", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Contexto seleccionado", exact: true });
    const detailIdentity = dialog.getByRole("region", {
      name: "Usuario de esta sesión",
      exact: true,
    });
    await expect(
      detailIdentity.getByText("persona.prueba@example.test", { exact: true })
    ).toBeVisible();
    await expect(detailIdentity.getByText("Propietario", { exact: true })).toBeVisible();
    await detailIdentity.getByText("Identificador de la persona", { exact: true }).click();
    await expect(
      detailIdentity.getByText("10000000-0000-0000-0000-000000000099", { exact: true })
    ).toBeVisible();
    expect(await detailIdentity.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/cumpleia-session-context-${width}.png`, fullPage: true });
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Ver contexto completo", exact: true })
    ).toBeFocused();
    await expect(main(page).getByLabel("Nombre de la organización", { exact: true })).toHaveValue(
      "[FICTICIA] Pendiente identidad"
    );
    expect(calls.filter((v) => v.method !== "GET")).toHaveLength(writes);
    await page.screenshot({
      path: `/tmp/cumpleia-session-organization-${width}.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });
}

test("usuario editor ve su rol e identificador aunque no puede modificar organización", async ({
  page,
}) => {
  await visit(page, "", editorHarness.script);
  await mod(page, "Mi organización");
  const identity = main(page).getByRole("region", { name: "Usuario de esta sesión", exact: true });
  await expect(identity.getByText("Editor", { exact: true })).toBeVisible();
  await expect(main(page).getByLabel("Nombre de la organización", { exact: true })).toBeDisabled();
  await identity.getByText("Identificador de la persona", { exact: true }).click();
  await expect(
    identity.getByText("10000000-0000-0000-0000-000000000099", { exact: true })
  ).toBeVisible();
  await page.getByRole("button", { name: "Ver contexto completo", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contexto seleccionado", exact: true });
  await expect(dialog.getByText("Editor", { exact: true })).toBeVisible();
  expect(calls.filter((v) => v.method !== "GET")).toHaveLength(0);
});
test("el resumen no dibuja un marco vertical alrededor del contenido", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const region = main(page).getByRole("region", { name: "Resumen de la evaluación" });
  await expect(region).toHaveCSS("border-right-width", "0px");
});

test("una etapa no disponible explica en el área de trabajo y no deja la pantalla anterior", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  determinations[aid] = {
    ...applicability(aid),
    revision: 1,
    current: true,
    eipd: { state: "pendiente", reason: "[FICTICIA]" },
    infancia: { state: "pendiente", reason: "[FICTICIA]" },
  };
  await legal(page);
  await section(page, "Resumen de la evaluación");
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeVisible();
  await stageTab(page, "EIPD · Bloqueada").click();
  const panel = main(page).getByTestId("availability-panel");
  await expect(panel.getByRole("heading", { name: "EIPD · Bloqueada" })).toBeVisible();
  await expect(panel).toContainText("no hay nada que completar aquí y no se pierde ningún dato");
  await expect(
    main(page).getByRole("heading", { name: "Resumen de la evaluación", exact: true })
  ).toBeHidden();
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

test("desde una etapa bloqueada, volver a Preparar o al Resumen funciona al primer clic", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  determinations[aid] = {
    ...applicability(aid),
    revision: 1,
    current: true,
    eipd: { state: "pendiente", reason: "[FICTICIA]" },
    infancia: { state: "pendiente", reason: "[FICTICIA]" },
  };
  await legal(page);
  const panel = main(page).getByTestId("availability-panel");
  // Estando en la primera sección de «Preparar», su pestaña apunta a la ubicación actual.
  await section(page, "Actividad y evaluaciones");
  await stageTab(page, "EIPD · Bloqueada").click();
  await expect(panel).toBeVisible();
  await stageTab(page, "Preparar").click();
  await expect(panel).toHaveCount(0);
  await expect(stageTab(page, "Preparar")).toHaveAttribute("aria-current", "page");
  // Lo mismo con Infancia y adolescencia y con el Resumen como ubicación actual.
  await section(page, "Resumen de la evaluación");
  await stageTab(page, "Infancia y adolescencia · Bloqueada").click();
  await expect(panel).toBeVisible();
  await stageTab(page, "Resumen de la evaluación").click();
  await expect(panel).toHaveCount(0);
  await expect(stageTab(page, "Resumen de la evaluación")).toHaveAttribute("aria-current", "page");
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
});
test("R2 a 390 la cabecera es compacta y conserva el aviso de guardado", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await legalEntry(page);
  await section(page, "Resumen de la evaluación");
  const names = page.locator(".connected-context-names");
  const box = await names.boundingBox();
  expect(box?.height ?? 999).toBeLessThan(40);
  const badge = page.locator(".connected-evaluation-badge");
  await expect(badge).toBeVisible();
  // La etiqueta de estado no queda cortada con puntos suspensivos.
  expect(await badge.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // El aviso sigue en la página para lectores de pantalla.
  await expect(page.getByText("Guarda cada formulario antes de recargar.")).toHaveCount(1);
  const top = (await main(page).boundingBox())?.y ?? 999;
  // Local ~211 px, CI ~241 px (fuentes distintas); antes de R2 superaba los 300 px.
  expect(top).toBeLessThan(280);
});
test("vocabulario: expediente es la evaluación y «Versiones registradas» reemplaza a «Documentos guardados»", async ({
  page,
}) => {
  await legalEntry(page);
  await section(page, "Resumen de la evaluación");
  // La cabecera nombra el expediente completo: es la evaluación, no un documento.
  await expect(page.locator(".connected-evaluation-badge")).toContainText(
    /^Expediente · Evaluación n\.º \d+/
  );
  // El destino que lista las versiones de los tres documentos se llama «Versiones registradas».
  await section(page, "Versiones registradas");
  await expect(
    page.getByRole("navigation", { name: "Versiones registradas", exact: true })
  ).toBeVisible();
  await expect(page.getByText("Documentos guardados")).toHaveCount(0);
});
test("R3 Mi organización no repite el título en la miga y la ficha distingue etiqueta de dato", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await mod(page, "Mi organización");
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Mi organización › Datos de la organización"
  );
  const identity = main(page).getByRole("region", { name: "Usuario de esta sesión", exact: true });
  const label = await identity.getByText("Correo de acceso", { exact: true }).evaluate((el) => {
    const s = getComputedStyle(el);
    return { weight: Number(s.fontWeight), size: parseFloat(s.fontSize) };
  });
  const value = await identity
    .getByText("persona.prueba@example.test", { exact: true })
    .evaluate((el) => Number(getComputedStyle(el).fontWeight));
  expect(value).toBeGreaterThan(label.weight);
});

test("Mi organización tiene tres pestañas y Personas y roles muestra Cargo y Área", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  for (const name of [
    "Datos de la organización",
    "Personas y roles",
    "Facultades sobre los documentos",
  ]) {
    await section(page, name);
    await expect(page).toHaveURL(/#\/organizacion\//);
  }
  await section(page, "Personas y roles");
  const list = main(page).getByTestId("members-list");
  for (const name of ["Nombre", "Correo", "Cargo", "Área", "Rol"])
    await expect(list.getByRole("columnheader", { name, exact: true })).toBeVisible();
  await expect(list.locator("tbody").first()).toContainText("Gerenta general");
  await expect(list.locator("tbody").first()).toContainText("Dirección");
  expect(errors).toEqual([]);
});
test("Personas y roles: la propietaria edita Cargo y Área de otra persona y de sí misma", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const list = main(page).getByTestId("members-list");
  const row = list.locator("tbody").nth(1);
  await row
    .getByRole("button", { name: "Editar cargo y área de revisora.prueba@example.test" })
    .click();
  await row
    .getByRole("textbox", { name: "Cargo de revisora.prueba@example.test" })
    .fill("  Jefa de TI ");
  await row
    .getByRole("textbox", { name: "Área de revisora.prueba@example.test" })
    .fill("Tecnología");
  await row.getByRole("button", { name: "Guardar cargo y área" }).click();
  await expect(row).toContainText("Jefa de TI");
  await expect(row).toContainText("Tecnología");
  const patch = calls.find((c) => c.method === "PATCH" && c.path.endsWith("/details"));
  expect(patch?.path).toBe("/organizations/members/10000000-0000-0000-0000-000000000042/details");
  expect(String(patch?.body.job_title).trim()).toBe("Jefa de TI");
  expect(patch?.body.area).toBe("Tecnología");
  // El cambio queda en el historial con quién lo hizo y los valores anterior y nuevo.
  const history = main(page).getByTestId("member-history");
  await history.getByText("Historial de cambios de personas").click();
  // Con nombre: «Nombre (correo)»; sin nombre (la revisora no tiene), solo el correo.
  await expect(history).toContainText(
    "Persona de prueba (persona.prueba@example.test) cambió de revisora.prueba@example.test:"
  );
  await expect(history).toContainText("Cargo: (vacío) → «Jefa de TI»");
  await expect(history).toContainText("Área: (vacío) → «Tecnología»");
  // La propietaria también edita los suyos.
  const mine = list.locator("tbody").first();
  await expect(mine.getByRole("button", { name: /Editar cargo y área de/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});
for (const [label, harness] of [
  ["Lector", () => viewerHarness],
  ["Editor", () => editorHarness],
] as const) {
  test(`Personas y roles: ${label} ve el directorio sin correo ni acciones`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await visit(page, "", harness().script);
    await mod(page, "Mi organización");
    await section(page, "Personas y roles");
    const dir = main(page).getByTestId("members-directory");
    for (const name of ["Nombre", "Cargo", "Área", "Rol"])
      await expect(dir.getByRole("columnheader", { name, exact: true })).toBeVisible();
    await expect(dir.getByRole("columnheader", { name: "Correo" })).toHaveCount(0);
    await expect(dir).toContainText("Gerenta general");
    await expect(dir.getByRole("button")).toHaveCount(0);
    await expect(main(page).getByTestId("members-list")).toHaveCount(0);
    expect(calls.some((c) => c.path === "/organizations/members/directory")).toBe(true);
    expect(calls.some((c) => c.path === "/organizations/members")).toBe(false);
    expect(errors).toEqual([]);
  });
}
test("Facultades sobre los documentos: quien no administra ve nombres y no identificadores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  members[1].full_name = "Revisora de prueba";
  faculties = { "eipd:review": [grantOf(1, "grant")] };
  await visit(page, "", editorHarness.script);
  await legal(page);
  await section(page, "Resumen de la evaluación");
  const matrix = main(page).getByTestId("functions-matrix");
  await expect(matrix).toContainText("Revisora de prueba");
  await expect(matrix).not.toContainText("10000000-0000-0000-0000-000000000042");
  expect(calls.some((c) => c.path === "/organizations/members")).toBe(false);
  expect(errors).toEqual([]);
});

test("Personas y roles: cada persona edita su nombre y quien administra pone el nombre de otra", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  const people = main(page).getByRole("region", { name: "Personas y roles", exact: true });
  const mine = people.getByTestId("my-name");
  await mine.getByLabel("Mi nombre").fill("  Alicia   Prueba ");
  await mine.getByRole("button", { name: "Guardar mi nombre" }).click();
  await expect(mine.getByTestId("my-name-ok")).toContainText("Tu nombre se guardó.");
  const own = calls.find((c) => c.method === "PATCH" && c.path === "/me");
  expect(own?.body).toEqual({ full_name: "Alicia Prueba" });
  await expect(people.getByTestId("members-list").locator("tbody").first()).toContainText(
    "Alicia Prueba"
  );
  const row = people.getByTestId("members-list").locator("tbody").nth(1);
  await row
    .getByRole("button", { name: "Editar cargo y área de revisora.prueba@example.test" })
    .click();
  await row
    .getByRole("textbox", { name: "Nombre de revisora.prueba@example.test" })
    .fill("Rosa Díaz");
  await row.getByRole("button", { name: "Guardar cargo y área" }).click();
  await expect(row).toContainText("Rosa Díaz");
  const patch = calls.find((c) => c.method === "PATCH" && c.path.endsWith("/details"));
  expect(patch?.body.display_name).toBe("Rosa Díaz");
  // Sobre sí misma no se ofrece el nombre de la organización: se cambia en «Mi nombre».
  const first = people.getByTestId("members-list").locator("tbody").first();
  await first.getByRole("button", { name: /Editar cargo y área de/ }).click();
  await expect(first.getByRole("textbox", { name: /^Nombre de/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Personas y roles: quien solo consulta también edita su propio nombre", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await visit(page, "", viewerHarness.script);
  await mod(page, "Mi organización");
  await section(page, "Personas y roles");
  await expect(main(page).getByTestId("my-name")).toBeVisible();
  expect(calls.some((c) => c.path === "/organizations/members")).toBe(false);
});

const pendingTrigger = (page: Page) => page.getByRole("button", { name: /^Ver pendientes \(/ });
async function pendingLink(page: Page, label: string) {
  await pendingTrigger(page).click();
  await pendingDialog(page)
    .getByRole("button", { name: `Ir a ${label}`, exact: true })
    .click();
}

test("Autoevaluación para la organización carga la evaluación completa y cambia de etapa", async ({
  page,
}) => {
  await mod(page, "Autoevaluación");
  await expect(main(page).getByTestId("autoevaluacion-completa")).toBeVisible();
  await expect(main(page).getByText("[FICTICIA] Pregunta general 1")).toBeVisible();
  await expect(main(page).getByText("0 de 1")).toBeVisible();
  await section(page, "Etapa 2 · Definición de supuestos");
  await expect(main(page).getByText("[FICTICIA] Usa consentimiento")).toBeVisible();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Etapa 2 · Definición de supuestos"
  );
  await section(page, "Etapa 3 · Obligaciones condicionadas");
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Etapa 3 · Obligaciones condicionadas"
  );
  await section(page, "Etapa 4 · Complementarias");
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Etapa 4 · Complementarias"
  );
  await section(page, "Resultados de avance");
  await expect(main(page).getByTestId("resultados-avance")).toBeVisible();
  await section(page, "Brechas y plan");
  await expect(main(page).getByTestId("brechas-plan")).toBeVisible();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Brechas y plan"
  );
  await section(page, "Versiones registradas", true);
  await expect(main(page).getByTestId("versiones-registradas")).toBeVisible();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Versiones registradas"
  );
  expect(calls.filter((v) => v.path.startsWith("/diagnostico"))).toEqual([]);
  expect(calls.filter((v) => v.method !== "GET")).toEqual([]);
  expect(errors).toEqual([]);
});

test("Facultades sobre los documentos: el ámbito «Autoevaluación de la organización» reúne las facultades", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Mi organización");
  await section(page, "Facultades sobre los documentos");
  const block = main(page).getByRole("region", {
    name: "Facultades sobre los documentos",
    exact: true,
  });
  await expect(block.getByLabel("Ámbito")).toHaveValue("autoevaluacion");
  await expect(block.getByTestId("funciones-matriz")).toContainText(members[0].full_name ?? "");
  await expect(block.getByTestId("funciones-matriz")).toContainText("Vigente");
  await block.getByRole("button", { name: "Registro", exact: true }).click();
  await expect(block.getByTestId("funciones-registro")).toContainText("Otorgada");
  await expect(block.getByTestId("funciones-registro")).toContainText("Memo ficticio");
  await block.getByRole("button", { name: "Matriz", exact: true }).click();
  await expect(block.getByTestId("functions-choose")).toHaveCount(0);
  await block.getByText("Otorgar o revocar facultades").click();
  const rev = block.getByTestId("funciones-revision");
  await expect(block.getByText("marca arriba «Declaro que esta sesión")).toBeVisible();
  await expect(rev.getByLabel("Persona")).toHaveCount(0);
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await rev.getByLabel("Persona").selectOption(members[1].profile_id);
  await rev.getByLabel("Motivo").fill("[FICTICIA] Designación de prueba");
  await rev.getByLabel("Referencia (acta, correo o ID de documento)").fill("Acta ficticia");
  await rev.getByRole("button", { name: "Guardar función" }).click();
  await expect(rev.getByText("Función otorgada.")).toBeVisible();
  expect(
    calls.some(
      (c) => c.path === "/autoevaluacion/completa/funciones/revision" && c.method === "POST"
    )
  ).toBe(true);
  await block.getByLabel("Ámbito").selectOption("tratamiento");
  await expect(block.getByTestId("functions-choose")).toBeVisible();
  expect(errors).toEqual([]);
});

const dayFrom = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const gapDue = (id: string, offset: number, status = "pendiente", agreed = true) => ({
  question_id: id,
  section_id: "s1",
  article: "Art. 3",
  text: `[FICTICIA] Compromiso ${id}`,
  nature: "obligacion_legal",
  answer: "no",
  note: null,
  corrective_action: "Acción ficticia",
  base_risk: "alto",
  risk: "alto",
  recommended_due: dayFrom(offset),
  plan: {
    risk_adjusted: null,
    risk_reason: null,
    owner: "Gerencia General",
    agreed_due: agreed ? dayFrom(offset) : null,
    agreed_due_reason: null,
    status,
    status_reason: null,
    evidence_ref: null,
  },
});

test("Panel principal: Novedades y vencimientos clasifica los compromisos y lleva al plan", async ({
  page,
}) => {
  planGaps = [
    gapDue("g-vencido", -3),
    gapDue("g-hoy", 0),
    gapDue("g-semana", 5),
    gapDue("g-mes", 20),
    gapDue("g-lejos", 60),
    gapDue("g-hecha", -10, "hecha"),
    gapDue("g-recomendada", 2, "pendiente", false),
  ];
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Autoevaluación");
  await mod(page, "Panel principal");
  const panel = main(page).getByTestId("novedades-vencimientos");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("button", { name: "Todos (5)" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Vencidos (1)" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Hoy (1)" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Próximos 7 días (2)" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Entre 8 y 30 días (1)" })).toBeVisible();
  await expect(panel.getByTestId("novedad")).toHaveCount(5);
  await expect(panel).toContainText("1 compromisos más adelante");
  await expect(panel.getByTestId("novedad").first()).toContainText("Venció hace 3 días");
  await expect(panel).toContainText("(fecha recomendada)");
  await expect(panel).not.toContainText("g-hecha");
  await panel.getByRole("button", { name: "Vencidos (1)" }).click();
  await expect(panel.getByTestId("novedad")).toHaveCount(1);
  await expect(panel.getByTestId("novedad")).toContainText("g-vencido");
  await panel.getByRole("button", { name: "Abrir plan" }).click();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Autoevaluación › Brechas y plan"
  );
  await expect(page.getByTestId("brecha-g-vencido")).toHaveClass(/ring-blue-700/);
  await expect(page.getByTestId("brecha-g-vencido")).toBeInViewport();
  expect(errors).toEqual([]);
});
test("Panel principal: «Abrir plan» lleva a la brecha aunque la pantalla ya estuviera abierta y desplazada", async ({
  page,
}) => {
  planGaps = [
    gapDue("g-a", 40),
    gapDue("g-b", 50),
    gapDue("g-c", 55),
    gapDue("g-objetivo", 0),
    gapDue("g-d", 60),
    gapDue("g-e", 70),
    gapDue("g-f", 80),
    gapDue("g-g", 90),
  ];
  await page.setViewportSize({ width: 1280, height: 700 });
  await mod(page, "Autoevaluación");
  await section(page, "Brechas y plan");
  await expect(page.getByTestId("brecha-g-g")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await mod(page, "Panel principal");
  const panel = main(page).getByTestId("novedades-vencimientos");
  await panel.getByRole("button", { name: "Hoy (1)" }).click();
  await panel.getByRole("button", { name: "Abrir plan" }).click();
  const target = page.getByTestId("brecha-g-objetivo");
  await expect(target).toHaveClass(/ring-blue-700/);
  await expect(target).toBeInViewport();
  await expect
    .poll(async () => (await target.boundingBox())?.y ?? -1, { timeout: 3000 })
    .toBeLessThan(350);
  await expect(page.getByTestId("brecha-g-g")).not.toHaveClass(/ring-blue-700/);
  expect(errors).toEqual([]);
});
const ratAt = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
};
const ratActivity = (name: string, status: string, offset: number | null, id = tid) => ({
  ...detail,
  id,
  name,
  status,
  last_reviewed_at: offset === null ? null : ratAt(-60),
  next_review_at: offset === null ? null : ratAt(offset),
});

test("Panel principal: Novedades incluye la próxima revisión de las actividades del RAT", async ({
  page,
}) => {
  ratActivities = [
    ratActivity("[FICTICIA] Actividad vencida", "activo", -2, tid),
    ratActivity(
      "[FICTICIA] Actividad en borrador",
      "borrador",
      10,
      "00000000-0000-4000-8000-0000000000a1"
    ),
    ratActivity(
      "[FICTICIA] Actividad archivada",
      "archivado",
      3,
      "00000000-0000-4000-8000-0000000000a2"
    ),
    ratActivity(
      "[FICTICIA] Actividad sin fecha",
      "activo",
      null,
      "00000000-0000-4000-8000-0000000000a3"
    ),
    ratActivity(
      "[FICTICIA] Actividad lejana",
      "activo",
      90,
      "00000000-0000-4000-8000-0000000000a4"
    ),
  ];
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Autoevaluación");
  await mod(page, "Panel principal");
  const panel = main(page).getByTestId("novedades-vencimientos");
  await expect(panel).toContainText("revisiones de actividades del RAT");
  await expect(panel.getByRole("button", { name: "Todos (2)" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Vencidos (1)" })).toBeVisible();
  await expect(panel.getByTestId("novedad")).toHaveCount(2);
  const first = panel.getByTestId("novedad").first();
  await expect(first).toContainText("Venció hace 2 días");
  await expect(first).toContainText("Revisar la actividad «[FICTICIA] Actividad vencida» del RAT");
  await expect(first).toContainText("Activa · Última revisión:");
  await expect(panel).toContainText("Actividad en borrador");
  await expect(panel).not.toContainText("Actividad archivada");
  await expect(panel).not.toContainText("Actividad sin fecha");
  await expect(panel).not.toContainText("Actividad lejana");
  await expect(panel).toContainText("1 compromisos más adelante");
  await panel.getByRole("button", { name: "Vencidos (1)" }).click();
  await panel.getByRole("button", { name: "Abrir actividad" }).click();
  await expect(page.getByLabel("Próxima revisión")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Panel principal: Novedades incluye la próxima revisión de las bases de licitud", async ({
  page,
}) => {
  const item = (offset: number, purpose: string, assessment = aid) => ({
    series_id: `b0000000-0000-0000-0000-${String(Math.abs(offset) + 100).padStart(12, "0")}`,
    treatment_id: tid,
    treatment_name: "[FICTICIA] Actividad mixta",
    treatment_status: "activo",
    purpose_text: purpose,
    next_review_at: dayFrom(offset),
    assessment_id: assessment,
    assessment_version: 2,
    assessment_status: "confirmado",
  });
  baseReviewList = [
    item(-1, "[FICTICIA] Finalidad vencida"),
    item(6, "[FICTICIA] Finalidad próxima"),
    item(90, "[FICTICIA] Finalidad lejana"),
  ];
  await page.setViewportSize({ width: 1280, height: 900 });
  await mod(page, "Autoevaluación");
  await mod(page, "Panel principal");
  const panel = main(page).getByTestId("novedades-vencimientos");
  await expect(panel).toContainText("bases de licitud");
  await expect(panel.getByRole("button", { name: "Todos (2)" })).toBeVisible();
  await expect(panel.getByTestId("novedad")).toHaveCount(2);
  const first = panel.getByTestId("novedad").first();
  await expect(first).toContainText("Venció ayer");
  await expect(first).toContainText("Revisar la base de licitud de «[FICTICIA] Actividad mixta»");
  await expect(first).toContainText("Finalidad: [FICTICIA] Finalidad vencida");
  await expect(panel).not.toContainText("Finalidad lejana");
  await panel.getByRole("button", { name: "Vencidos (1)" }).click();
  await panel.getByRole("button", { name: "Abrir base de licitud" }).click();
  await expect(page.getByTestId("connected-destination")).toHaveText(
    "Bases de licitud › Resumen de la evaluación"
  );
  await expect(page.getByTestId("proxima-revision-base")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Resumen de la evaluación: fija y quita la próxima revisión de la base de licitud", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await legalEntry(page);
  const box = main(page).getByTestId("proxima-revision-base");
  await expect(box).toContainText("Próxima revisión de la base de licitud");
  await expect(box).toContainText("[FICTICIA] Finalidad de prueba");
  await expect(box.getByRole("button", { name: "Guardar fecha" })).toBeDisabled();
  await expect(box.getByRole("button", { name: "Quitar fecha" })).toHaveCount(0);
  await box.getByLabel("Próxima revisión").fill("2027-06-30");
  await box.getByRole("button", { name: "Guardar fecha" }).click();
  await expect(box.getByText("Fecha guardada.")).toBeVisible();
  await expect(box.getByTestId("proxima-revision-autoria")).toContainText(
    "Fijada por Juan Vergara - Admin el 29-12-2026."
  );
  expect(
    calls.some(
      (c) =>
        c.method === "PUT" &&
        c.path === `/licitud/treatments/${tid}/assessments/${aid}/next-review` &&
        c.body?.next_review_at === "2027-06-30" &&
        c.org === org
    )
  ).toBe(true);
  await box.getByRole("button", { name: "Quitar fecha" }).click();
  await expect(box.getByText("Fecha eliminada.")).toBeVisible();
  await expect(box.getByLabel("Próxima revisión")).toHaveValue("");
  expect(errors).toEqual([]);
});
test("Panel principal: sin compromisos pendientes lo dice con claridad", async ({ page }) => {
  planGaps = [];
  await mod(page, "Autoevaluación");
  await mod(page, "Panel principal");
  const panel = main(page).getByTestId("novedades-vencimientos");
  await expect(panel.getByTestId("novedades-vacio")).toContainText(
    "No hay compromisos vencidos ni que venzan en los próximos 30 días."
  );
  expect(errors).toEqual([]);
});
