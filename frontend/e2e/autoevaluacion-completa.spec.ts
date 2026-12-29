import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import { browserBundle } from "./helpers/browser-bundle";
import { buildAssessmentReportHtml } from "../lib/autoevaluacion/informe-html";
import type { CompleteResults } from "../lib/api/autoevaluacion-completa";

let script: string;

test.beforeAll(async () => {
  const component = path.resolve("components/autoevaluacion/CompletaWorkspace.tsx");
  script = await browserBundle(`
    import React, {useState} from "react";
    import {createRoot} from "react-dom/client";
    import {ApiError} from ${JSON.stringify(path.resolve("lib/api/client.ts"))};
    import {CompletaWorkspace} from ${JSON.stringify(component)};
    import {FictionDeclarationProvider, FictionRibbonCheckbox} from ${JSON.stringify(path.resolve("components/navigation/FictionDeclaration.tsx"))};
    const q = (id, nature, flag, text) => ({id, article:"Art. 3", text, nature, applies_if:flag,
      evidence:"Evidencia de " + id, corrective_action:"Acción de " + id, interpretive_note:"",
      base_risk: ["g1","c1","c3"].includes(id) ? "alto" : "medio",
      criterion: id === "g2" ? null : (["g1","c1","c3"].includes(id) ? "A1" : "M3"),
      criterion_name: id === "g2" ? null : (["g1","c1","c3"].includes(id) ? "Sustento del tratamiento" : "Complemento de otra obligación")});
    const catalog = {
      catalog_version:"1.1.0-prototipo-dos-etapas", catalog_status:"borrador_para_revision_juridica",
      legal_caveat:"Catálogo en borrador para revisión jurídica.",
      help_disclaimer:"Ayuda orientativa. No es asesoría legal ni compromete la validez jurídica de tu respuesta.",
      flags:[{code:"consent",label:"Usa consentimiento"},{code:"processors",label:"Encarga tratamiento a tercero"},{code:"health",label:"Datos de salud"}],
      sections:[
        {id:"s1", title:"Principios", articles:"Arts. 3 y 4", questions:[
          {...q("g1","obligacion_legal","all","¿Informas para qué usas los datos?"),
            help:{meaning:"Consulta si avisas el fin de uso.", examples:["Un aviso en el formulario web."], partial:"Avisas solo en algunos canales."}},
          q("g2","obligacion_legal","all","¿Conservas los datos solo el tiempo necesario?")]},
        {id:"s2", title:"Condicionadas", articles:"Art. 12", questions:[
          q("c1","obligacion_condicionada","consent","¿Puedes probar el consentimiento?"),
          q("c2","obligacion_condicionada","consent","¿Puedes revocar el consentimiento?"),
          q("c3","obligacion_condicionada","processors","¿Hay contrato con el encargado?")]},
        {id:"s3", title:"Buenas prácticas", articles:"Art. 51", questions:[
          q("k1","buena_practica","voluntary","¿Tienes un programa de mejora continua?"),
          q("k2","compromiso_voluntario","voluntary","¿Te comprometes a publicar tu política?")]},
      ],
    };
    const state = {
      scope: {}, answers: [], calls: [], free: Number(window.__free ?? 0), fail: null,
      overrides: {}, plans: {}, versions: [], conflictOnce: false, hashSalt: 0,
      auth: {revision: [], decision: []}, reviews: {}, decisions: {},
      can: {review: true, decide: true, manage: true}, incomplete: false,
    };
    const BASE_RISK = {g1:"alto", g2:"medio", c1:"alto", c2:"medio", c3:"alto"};
    const DUE = {alto:"2027-10-14", medio:"2027-11-14", bajo:"2027-12-14"};
    window.demo = state;
    const idx = (list, total) => {
      const c = (v) => list.filter(x => x === v).length;
      const yes=c("yes"), partial=c("partial"), no=c("no"), na=c("na"), base=yes+partial+no;
      return {total, answered:list.length, yes, partial, no, na,
        value: base ? Math.round(((yes+0.5*partial)/base)*1000)/10 : null, provisional: list.length < total};
    };
    const status = (flag) => state.scope[flag]?.status ?? "pendiente";
    const evaluation = () => {
      const excluded = (id) => state.overrides[id]?.status === "no_aplicable";
      const generalIds = ["g1","g2"].filter(id => !excluded(id));
      const conditional = [["c1","consent"],["c2","consent"],["c3","processors"]];
      const applicable = conditional.filter(([, f]) => status(f) === "aplicable");
      const ans = (id) => state.answers.find(a => a.question_id === id)?.answer;
      return {
        id: state.answers.length || Object.keys(state.scope).length ? "e1" : null,
        catalog_version: catalog.catalog_version,
        scope: catalog.flags.map(f => ({flag_code:f.code, status: status(f.code),
          rationale: state.scope[f.code]?.rationale ?? null, source: state.scope[f.code]?.source ?? null,
          decided_at: state.scope[f.code] ? "2026-12-27T12:00:00Z" : null})),
        answers: state.answers.slice(),
        question_overrides: Object.entries(state.overrides).map(([question_id, o]) => ({question_id, status:o.status, rationale:o.rationale, decided_at:"2026-12-27T12:00:00Z"})),
        progress: {
          general: idx(generalIds.map(ans).filter(Boolean), generalIds.length),
          conditional: {...idx(applicable.map(([id]) => ans(id)).filter(Boolean), applicable.length),
            catalog_total: 3,
            pending_questions: conditional.filter(([, f]) => status(f) === "pendiente").length,
            not_applicable_questions: conditional.filter(([, f]) => status(f) === "no_aplicable").length},
          complementary: {total: 2, answered: ["k1","k2"].filter(ans).length},
          scope_pending_flags: catalog.flags.filter(f => status(f.code) === "pendiente").length,
          scope_total_flags: 3,
        },
        free_answers_available: state.free,
      };
    };
    const maybeFail = () => {
      if (state.fail === "402") throw new ApiError(402, "La organización requiere una suscripción activa");
    };
    const results = () => {
      const ans = (id) => state.answers.find(a => a.question_id === id);
      const names = {g1:"¿Informas para qué usas los datos?", g2:"¿Conservas los datos solo el tiempo necesario?",
        c1:"¿Puedes probar el consentimiento?", c2:"¿Puedes revocar el consentimiento?", c3:"¿Hay contrato con el encargado?"};
      const flagOf = {c1:"consent", c2:"consent", c3:"processors"};
      const gaps = Object.keys(BASE_RISK).filter(id => {
        const o = state.overrides[id]?.status;
        if (o === "no_aplicable") return false;
        if (id.startsWith("c") && o !== "aplicable" && status(flagOf[id]) !== "aplicable") return false;
        return ["no","partial"].includes(ans(id)?.answer);
      }).map(id => {
        const plan = state.plans[id];
        const risk = plan?.risk_adjusted ?? BASE_RISK[id];
        return {question_id:id, section_id:"s1", article:"Art. 3", text:names[id], nature:id.startsWith("g") ? "obligacion_legal" : "obligacion_condicionada",
          answer: ans(id).answer, note: ans(id).note, last_change: ans(id).last_change ?? null, corrective_action:"Acción de " + id,
          base_risk: BASE_RISK[id], criterion: BASE_RISK[id] === "alto" ? "A1" : null,
          criterion_name: BASE_RISK[id] === "alto" ? "Sustento del tratamiento" : null,
          risk, recommended_due: DUE[risk], plan: plan ?? null};
      }).sort((a, b) => ["alto","medio","bajo"].indexOf(a.risk) - ["alto","medio","bajo"].indexOf(b.risk));
      const opportunities = ["k1","k2"].filter(id => ["no","partial"].includes(ans(id)?.answer)).map(id => ({
        question_id:id, article:"Art. 51", text: id === "k1" ? "¿Tienes un programa de mejora continua?" : "¿Te comprometes a publicar tu política?",
        nature: id === "k1" ? "buena_practica" : "compromiso_voluntario", answer: ans(id).answer, note:null, last_change: ans(id).last_change ?? null, corrective_action:"Acción de " + id}));
      const by = {alto:0, medio:0, bajo:0}; gaps.forEach(g => by[g.risk]++);
      return {catalog_version: catalog.catalog_version, legal_caveat: catalog.legal_caveat, assessment_date:"2026-12-27",
        effective_date:"2027-10-15", before_effective:true,
        summary:{gaps_total:gaps.length, gaps_by_risk:by, opportunities_total:opportunities.length,
          unanswered_applicable_questions:0, pending_questions:0,
          pending_flags: catalog.flags.filter(f => status(f.code) === "pendiente").length,
          declared_compliant_pending_check: state.answers.filter(a => a.answer === "yes").length},
        gaps, opportunities};
    };
    const api = {
      getCatalog: async () => catalog,
      getEvaluation: async () => evaluation(),
      putScope: async (flag, body) => {
        state.calls.push({kind:"scope", flag, body}); maybeFail();
        state.scope[flag] = body;
        return evaluation();
      },
      putAnswer: async (qid, body) => {
        state.calls.push({kind:"answer", qid, body}); maybeFail();
        state.answers = [...state.answers.filter(x => x.question_id !== qid),
          {question_id:qid, answer:body.answer, note:body.note, answered_at:"2026-12-27T12:00:00Z",
            last_change: body.change_reason ? {at:"2026-12-27T15:00:00Z", by:"Pepito Dahm", reason:body.change_reason}
              : state.answers.find(x => x.question_id === qid)?.last_change ?? null}];
        return evaluation();
      },
      putOverride: async (qid, body) => {
        state.calls.push({kind:"override", qid, body}); maybeFail();
        state.overrides[qid] = body;
        return evaluation();
      },
      getResults: async () => results(),
      putPlan: async (qid, body) => {
        state.calls.push({kind:"plan", qid, body}); maybeFail();
        state.plans[qid] = body;
        return results();
      },
      listVersions: async () => state.versions.map(({bundle, request_id, source_hash, ...rest}) => {
        const rv = state.reviews[rest.id] ?? [], dc = state.decisions[rest.id] ?? [];
        const brief = (x) => x ? {outcome: x.outcome, at: x.created_at, by: x.created_by_name} : null;
        return {...rest, review: brief(rv[rv.length - 1]), decision: brief(dc[dc.length - 1])};
      }),
      listMembers: async () => [
        {profile_id:"p-rev", full_name:"Luis Cordero", role:"editor", job_title:null, area:null},
        {profile_id:"p-dec", full_name:"Juan Vergara", role:"admin", job_title:null, area:null},
        {profile_id:"p-view", full_name:"Anita Peréz", role:"viewer", job_title:null, area:null},
      ],
      authorities: async (kind) => state.auth[kind],
      grantAuthority: async (kind, body) => {
        state.calls.push({kind:"grant-" + kind, body});
        const names = {"p-rev":"Luis Cordero", "p-dec":"Juan Vergara"};
        const event = {id:"a" + (state.auth[kind].length + 1), subject_id: body.subject_id, subject_id_name: names[body.subject_id] ?? null,
          created_by_name:"Juan Vergara", created_at:"2026-12-28T10:00:00Z", sequence: body.expected_sequence + 1, action: body.action,
          expires_at: body.expires_at ?? null, reason: body.reason, reference: body.reference, compatibility_reason: body.compatibility_reason ?? null};
        state.auth[kind].push(event);
        return event;
      },
      reviewState: async (vid) => {
        const list = state.reviews[vid] ?? [];
        return {version_id: vid, reviews: list, authority_id: "auth-r", blocked_reason: state.can.review ? null : "Se requiere una función de revisión vigente",
          can_review: state.can.review, favorable_blocked_reason: state.incomplete ? "La versión está incompleta: quedan supuestos o preguntas aplicables sin responder" : null,
          may_manage: state.can.manage};
      },
      registerReview: async (vid, body) => {
        state.calls.push({kind:"review", vid, body});
        const list = state.reviews[vid] ?? (state.reviews[vid] = []);
        const entry = {id:"r" + (list.length + 1), sequence: list.length + 1, outcome: body.outcome, reason: body.reason, reference: body.reference,
          created_at:"2026-12-28T11:00:00Z", created_by_name:"Luis Cordero"};
        list.push(entry);
        return entry;
      },
      decisionState: async (vid) => {
        const list = state.decisions[vid] ?? [], rv = state.reviews[vid] ?? [];
        const lastRv = rv[rv.length - 1];
        const accept = !state.can.decide ? "Se requiere una función de decisión vigente"
          : !lastRv || lastRv.outcome !== "favorable" ? "La última revisión de esta versión debe ser Favorable" : null;
        return {version_id: vid, decisions: list, latest_review_id: lastRv?.id ?? null, authority_id: "auth-d",
          blocked_reason: state.can.decide ? null : "Se requiere una función de decisión vigente", can_decide: state.can.decide,
          acceptance_blocked_reason: accept, can_accept: accept === null, may_manage: state.can.manage};
      },
      registerDecision: async (vid, body) => {
        state.calls.push({kind:"decision", vid, body});
        const list = state.decisions[vid] ?? (state.decisions[vid] = []);
        const entry = {id:"d" + (list.length + 1), sequence: list.length + 1, outcome: body.outcome, reason: body.reason, reference: body.reference,
          created_at:"2026-12-28T12:00:00Z", created_by_name:"Juan Vergara"};
        list.push(entry);
        return entry;
      },
      previewVersion: async () => {
        const r = await results();
        return {can_register: state.answers.length > 0, source_hash: "src-" + JSON.stringify([state.answers, state.plans]).length + "-" + state.hashSalt,
          latest_version: state.versions.length,
          bundle: {catalog_version: r.catalog_version, rules: {effective_date: r.effective_date, assessment_date: r.assessment_date, before_effective: r.before_effective, company_size: null},
            results: {legal_caveat: r.legal_caveat, summary: r.summary, gaps: r.gaps, opportunities: r.opportunities}}};
      },
      registerVersion: async (body) => {
        state.calls.push({kind:"register", body});
        if (state.conflictOnce) { state.conflictOnce = false; state.hashSalt += 1; throw Object.assign(new Error("La evaluación cambió"), {status: 409}); }
        const r = await results();
        const version = state.versions.length + 1;
        const detail = {id: "v" + version, version, created_at: "2026-12-28T10:00:00Z", note: body.note, bundle_hash: "SERVERHASH" + version,
          gaps_total: r.summary.gaps_total, gaps_by_risk: r.summary.gaps_by_risk, opportunities_total: r.summary.opportunities_total,
          assessment_date: r.assessment_date, registered_by: "Juan Vergara", request_id: body.request_id, source_hash: body.expected_source_hash,
          bundle: {catalog_version: r.catalog_version, version, rules: {effective_date: r.effective_date, assessment_date: r.assessment_date, before_effective: r.before_effective, company_size: null},
            results: {legal_caveat: r.legal_caveat, summary: r.summary, gaps: r.gaps, opportunities: r.opportunities}}};
        state.versions.push(detail);
        return detail;
      },
      getVersion: async (id) => state.versions.find(v => v.id === id),
      importEssential: async () => {
        state.calls.push({kind:"import"});
        state.answers = [{question_id:"g1", answer:"yes", note:null, answered_at:"2026-12-27T12:00:00Z"}];
        const imported = state.free; state.free = 0;
        return {imported, evaluation: evaluation()};
      },
    };
    function Harness() {
      const [section, setSection] = useState("generales");
      const workspace = React.createElement(CompletaWorkspace, {api, section, readOnly: !!window.__readOnly, organizationName: window.__org ?? null, onSection: setSection});
      return window.__fiction
        ? React.createElement(FictionDeclarationProvider, null, React.createElement(FictionRibbonCheckbox), workspace)
        : workspace;
    }
    createRoot(document.getElementById("root")).render(React.createElement(Harness));
  `);
});

async function open(
  page: Page,
  options: { free?: number; readOnly?: boolean; fiction?: boolean } = {}
) {
  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({
    content: `window.__free = ${options.free ?? 0}; window.__readOnly = ${!!options.readOnly}; window.__fiction = ${!!options.fiction};`,
  });
  await page.addScriptTag({ content: script });
}

const calls = (page: Page) =>
  page.evaluate(() => (window as unknown as { demo: { calls: unknown[] } }).demo.calls);

test("Etapa 1 muestra solo las generales con evidencia esperada y avance", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: "Autoevaluación", exact: true })).toBeVisible();
  await expect(page.getByText("0 de 2")).toBeVisible();
  await expect(page.getByText("¿Informas para qué usas los datos?")).toBeVisible();
  await expect(page.getByText("¿Puedes probar el consentimiento?")).toHaveCount(0);
  const card = page.getByTestId("pregunta-g1");
  await card.getByText("Evidencia esperada y acción sugerida").click();
  await expect(card.getByText("Evidencia de g1")).toBeVisible();
  await expect(card.getByText("Acción de g1")).toBeVisible();
  await card.getByText("¿Qué significa?").click();
  await expect(card.getByText("compromete la validez jurídica", { exact: false })).toBeVisible();
});

test("cada pregunta muestra su riesgo base y criterio, con el aviso de que no es una infracción", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByTestId("riesgo-g1")).toContainText("Riesgo base: Alto");
  await expect(page.getByTestId("riesgo-g1")).toContainText("A1 · Sustento del tratamiento");
  // Sin criterio redactado se muestra solo el riesgo base.
  await expect(page.getByTestId("riesgo-g2")).toContainText("Riesgo base: Medio");
  await expect(page.getByTestId("riesgo-g2")).not.toContainText("·");
  await expect(page.getByTestId("aviso-riesgo-base")).toContainText(
    "No indica que exista una infracción"
  );
  // Orden: el título lleva el código de la sección y cada pregunta su número.
  await expect(page.getByRole("heading", { name: "s1 · Principios" })).toBeVisible();
  await expect(page.getByTestId("pregunta-g1")).toContainText("g1 · Art. 3");
});

test("responder guarda al instante y actualiza el porcentaje de avance", async ({ page }) => {
  await open(page);
  await page.getByTestId("pregunta-g1").getByLabel("Sí").check();
  await expect(page.getByText("1 de 2")).toBeVisible();
  await expect(page.getByText("Avance: 50 %")).toBeVisible();
  await expect(page.getByText("100,0 %", { exact: false })).toHaveCount(0);
  await expect(page.getByText("no una medida de cumplimiento", { exact: false })).toBeVisible();
  expect(await calls(page)).toEqual([
    { kind: "answer", qid: "g1", body: { answer: "yes", note: null } },
  ]);
});

test("la nota se guarda al salir del campo y solo si cambió", async ({ page }) => {
  await open(page);
  const card = page.getByTestId("pregunta-g2");
  await expect(card.getByLabel("Nota (opcional)")).toBeDisabled();
  await card.getByLabel("Parcial").check();
  await card.getByLabel("Nota (opcional)").fill("  Falta formalizar  ");
  await card.getByLabel("Nota (opcional)").blur();
  await expect(card.getByText("Guardado")).toBeVisible();
  await card.getByLabel("Nota (opcional)").focus();
  await card.getByLabel("Nota (opcional)").blur();
  expect(await calls(page)).toEqual([
    { kind: "answer", qid: "g2", body: { answer: "partial", note: null } },
    { kind: "answer", qid: "g2", body: { answer: "partial", note: "Falta formalizar" } },
  ]);
});

test("ofrece traer las respuestas de la prueba gratuita una sola vez", async ({ page }) => {
  await open(page, { free: 3 });
  await expect(page.getByText("Tienes 3 respuestas guardadas.", { exact: false })).toBeVisible();
  await expect(
    page.getByText("Tu autoevaluación gratuita no cambia.", { exact: false })
  ).toBeVisible();
  await page.getByRole("button", { name: "Traer mis respuestas" }).click();
  await expect(
    page.getByText("Se trajeron 3 respuestas de tu autoevaluación gratuita.")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Traer mis respuestas" })).toHaveCount(0);
  await expect(page.getByText("1 de 2")).toBeVisible();
  expect(await calls(page)).toEqual([{ kind: "import" }]);
});

test("sin respuestas gratuitas no aparece el botón de traer", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("button", { name: "Traer mis respuestas" })).toHaveCount(0);
});

test("Etapa 2: aplicable y pendiente guardan al instante", async ({ page }) => {
  await open(page);
  await page
    .getByRole("button", { name: "Continuar a la Etapa 2: definición de supuestos" })
    .click();
  await expect(page.getByText("0 de 3")).toBeVisible();
  await expect(page.getByText("supuestos definidos (3 pendientes)")).toBeVisible();
  const consent = page.getByTestId("supuesto-consent");
  await expect(consent.getByText("Afecta a 2 preguntas.")).toBeVisible();
  await consent.getByLabel("Aplicable", { exact: true }).check();
  await expect(consent.getByText("Guardado")).toBeVisible();
  await expect(
    page.getByText("2 aplicables, 1 pendientes de determinar y 0 no aplicables.", { exact: false })
  ).toBeVisible();
  expect(await calls(page)).toEqual([
    {
      kind: "scope",
      flag: "consent",
      body: { status: "aplicable", rationale: null, source: null },
    },
  ]);
});

test("Etapa 2: cambiar una decisión ya guardada exige motivo, sin largo mínimo", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  const consent = page.getByTestId("supuesto-consent");
  await consent.getByLabel("Aplicable", { exact: true }).click();
  await expect(consent.getByText("Guardado")).toBeVisible();
  await consent.getByLabel("Pendiente de determinar").click();
  // Cambio sin guardar: no se llama a la API y no se muestra «Guardado».
  await expect(
    consent.getByText("Sin guardar: cambiar una decisión ya guardada exige un motivo.")
  ).toBeVisible();
  await expect(consent.getByText("Guardado")).toHaveCount(0);
  await expect(consent.getByLabel("Respaldo (obligatorio)", { exact: false })).toHaveCount(0);
  const save = consent.getByRole("button", { name: "Guardar decisión" });
  await expect(save).toBeDisabled();
  await consent.getByLabel("Motivo del cambio (obligatorio)").fill("Me equivoqué");
  await expect(save).toBeEnabled();
  await save.click();
  await expect(consent.getByText("Guardado")).toBeVisible();
  await expect(consent.getByText("Sin guardar")).toHaveCount(0);
  expect(await calls(page)).toEqual([
    {
      kind: "scope",
      flag: "consent",
      body: { status: "aplicable", rationale: null, source: null },
    },
    {
      kind: "scope",
      flag: "consent",
      body: { status: "pendiente", rationale: "Me equivoqué", source: null },
    },
  ]);
});

test("Etapa 2: volver a la opción guardada descarta el cambio sin pedir motivo", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  const consent = page.getByTestId("supuesto-consent");
  await consent.getByLabel("Aplicable", { exact: true }).click();
  await expect(consent.getByText("Guardado")).toBeVisible();
  await consent.getByLabel("No aplicable").click();
  await expect(consent.getByLabel("Motivo del cambio (obligatorio)")).toBeVisible();
  await consent.getByLabel("Aplicable", { exact: true }).click();
  await expect(consent.getByLabel("Motivo del cambio (obligatorio)")).toHaveCount(0);
  expect((await calls(page)).length).toBe(1);
});

test("Etapa 2: «No aplicable» exige solo el motivo antes de guardar", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  const consent = page.getByTestId("supuesto-consent");
  await consent.getByLabel("No aplicable").check();
  await expect(
    consent.getByText("Sin guardar: «No aplicable» exige indicar el motivo.")
  ).toBeVisible();
  await expect(consent.getByText("Respaldo", { exact: false })).toHaveCount(0);
  expect(await calls(page)).toEqual([]);
  const save = consent.getByRole("button", { name: "Guardar decisión" });
  await expect(save).toBeDisabled();
  await consent.getByLabel("Motivo (obligatorio)").fill("Solo usamos contrato");
  await expect(save).toBeEnabled();
  await save.click();
  await expect(consent.getByText("Guardado")).toBeVisible();
  await expect(consent.getByText("Sin guardar")).toHaveCount(0);
  await expect(
    page.getByText("0 aplicables, 1 pendientes de determinar y 2 no aplicables.", { exact: false })
  ).toBeVisible();
  expect(await calls(page)).toEqual([
    {
      kind: "scope",
      flag: "consent",
      body: { status: "no_aplicable", rationale: "Solo usamos contrato", source: null },
    },
  ]);
});

test("Etapa 1: cambiar una respuesta ya guardada exige motivo", async ({ page }) => {
  await open(page);
  const card = page.getByTestId("pregunta-g1");
  await card.getByLabel("Sí").check();
  await expect(card.getByText("Guardado")).toBeVisible();
  await card.getByLabel("No", { exact: true }).check();
  await expect(
    card.getByText("Sin guardar: cambiar una respuesta ya guardada exige un motivo.")
  ).toBeVisible();
  await expect(card.getByText("Guardado")).toHaveCount(0);
  const save = card.getByRole("button", { name: "Guardar cambio" });
  await expect(save).toBeDisabled();
  expect((await calls(page)).length).toBe(1);
  await card.getByLabel("Motivo del cambio (obligatorio)").fill("Se revisó el contrato");
  await save.click();
  await expect(card.getByText("Guardado")).toBeVisible();
  await expect(card.getByLabel("Motivo del cambio (obligatorio)")).toHaveCount(0);
  expect(await calls(page)).toEqual([
    { kind: "answer", qid: "g1", body: { answer: "yes", note: null } },
    {
      kind: "answer",
      qid: "g1",
      body: { answer: "no", note: null, change_reason: "Se revisó el contrato" },
    },
  ]);
});

test("Etapa 1: volver a la respuesta guardada descarta el cambio", async ({ page }) => {
  await open(page);
  const card = page.getByTestId("pregunta-g1");
  await card.getByLabel("Sí").check();
  await expect(card.getByText("Guardado")).toBeVisible();
  await card.getByLabel("Parcial").check();
  await expect(card.getByLabel("Motivo del cambio (obligatorio)")).toBeVisible();
  await card.getByLabel("Sí").check();
  await expect(card.getByLabel("Motivo del cambio (obligatorio)")).toHaveCount(0);
  expect((await calls(page)).length).toBe(1);
});

test("el Lector consulta pero no puede modificar ni importar", async ({ page }) => {
  await open(page, { free: 3, readOnly: true });
  await expect(page.getByText("Tienes acceso de solo lectura", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Traer mis respuestas" })).toHaveCount(0);
  await expect(page.getByTestId("pregunta-g1").getByLabel("Sí")).toBeDisabled();
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  await expect(
    page.getByTestId("supuesto-consent").getByLabel("Aplicable", { exact: true })
  ).toBeDisabled();
  expect(await calls(page)).toEqual([]);
});

test("con suscripción suspendida el error aparece junto a la pregunta", async ({ page }) => {
  await open(page);
  await page.evaluate(() => ((window as unknown as { demo: { fail: string } }).demo.fail = "402"));
  const card = page.getByTestId("pregunta-g1");
  await card.getByLabel("No", { exact: true }).click();
  await expect(card.getByRole("alert")).toHaveText(
    "La organización requiere una suscripción activa"
  );
});

test("las etapas se cambian con los botones de la cabecera", async ({ page }) => {
  await open(page);
  const stages = page.getByRole("navigation", { name: "Etapas de la autoevaluación" });
  await stages.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  await expect(stages.getByRole("button", { name: COMPLETA_ETAPA2 })).toHaveAttribute(
    "aria-current",
    "step"
  );
  await expect(page.getByText("Usa consentimiento")).toBeVisible();
  await stages.getByRole("button", { name: COMPLETA_ETAPA1 }).click();
  await expect(page.getByText("¿Informas para qué usas los datos?")).toBeVisible();
});

const COMPLETA_ETAPA1 = "Etapa 1 · Obligaciones generales";
const COMPLETA_ETAPA2 = "Etapa 2 · Definición de supuestos";
const COMPLETA_ETAPA3 = "Etapa 3 · Obligaciones condicionadas";
const COMPLETA_ETAPA4 = "Etapa 4 · Complementarias";
const COMPLETA_RESULTADOS = "Resultados de avance";

test("Etapa 3: sin supuestos aplicables no hay preguntas y los pendientes se cuentan aparte", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA3 }).click();
  await expect(
    page.getByText("Aún no hay preguntas condicionadas aplicables.", { exact: false })
  ).toBeVisible();
  await expect(page.getByText("0 de 0")).toBeVisible();
  await expect(page.getByText("3 pendientes de determinar", { exact: false })).toBeVisible();
  await expect(page.getByText("¿Puedes revocar el consentimiento?")).toHaveCount(0);
  await page.getByRole("button", { name: "Definir supuestos pendientes en la Etapa 2" }).click();
  await expect(page.getByText("supuestos definidos", { exact: false })).toBeVisible();
});

test("el mapa de secciones explica qué hay en cada etapa y por qué faltan números", async ({
  page,
}) => {
  await open(page);
  const map = page.getByTestId("mapa-secciones");
  await expect(map).toContainText("Aquí ves las 2 obligaciones que aplican a todas");
  await expect(map).toContainText("no son correlativos");
  await expect(page.getByTestId("mapa-s1")).toContainText("2 preguntas generales aquí");
  // Sección sin preguntas generales: dice dónde están y qué supuesto las activa.
  await expect(page.getByTestId("mapa-s2")).toContainText("Sin preguntas generales");
  await expect(page.getByTestId("mapa-s2")).toContainText(
    "3 condicionadas en la Etapa 3: aparecen si en la Etapa 2 declaras «Usa consentimiento» y «Encarga tratamiento a tercero»"
  );
  await expect(page.getByTestId("mapa-s3")).toContainText("2 complementarias en la Etapa 4");

  await page.getByRole("button", { name: COMPLETA_ETAPA3 }).click();
  await expect(page.getByTestId("mapa-s1")).toContainText("Sin preguntas condicionadas");
  await expect(page.getByTestId("mapa-s2")).toContainText(
    "0 de 3 aplican ahora. Las demás aparecen si en la Etapa 2 declaras «Usa consentimiento» y «Encarga tratamiento a tercero»"
  );
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  await page.getByTestId("supuesto-consent").getByLabel("Aplicable", { exact: true }).click();
  await expect(page.getByTestId("supuesto-consent").getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_ETAPA3 }).click();
  await page.getByText("Mapa de secciones").click();
  await expect(page.getByTestId("mapa-s2")).toContainText(
    "2 de 3 aplican ahora. Las demás aparecen si en la Etapa 2 declaras «Encarga tratamiento a tercero»"
  );

  await page.getByRole("button", { name: COMPLETA_ETAPA4 }).click();
  await page.getByText("Mapa de secciones").click();
  await expect(page.getByTestId("mapa-s3")).toContainText("2 preguntas complementarias");
  await expect(page.getByTestId("mapa-s1")).toContainText("Sin preguntas complementarias");
});

test("Etapa 3: solo se responden las condicionadas de supuestos aplicables", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  await page.getByTestId("supuesto-consent").getByLabel("Aplicable", { exact: true }).click();
  await expect(page.getByTestId("supuesto-consent").getByText("Guardado")).toBeVisible();
  await page
    .getByRole("button", { name: "Continuar a la Etapa 3: obligaciones condicionadas" })
    .click();
  await expect(page.getByText("0 de 2")).toBeVisible();
  await expect(page.getByText("1 pendientes de determinar", { exact: false })).toBeVisible();
  const card = page.getByTestId("pregunta-c1");
  await expect(card.getByText("Usa consentimiento", { exact: false })).toBeVisible();
  await expect(page.getByTestId("pregunta-c3")).toHaveCount(0);
  await expect(page.getByTestId("pregunta-g1")).toHaveCount(0);
  await card.getByLabel("Sí", { exact: true }).check();
  await expect(card.getByText("Guardado")).toBeVisible();
  await expect(page.getByText("1 de 2")).toBeVisible();
  await expect(page.getByText("Avance: 50 %")).toBeVisible();
  const recorded = await calls(page);
  expect(recorded.at(-1)).toEqual({
    kind: "answer",
    qid: "c1",
    body: { answer: "yes", note: null },
  });
});

test("Etapa 3: un supuesto «No aplicable» oculta sus preguntas y las cuenta como no aplicables", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  const processors = page.getByTestId("supuesto-processors");
  await processors.getByLabel("No aplicable").click();
  await processors.getByLabel("Motivo (obligatorio)").fill("No usamos encargados");
  await processors.getByRole("button", { name: "Guardar decisión" }).click();
  await expect(processors.getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_ETAPA3 }).click();
  await expect(page.getByText("1 no aplicables", { exact: false })).toBeVisible();
  await expect(page.getByTestId("pregunta-c3")).toHaveCount(0);
});

test("Etapa 4: las complementarias se muestran siempre y no se consideran brechas", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: COMPLETA_ETAPA4 }).click();
  await expect(page.getByText("0 de 2")).toBeVisible();
  await expect(page.getByText("no se consideran brechas", { exact: false })).toBeVisible();
  await expect(page.getByTestId("pregunta-k1")).toBeVisible();
  await expect(page.getByTestId("pregunta-k2")).toBeVisible();
  await page.getByTestId("pregunta-k1").getByLabel("Parcial").check();
  await expect(page.getByTestId("pregunta-k1").getByText("Guardado")).toBeVisible();
  await expect(page.getByText("1 de 2")).toBeVisible();
  await expect(page.getByText("Avance: 50 %")).toBeVisible();
});

test("Resultados de avance resume las tres etapas y avisa de los supuestos pendientes", async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("pregunta-g1").getByLabel("Sí").check();
  await expect(page.getByTestId("pregunta-g1").getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_ETAPA2 }).click();
  await page.getByTestId("supuesto-consent").getByLabel("Aplicable", { exact: true }).click();
  await expect(page.getByTestId("supuesto-consent").getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_ETAPA3 }).click();
  await page.getByTestId("pregunta-c1").getByLabel("Sí", { exact: true }).check();
  await expect(page.getByTestId("pregunta-c1").getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_ETAPA4 }).click();
  await page.getByTestId("pregunta-k1").getByLabel("No", { exact: true }).check();
  await expect(page.getByTestId("pregunta-k1").getByText("Guardado")).toBeVisible();
  await page.getByRole("button", { name: COMPLETA_RESULTADOS, exact: true }).click();
  const result = page.getByTestId("resultados-avance");
  await expect(result.getByText("3 de 6")).toBeVisible();
  await expect(result.getByText("Avance total: 50 %")).toBeVisible();
  await expect(
    result.getByText("Quedan 2 supuestos pendientes de definir", { exact: false })
  ).toBeVisible();
  await expect(
    page.getByTestId("resultado-generales").getByText("1 de 2 respondidas")
  ).toBeVisible();
  await expect(
    page.getByTestId("resultado-condicionadas").getByText("1 de 2 respondidas")
  ).toBeVisible();
  await expect(
    page.getByTestId("resultado-complementarias").getByText("1 de 2 respondidas")
  ).toBeVisible();
  await page
    .getByTestId("resultado-complementarias")
    .getByRole("button", { name: "Ir a esta etapa" })
    .click();
  await expect(page.getByTestId("pregunta-k2")).toBeVisible();
});

test("el Lector consulta las etapas 3 y 4 sin poder responder", async ({ page }) => {
  await open(page, { readOnly: true });
  await page.getByRole("button", { name: COMPLETA_ETAPA4 }).click();
  await expect(page.getByTestId("pregunta-k1").getByLabel("Sí", { exact: true })).toBeDisabled();
});

// --- F5b: aplicabilidad por pregunta, brechas y plan ------------------------------------------

const COMPLETA_PLAN = "Brechas y plan";

async function answer(page: Page, id: string, label: string) {
  await page.getByTestId(`pregunta-${id}`).getByLabel(label, { exact: true }).check();
  await expect(page.getByTestId(`pregunta-${id}`).getByText("Guardado")).toBeVisible();
}

test("Brechas y plan lista las brechas por riesgo con fecha recomendada y oportunidades", async ({
  page,
}) => {
  await open(page);
  await answer(page, "g1", "No");
  await answer(page, "g2", "Parcial");
  await page.getByRole("button", { name: COMPLETA_ETAPA4 }).click();
  await answer(page, "k1", "No");
  await page.getByRole("button", { name: COMPLETA_PLAN, exact: true }).click();
  const view = page.getByTestId("brechas-plan");
  await expect(view.getByText("2 brechas")).toBeVisible();
  await expect(view.getByText("Alto 1 · Medio 1 · Bajo 0")).toBeVisible();
  await expect(view.getByText("15-10-2027")).toBeVisible();
  const items = view.locator("[data-testid^='brecha-']");
  await expect(items.nth(0)).toHaveAttribute("data-testid", "brecha-g1");
  await expect(items.nth(0).getByText("14-10-2027")).toBeVisible();
  await expect(items.nth(1).getByText("14-11-2027")).toBeVisible();
  await expect(items.nth(0)).toContainText("Criterio del riesgo base: A1 Sustento del tratamiento");
  await expect(items.nth(1)).not.toContainText("Criterio del riesgo base");
  // Cada brecha indica su sección y el número de la pregunta.
  await expect(page.getByTestId("ubicacion-g1")).toContainText("s1 · Principios · g1 · Art. 3");
  await expect(page.getByTestId("oportunidad-k1")).toContainText("k1 · Art. 51");
  await expect(page.getByTestId("oportunidad-k1")).toBeVisible();
  await expect(view.getByText("no se consideran brechas", { exact: false })).toBeVisible();
});

test("Brechas y plan guarda responsable y estado sin pedir motivos innecesarios", async ({
  page,
}) => {
  await open(page);
  await answer(page, "g1", "No");
  await page.getByRole("button", { name: COMPLETA_PLAN, exact: true }).click();
  const gap = page.getByTestId("brecha-g1");
  await gap.getByLabel("Responsable").fill("Gerencia");
  await gap.getByLabel("Estado").selectOption("en_curso");
  await gap.getByLabel("Respaldo (referencia en texto, opcional)").fill("Política v2");
  await gap.getByRole("button", { name: "Guardar plan" }).click();
  await expect(gap.getByText("Guardado")).toBeVisible();
  const plan = (await calls(page)).filter((c) => (c as { kind: string }).kind === "plan");
  expect(plan).toEqual([
    {
      kind: "plan",
      qid: "g1",
      body: {
        risk_adjusted: null,
        risk_reason: null,
        owner: "Gerencia",
        agreed_due: null,
        agreed_due_reason: null,
        status: "en_curso",
        status_reason: null,
        evidence_ref: "Política v2",
      },
    },
  ]);
});

test("Brechas y plan exige motivo al cambiar riesgo, fecha o descartar", async ({ page }) => {
  await open(page);
  await answer(page, "g1", "No");
  await page.getByRole("button", { name: COMPLETA_PLAN, exact: true }).click();
  const gap = page.getByTestId("brecha-g1");
  const save = gap.getByRole("button", { name: "Guardar plan" });
  await gap.getByLabel("Riesgo", { exact: true }).selectOption("medio");
  await expect(save).toBeDisabled();
  await expect(gap.getByText("Falta indicar el motivo del cambio de riesgo")).toBeVisible();
  await gap.getByLabel("Motivo del cambio de riesgo (obligatorio)").fill("Pocos titulares");
  await expect(save).toBeEnabled();
  await gap.getByLabel("Fecha acordada").fill("2027-06-30");
  await expect(save).toBeDisabled();
  await gap.getByLabel("Motivo de la fecha distinta (obligatorio)").fill("Adelantamos");
  await gap.getByLabel("Estado").selectOption("descartada");
  await expect(save).toBeDisabled();
  await gap.getByLabel("Motivo para descartar (obligatorio)").fill("Ya no corresponde");
  await expect(save).toBeEnabled();
  await save.click();
  await expect(gap.getByText("Guardado")).toBeVisible();
  const body = (
    (await calls(page)).find((c) => (c as { kind: string }).kind === "plan") as {
      body: Record<string, unknown>;
    }
  ).body;
  expect(body).toMatchObject({
    risk_adjusted: "medio",
    risk_reason: "Pocos titulares",
    agreed_due: "2027-06-30",
    agreed_due_reason: "Adelantamos",
    status: "descartada",
    status_reason: "Ya no corresponde",
  });
});

test("el Lector consulta brechas y plan sin poder guardar", async ({ page }) => {
  await open(page, { readOnly: true });
  await page.getByRole("button", { name: COMPLETA_PLAN, exact: true }).click();
  await expect(page.getByTestId("brechas-plan")).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar plan" })).toHaveCount(0);
});

test("anular la aplicabilidad de una pregunta exige motivo y la saca del avance", async ({
  page,
}) => {
  await open(page);
  await answer(page, "g2", "No");
  const card = page.getByTestId("pregunta-g2");
  await card.getByText("Aplicabilidad de esta pregunta").click();
  await card.getByLabel("No aplicable", { exact: true }).check();
  const save = card.getByRole("button", { name: "Guardar aplicabilidad" });
  await expect(save).toBeDisabled();
  await card.getByLabel("Motivo (obligatorio)").fill("No tratamos datos de clientes");
  await save.click();
  await expect(card.getByText("marcada como no aplicable", { exact: false })).toBeVisible();
  await expect(card.getByLabel("Sí", { exact: true })).toBeDisabled();
  await expect(page.getByText("0 de 1")).toBeVisible();
  expect(await calls(page)).toContainEqual({
    kind: "override",
    qid: "g2",
    body: { status: "no_aplicable", rationale: "No tratamos datos de clientes" },
  });
  await page.getByRole("button", { name: COMPLETA_PLAN, exact: true }).click();
  await expect(page.getByTestId("brecha-g2")).toHaveCount(0);
});

test("dentro del espacio conectado, guardar exige la declaración de datos ficticios", async ({
  page,
}) => {
  await open(page, { fiction: true });
  const card = page.getByTestId("pregunta-g1");
  await expect(
    page.getByText("Para guardar cambios, marca arriba", { exact: false })
  ).toBeVisible();
  await expect(page.getByText("solo lectura", { exact: false })).toHaveCount(0);
  await expect(card.getByLabel("Sí")).toBeDisabled();
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await expect(page.getByText("Para guardar cambios, marca arriba", { exact: false })).toHaveCount(
    0
  );
  await card.getByLabel("Sí").check();
  await expect(page.getByText("1 de 2")).toBeVisible();
  expect(await calls(page)).toEqual([
    { kind: "answer", qid: "g1", body: { answer: "yes", note: null } },
  ]);
});

test("muestra el último cambio con su motivo en la pregunta, en la brecha y en oportunidades", async ({
  page,
}) => {
  await open(page);
  const card = page.getByTestId("pregunta-g1");
  await card.getByLabel("Sí").check();
  await expect(card.getByText("Último cambio", { exact: false })).toHaveCount(0);
  await card.getByLabel("No", { exact: true }).check();
  await card.getByLabel("Motivo del cambio (obligatorio)").fill("Faltaba la política");
  await card.getByRole("button", { name: "Guardar cambio" }).click();
  await expect(card.getByTestId("ultimo-cambio-g1")).toContainText("Pepito Dahm");
  await expect(card.getByTestId("ultimo-cambio-g1")).toContainText("Motivo: Faltaba la política");

  await page.getByRole("button", { name: "Etapa 4 · Complementarias" }).first().click();
  const extra = page.getByTestId("pregunta-k1");
  await extra.getByLabel("Sí").check();
  await extra.getByLabel("No", { exact: true }).check();
  await extra.getByLabel("Motivo del cambio (obligatorio)").fill("Ya no aplica el programa");
  await extra.getByRole("button", { name: "Guardar cambio" }).click();

  await page.getByRole("button", { name: "Brechas y plan" }).first().click();
  await expect(page.getByTestId("ultimo-cambio-g1")).toContainText("Motivo: Faltaba la política");
  await expect(page.getByTestId("ultimo-cambio-k1")).toContainText(
    "Motivo: Ya no aplica el programa"
  );
});

test("«Ver brechas y plan» es un botón destacado", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await expect(page.getByRole("button", { name: "Ver brechas y plan" })).toHaveClass(/bg-blue-700/);
});

test("descarga el informe de brechas y plan con la organización, el plan y los avisos", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    (window as unknown as { __org: string }).__org = "Academia <Horizonte> SpA";
  });
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: COMPLETA_PLAN }).first().click();
  await page.getByLabel("Responsable").fill("Gerencia General");
  await page.getByRole("button", { name: "Guardar plan" }).click();
  await expect(page.getByTestId("brecha-g1").getByText("Guardado")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar informe (HTML)" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "informe-autoevaluacion-academia-horizonte-spa-2026-12-27.html"
  );
  const html = fs.readFileSync((await download.path())!, "utf8");
  expect(html).toContain("Informe de autoevaluación: brechas y plan");
  expect(html).toContain("¿Informas para qué usas los datos?");
  expect(html).toContain("Gerencia General");
  expect(html).toContain("14-10-2027");
  expect(html).toContain("Esto no acredita cumplimiento");
  expect(html).toContain("Huella del contenido");
  expect(html).not.toContain("<script");
});

async function openPlan(page: Page, options: Parameters<typeof open>[1] = {}) {
  await open(page, options);
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
}

test("registra una versión con nota y la muestra en «Versiones registradas»", async ({ page }) => {
  await open(page);
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await expect(panel.getByText("Todavía no hay versiones registradas.")).toBeVisible();
  await panel.getByRole("button", { name: "Registrar versión" }).click();
  await expect(panel.getByText("Se registrará la versión 1")).toBeVisible();
  await panel.getByLabel("Nota de la versión (opcional)").fill("Cierre de diciembre");
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(panel.getByText("Versión 1 registrada.")).toBeVisible();
  await expect(page.getByTestId("version-1")).toContainText("Nota: Cierre de diciembre");
  await expect(page.getByTestId("version-1")).toContainText("Juan Vergara");
  const sent = (await calls(page)) as { kind: string; body: Record<string, unknown> }[];
  const reg = sent.find((c) => c.kind === "register")!;
  expect(reg.body.data_kind).toBe("ficticios");
  expect(reg.body.note).toBe("Cierre de diciembre");
  expect(reg.body.expected_latest_version).toBe(0);
  expect(String(reg.body.request_id)).toMatch(/[0-9a-f-]{36}/);
});

test("si la evaluación cambió (409) muestra el aviso y deja confirmar de nuevo", async ({
  page,
}) => {
  await openPlan(page);
  await page.evaluate(() => {
    (window as unknown as { demo: { conflictOnce: boolean } }).demo.conflictOnce = true;
  });
  const panel = page.getByTestId("versiones-registradas");
  await panel.getByRole("button", { name: "Registrar versión" }).click();
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(panel.getByRole("alert")).toContainText("La evaluación cambió mientras preparabas");
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(panel.getByText("Versión 1 registrada.")).toBeVisible();
  const sent = (await calls(page)) as { kind: string; body: { request_id: string } }[];
  const regs = sent.filter((c) => c.kind === "register");
  expect(regs).toHaveLength(2);
  expect(regs[0].body.request_id).not.toBe(regs[1].body.request_id);
});

test("el Lector ve la lista pero no el botón «Registrar versión»", async ({ page }) => {
  await open(page, { readOnly: true });
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await expect(panel.getByText("Todavía no hay versiones registradas.")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Registrar versión" })).toHaveCount(0);
});

test("sin la declaración de datos ficticios no se puede registrar", async ({ page }) => {
  await open(page, { fiction: true });
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await expect(panel.getByRole("button", { name: "Registrar versión" })).toHaveCount(0);
  await page.getByLabel("Declaro que esta sesión usa solo datos ficticios").check();
  await expect(panel.getByRole("button", { name: "Registrar versión" })).toBeVisible();
});

test("el informe de una versión lleva su número y la huella del servidor", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    (window as unknown as { __org: string }).__org = "Academia Horizonte SpA";
  });
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await panel.getByRole("button", { name: "Registrar versión" }).click();
  await panel.getByLabel("Nota de la versión (opcional)").fill("Nota <b>x</b>");
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar informe de esta versión" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "informe-autoevaluacion-academia-horizonte-spa-v1-2026-12-27.html"
  );
  const html = fs.readFileSync((await download.path())!, "utf8");
  expect(html).toContain("Versión 1");
  expect(html).toContain("Nota: Nota &lt;b&gt;x&lt;/b&gt;");
  expect(html).toContain("Huella de la versión registrada");
  expect(html).toContain("SERVERHASH1");
  expect(html).not.toContain("<script");
});

async function openVersion(page: Page, options: Parameters<typeof open>[1] = {}) {
  await open(page, options);
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await panel.getByRole("button", { name: "Registrar versión" }).click();
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  await expect(page.getByTestId("version-1")).toBeVisible();
  return page.getByTestId("version-1");
}

async function fillForm(page: Page, reason: string, reference: string) {
  await page.getByLabel("Motivo").fill(reason);
  await page.getByLabel("Referencia (acta, correo o ID de documento)").fill(reference);
}

test("registra una revisión favorable y luego la aceptación sobre esa versión", async ({
  page,
}) => {
  const version = await openVersion(page);
  await expect(version.getByTestId("estado-circuito")).toContainText("Sin revisión");
  await expect(version.getByTestId("estado-circuito")).toContainText("Sin decisión");
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await expect(version.getByRole("button", { name: "Registrar decisión" })).toBeEnabled();
  await version.getByRole("button", { name: "Registrar revisión" }).click();
  await fillForm(page, "Revisé el plan", "Correo 28-12");
  await version.getByRole("button", { name: "Confirmar revisión" }).click();
  await expect(version.getByText("Revisión registrada.")).toBeVisible();
  await expect(version.getByTestId("estado-circuito")).toContainText("Favorable");
  await version.getByRole("button", { name: "Registrar decisión" }).click();
  await expect(version.getByText("No acredita cumplimiento ni licitud")).toBeVisible();
  await fillForm(page, "La gerencia acepta", "Acta 12");
  await version.getByRole("button", { name: "Confirmar decisión" }).click();
  await expect(version.getByText("Decisión registrada.")).toBeVisible();
  await expect(version.getByTestId("estado-circuito")).toContainText("Acepta");
  const sent = (await calls(page)) as { kind: string; body: Record<string, unknown> }[];
  const review = sent.find((c) => c.kind === "review")!;
  expect(review.body).toMatchObject({
    outcome: "favorable",
    data_kind: "ficticios",
    authority_id: "auth-r",
    expected_previous_id: null,
  });
  const decision = sent.find((c) => c.kind === "decision")!;
  expect(decision.body).toMatchObject({
    outcome: "acepta",
    expected_review_id: "r1",
    expected_decision_id: null,
  });
});

test("aceptar queda bloqueado mientras la última revisión no sea favorable", async ({ page }) => {
  const version = await openVersion(page);
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await version.getByRole("button", { name: "Registrar decisión" }).click();
  await expect(version.getByRole("status").filter({ hasText: "debe ser Favorable" })).toBeVisible();
  await fillForm(page, "Falta revisar", "Acta 1");
  await expect(version.getByRole("button", { name: "Confirmar decisión" })).toBeDisabled();
  await version.getByLabel("Resultado de la decisión").selectOption("requiere_cambios");
  await expect(version.getByRole("button", { name: "Confirmar decisión" })).toBeEnabled();
});

test("una versión incompleta no admite revisión favorable pero sí pedir cambios", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    (window as unknown as { demo: { incomplete: boolean } }).demo.incomplete = true;
  });
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const panel = page.getByTestId("versiones-registradas");
  await panel.getByRole("button", { name: "Registrar versión" }).click();
  await panel.getByRole("button", { name: "Confirmar registro" }).click();
  const version = page.getByTestId("version-1");
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await version.getByRole("button", { name: "Registrar revisión" }).click();
  await fillForm(page, "Faltan datos", "Correo");
  await expect(version.getByRole("status").filter({ hasText: "incompleta" })).toBeVisible();
  await expect(version.getByRole("button", { name: "Confirmar revisión" })).toBeDisabled();
  await version.getByLabel("Resultado de la revisión").selectOption("requiere_cambios");
  await expect(version.getByRole("button", { name: "Confirmar revisión" })).toBeEnabled();
});

test("sin función vigente los botones quedan deshabilitados con su motivo", async ({ page }) => {
  const version = await openVersion(page);
  await page.evaluate(() => {
    const d = (window as unknown as { demo: { can: Record<string, boolean> } }).demo;
    d.can.review = false;
    d.can.decide = false;
  });
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await expect(version.getByRole("button", { name: "Registrar revisión" })).toBeDisabled();
  await expect(version.getByRole("button", { name: "Registrar decisión" })).toBeDisabled();
  await expect(
    version.getByText("Revisar: Se requiere una función de revisión vigente")
  ).toBeVisible();
  await expect(
    version.getByText("Decidir: Se requiere una función de decisión vigente")
  ).toBeVisible();
});

test("el Lector ve el estado pero no puede registrar revisión ni decisión", async ({ page }) => {
  await open(page, { readOnly: true });
  await page.evaluate(() => {
    const d = (
      window as unknown as {
        demo: { versions: unknown[] };
      }
    ).demo;
    d.versions.push({
      id: "v1",
      version: 1,
      created_at: "2026-12-28T10:00:00Z",
      note: null,
      bundle_hash: "H",
      gaps_total: 0,
      gaps_by_risk: { alto: 0, medio: 0, bajo: 0 },
      opportunities_total: 0,
      assessment_date: "2026-12-28",
      registered_by: "Juan Vergara",
    });
  });
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await page
    .getByRole("navigation", { name: "Etapas de la autoevaluación" })
    .getByRole("button", { name: "Versiones registradas" })
    .click();
  const version = page.getByTestId("version-1");
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await expect(version.getByTestId("revision-decision")).toBeVisible();
  await expect(version.getByRole("button", { name: "Registrar revisión" })).toHaveCount(0);
  await expect(version.getByRole("button", { name: "Registrar decisión" })).toHaveCount(0);
});

test("en «Versiones registradas» las funciones solo se consultan; se gestionan en Mi organización", async ({
  page,
}) => {
  await openVersion(page);
  await page.getByRole("button", { name: "Funciones de revisión y decisión" }).click();
  const block = page.getByTestId("funciones-revision");
  await expect(block.getByText("Nadie tiene esta función todavía.")).toBeVisible();
  await expect(block.getByLabel("Persona")).toHaveCount(0);
  await expect(block.getByRole("button", { name: "Guardar función" })).toHaveCount(0);
});

test("el informe de la versión agrega revisión y decisión fuera de la huella", async ({ page }) => {
  const version = await openVersion(page);
  await version.getByRole("button", { name: "Revisión y decisión" }).click();
  await version.getByRole("button", { name: "Registrar revisión" }).click();
  await fillForm(page, "Todo en orden", "Correo 1");
  await version.getByRole("button", { name: "Confirmar revisión" }).click();
  await expect(version.getByText("Revisión registrada.")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await version.getByRole("button", { name: "Descargar informe de esta versión" }).click();
  const html = fs.readFileSync((await (await downloadPromise).path())!, "utf8");
  expect(html).toContain("Revisión y decisión a la fecha de descarga");
  expect(html).toContain("Todo en orden");
  expect(html).toContain("Sin decisión");
  expect(html).toContain("no forma parte de la fotografía");
});

test("el informe escapa los textos y no depende de la red", () => {
  const results = {
    catalog_version: "1.1.0",
    legal_caveat: "Aviso <b>legal</b>",
    assessment_date: "2026-12-27",
    effective_date: "2027-10-15",
    before_effective: true,
    summary: {
      gaps_total: 1,
      gaps_by_risk: { alto: 1, medio: 0, bajo: 0 },
      opportunities_total: 0,
      unanswered_applicable_questions: 0,
      pending_questions: 0,
      pending_flags: 0,
      declared_compliant_pending_check: 0,
    },
    gaps: [
      {
        question_id: "g1",
        section_id: "s1",
        article: "Art. 3",
        text: "<img src=x onerror=alert(1)>",
        nature: "obligacion_legal",
        answer: "no",
        note: "nota <script>x</script>",
        last_change: { at: "2026-12-27T12:00:00Z", by: "A & B", reason: "porque <i>sí</i>" },
        corrective_action: "Acción",
        base_risk: "alto",
        risk: "alto",
        recommended_due: "2027-10-14",
        plan: null,
      },
    ],
    opportunities: [],
  } as unknown as CompleteResults;
  const html = buildAssessmentReportHtml(
    results,
    { organizationName: '"Org" & Cía', generatedAt: new Date("2026-12-27T12:00:00Z") },
    null
  );
  expect(html).not.toContain("<img");
  expect(html).not.toContain("<script");
  expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  expect(html).toContain("&quot;Org&quot; &amp; Cía");
  expect(html).toContain("A &amp; B");
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("Huella del contenido no disponible");
  expect(html).toContain("Sin asignar");
});

test("«Brechas y plan» enlaza a «Versiones registradas», que es su propia etapa", async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("pregunta-g1").getByLabel("No", { exact: true }).check();
  await page.getByRole("button", { name: "Resultados de avance" }).first().click();
  await page.getByRole("button", { name: "Ver brechas y plan" }).click();
  await expect(page.getByTestId("versiones-registradas")).toHaveCount(0);
  await page.getByRole("paragraph").getByRole("button", { name: "Versiones registradas" }).click();
  await expect(page.getByTestId("versiones-registradas")).toBeVisible();
});
