"use client";

// Registro de guardado por sección. Cada formulario declara aquí si tiene cambios y cómo
// guardarlos; la barra común (Anterior · Guardar · Guardar y continuar) solo delega en esas
// funciones. No hay otra vía de escritura: el formulario conserva sus propias reglas,
// permisos y mensajes, y la barra nunca guarda algo que el formulario no permita.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type SectionSaver = {
  // Hay cambios sin guardar en el formulario.
  dirty: boolean;
  // Aviso propio cuando lo pendiente no son ediciones sino algo aún no registrado (p. ej. una
  // determinación que nunca se guardó). Solo se muestra si todo lo pendiente de la sección
  // trae aviso; si hay ediciones, manda el texto común «Hay cambios sin guardar…».
  note?: string;
  // Hay una operación de guardado en curso.
  busy: boolean;
  // El formulario permite guardar (permisos, datos completos, sin resultado incierto).
  canSave: boolean;
  // Motivo, en lenguaje claro, por el que no se puede guardar. Solo se usa si hay cambios.
  reason?: string;
  // Espera a que termine otro guardado de la misma sección (p. ej. la valoración de riesgos
  // espera al borrador EIPD). La barra reintenta hasta que quede libre.
  deferred?: boolean;
  // Guarda con las reglas del formulario. Devuelve true solo si el servidor confirmó.
  save: () => Promise<boolean>;
};

type Entry = SectionSaver & { key: string };
type Registry = {
  register: (key: string, saver: SectionSaver | null) => void;
  list: (section: string) => Entry[];
  find: (key: string) => Entry | undefined;
};

// El registro es estable (los formularios dependen de él en sus efectos); la versión va en
// otro contexto para que solo la barra se vuelva a dibujar cuando cambia algo que muestra.
// Si el registro cambiara con cada versión, cada registro provocaría otro registro: bucle.
const SectionSaverContext = createContext<Registry | null>(null);
const SectionSaverVersionContext = createContext(0);
// Un mismo formulario puede aparecer más de una vez en la página (vistas ocultas): solo
// cuenta la sección donde está montado. La clave es `sección` o `sección:orden-nombre`.
function sectionOf(key: string) {
  return key.split(":")[0];
}

export function SectionSaverProvider({
  children,
  onChange,
}: {
  children: ReactNode;
  onChange?: () => void;
}) {
  const map = useRef(new Map<string, SectionSaver>());
  const [version, setVersion] = useState(0);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const summary = (s: SectionSaver | undefined) =>
    s ? `${s.dirty}|${s.busy}|${s.canSave}|${s.deferred ?? false}|${s.reason ?? ""}` : "";
  const register = useCallback((key: string, saver: SectionSaver | null) => {
    const before = summary(map.current.get(key));
    if (saver) map.current.set(key, saver);
    else map.current.delete(key);
    // Solo se vuelve a dibujar la barra si cambió algo que ella muestra.
    if (before !== summary(saver ?? undefined)) {
      setVersion((n) => n + 1);
      changeRef.current?.();
    }
  }, []);
  const registry = useMemo<Registry>(
    () => ({
      register,
      list: (section) =>
        [...map.current.entries()]
          .filter(([key]) => sectionOf(key) === section)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, saver]) => ({ ...saver, key })),
      find: (key) => {
        const saver = map.current.get(key);
        return saver ? { ...saver, key } : undefined;
      },
    }),
    [register]
  );
  return (
    <SectionSaverContext.Provider value={registry}>
      <SectionSaverVersionContext.Provider value={version}>
        {children}
      </SectionSaverVersionContext.Provider>
    </SectionSaverContext.Provider>
  );
}

export function useSectionSavers() {
  // Se suscribe a la versión: la barra se redibuja cuando cambia el estado de un guardado.
  useContext(SectionSaverVersionContext);
  return useContext(SectionSaverContext);
}

// Hay barra común de guardado (espacio conectado). Entonces el formulario no repite su botón
// de guardar; sin proveedor (pantallas antiguas y pruebas aisladas) conserva el suyo.
export function useHasSaveBar() {
  return useContext(SectionSaverContext) !== null;
}

// Los formularios registran su guardado. `saver` null = no hay nada que guardar aquí
// (solo consulta, evaluación no editable). Sin proveedor (pantallas antiguas) no hace nada.
export function useSectionSaver(key: string, saver: SectionSaver | null) {
  const registry = useContext(SectionSaverContext);
  const latest = useRef(saver);
  latest.current = saver;
  const present = saver !== null;
  const summary = saver
    ? `${saver.dirty}|${saver.busy}|${saver.canSave}|${saver.deferred ?? false}|${saver.reason ?? ""}|${saver.note ?? ""}`
    : "";
  useEffect(() => {
    if (!registry) return;
    const current = latest.current;
    if (!current) {
      registry.register(key, null);
      return;
    }
    registry.register(key, {
      dirty: current.dirty,
      busy: current.busy,
      canSave: current.canSave,
      deferred: current.deferred,
      reason: current.reason,
      note: current.note,
      // Siempre la última versión del cierre: así guarda lo que se ve en pantalla.
      save: () => (latest.current ? latest.current.save() : Promise.resolve(false)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, key, present, summary]);
  useEffect(() => {
    if (!registry) return;
    return () => registry.register(key, null);
  }, [registry, key]);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type SaveOutcome =
  { ok: true; saved: number } | { ok: false; saved: number; failed: string; reason: string };

// Guarda en orden todos los formularios con cambios de la sección. Se detiene en el primero
// que falle: no se intenta el siguiente, y se informa qué sí quedó guardado.
export async function saveSection(
  registry: Registry,
  section: string,
  labels: Record<string, string> = {}
): Promise<SaveOutcome> {
  const keys = registry
    .list(section)
    .filter((s) => s.dirty)
    .map((s) => s.key);
  let saved = 0;
  for (const key of keys) {
    const label = labels[key] ?? "los cambios";
    // Espera, hasta unos segundos, a que el formulario quede libre (p. ej. tras guardar el
    // borrador EIPD, la valoración se recarga antes de poder guardarse).
    let entry = registry.find(key);
    for (let i = 0; i < 80 && entry && (entry.deferred || entry.busy); i += 1) {
      await wait(100);
      entry = registry.find(key);
    }
    if (!entry) continue;
    if (!entry.dirty) continue;
    if (!entry.canSave || entry.deferred)
      return {
        ok: false,
        saved,
        failed: label,
        reason: entry.reason || "El formulario no permite guardar todavía.",
      };
    const ok = await entry.save();
    if (!ok)
      return {
        ok: false,
        saved,
        failed: label,
        reason: "El servidor no confirmó el guardado; revisa el aviso del formulario.",
      };
    saved += 1;
  }
  return { ok: true, saved };
}
