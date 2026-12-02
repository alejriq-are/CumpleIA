import { expect, test } from "@playwright/test";
import { saveSection } from "../components/navigation/section-savers";

// Lógica pura del guardado común de una sección: orden, espera y detención ante un fallo.
type Entry = {
  key: string;
  dirty: boolean;
  busy: boolean;
  canSave: boolean;
  deferred?: boolean;
  reason?: string;
  save: () => Promise<boolean>;
};
function fake(entries: Entry[]) {
  return {
    register: () => {},
    list: (section: string) =>
      entries
        .filter((e) => e.key.split(":")[0] === section)
        .sort((a, b) => a.key.localeCompare(b.key)),
    find: (key: string) => entries.find((e) => e.key === key),
  };
}
const entry = (key: string, extra: Partial<Entry> = {}): Entry => ({
  key,
  dirty: true,
  busy: false,
  canSave: true,
  save: async () => true,
  ...extra,
});

test("guarda en orden solo lo que tiene cambios", async () => {
  const order: string[] = [];
  const registry = fake([
    entry("eipd:2-valoracion", { save: async () => (order.push("valoracion"), true) }),
    entry("eipd:1-borrador", { save: async () => (order.push("borrador"), true) }),
    entry("base", { save: async () => (order.push("base"), true) }),
    entry("eipd:3-otro", { dirty: false, save: async () => (order.push("otro"), true) }),
  ]);
  expect(await saveSection(registry, "eipd")).toEqual({ ok: true, saved: 2 });
  expect(order).toEqual(["borrador", "valoracion"]);
});

test("se detiene en el primer fallo e informa qué sí se guardó", async () => {
  const order: string[] = [];
  const registry = fake([
    entry("eipd:1-borrador", { save: async () => (order.push("borrador"), true) }),
    entry("eipd:2-valoracion", { save: async () => (order.push("valoracion"), false) }),
    entry("eipd:3-otro", { save: async () => (order.push("otro"), true) }),
  ]);
  const out = await saveSection(registry, "eipd", { "eipd:2-valoracion": "la valoración" });
  expect(out).toMatchObject({ ok: false, saved: 1, failed: "la valoración" });
  expect(order).toEqual(["borrador", "valoracion"]);
});

test("espera a que un formulario diferido quede libre y luego lo guarda", async () => {
  const late = entry("eipd:2-valoracion", { deferred: true });
  let saved = false;
  late.save = async () => ((saved = true), true);
  const registry = fake([entry("eipd:1-borrador"), late]);
  setTimeout(() => (late.deferred = false), 250);
  expect(await saveSection(registry, "eipd")).toEqual({ ok: true, saved: 2 });
  expect(saved).toBe(true);
});

test("si un formulario no permite guardar, no intenta nada más y explica por qué", async () => {
  let called = false;
  const registry = fake([
    entry("aplicabilidad", {
      canSave: false,
      reason: "Para guardar, completa: declaración de datos ficticios.",
      save: async () => ((called = true), true),
    }),
  ]);
  const out = await saveSection(registry, "aplicabilidad", { aplicabilidad: "la determinación" });
  expect(out).toEqual({
    ok: false,
    saved: 0,
    failed: "la determinación",
    reason: "Para guardar, completa: declaración de datos ficticios.",
  });
  expect(called).toBe(false);
});

test("sin cambios no guarda nada", async () => {
  const registry = fake([entry("base", { dirty: false })]);
  expect(await saveSection(registry, "base")).toEqual({ ok: true, saved: 0 });
});
