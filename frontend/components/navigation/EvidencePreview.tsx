"use client";

// Vista previa (maqueta) de la Carpeta de evidencias. Solo lectura: no carga archivos, no
// revisa, no decide, no verifica ni exporta. El contenido es ficticio y las huellas son de ejemplo.
import { useId, useState } from "react";
import {
  eventTypes,
  previewElements,
  previewEvents,
  previewEvidences,
  previewToday,
  type PreviewEvidence,
} from "@/lib/maqueta/modulos-ab-data";
import {
  Chip,
  MaquetaRibbon,
  Notice,
  PreviewHeading,
  Table,
  chooserClass,
  fileSize,
  person,
  previewDate,
  shortHash,
  type Tone,
} from "./MaquetaParts";

type Status = [label: string, tone: Tone, key: string];
function evidenceStatus(e: PreviewEvidence): Status {
  if (e.state === "retirada") return ["Retirada", "", "retirada"];
  const decision = e.decisions[0];
  const review = e.reviews[0];
  if (decision)
    return decision.res === "acepta"
      ? ["Aceptada por la organización", "ok", "acepta"]
      : ["Rechazada", "bad", "rechaza"];
  if (review)
    return review.res === "sin_obs"
      ? ["Revisada sin observaciones", "info", "sin_obs"]
      : ["Revisada con observaciones", "warn", "con_obs"];
  return ["Sin revisar", "", "sin"];
}
const rank: Record<string, number> = { acepta: 5, sin_obs: 4, con_obs: 3, sin: 2, rechaza: 1 };
function elementStatus(code: string): { n: number; label: string; tone: Tone } {
  const list = previewEvidences.filter((e) => e.elem === code && e.state !== "retirada");
  if (!list.length) return { n: 0, label: "Sin evidencia", tone: "" };
  const best = list.map(evidenceStatus).sort((a, b) => rank[b[2]] - rank[a[2]])[0];
  return {
    n: list.length,
    label: best[2] === "sin" ? "Con evidencia" : best[0],
    tone: best[1] || "info",
  };
}
const addDays = (iso: string, n: number) =>
  new Date(Date.parse(iso.slice(0, 10)) + n * 864e5).toISOString().slice(0, 10);
const dueSoon = (e: PreviewEvidence) => e.ret <= addDays(previewToday, 90);
const scanChip = (e: PreviewEvidence) =>
  e.scan === "cuarentena" ? (
    <Chip tone="warn">En cuarentena (escaneando)</Chip>
  ) : e.scan === "bloqueado" ? (
    <Chip tone="bad">Bloqueado</Chip>
  ) : (
    <Chip tone="ok">Limpio</Chip>
  );

function Summary() {
  const active = previewEvidences.filter((e) => e.state !== "retirada");
  const withEvidence = previewElements.filter((m) => elementStatus(m.c).n > 0).length;
  const soon = active.filter(dueSoon);
  return (
    <div className="space-y-4">
      <PreviewHeading title="Carpeta de evidencias">
        Guarda las pruebas de lo que hizo tu organización, con huella digital, vínculos y bitácora.
        Los elementos corresponden al modelo de prevención de infracciones del Decreto 662.
      </PreviewHeading>
      <Notice tone="warn" role="note">
        <b>Esto no acredita cumplimiento.</b> Tener evidencia en un elemento no significa que se
        cumpla ni que se obtenga la certificación. El catálogo de elementos está{" "}
        <b>por verificar</b> contra el texto oficial del decreto.
      </Notice>
      <section aria-label="Elementos del modelo de prevención" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Elementos del modelo de prevención</h3>
          <span className="text-sm">
            {withEvidence} de {previewElements.length} con evidencia
          </span>
        </div>
        <Table
          label="Elementos del modelo de prevención"
          head={["Elemento", "Dónde se trabaja en CumpleIA", "Evidencias", "Estado"]}
        >
          {previewElements.map((m) => {
            const s = elementStatus(m.c);
            return (
              <tr key={m.c}>
                <td>
                  <code className="text-xs">{m.c}</code> <b>{m.t}</b>
                  <div className="text-xs text-slate-700">{m.art}</div>
                </td>
                <td>{m.st}</td>
                <td>{s.n}</td>
                <td>
                  <Chip tone={s.tone}>{s.label}</Chip>
                </td>
              </tr>
            );
          })}
        </Table>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Retención por vencer" className="rounded border bg-white p-4">
          <h3 className="font-semibold">Retención por vencer</h3>
          {soon.length ? (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {soon.map((e) => (
                <li key={e.id}>
                  {e.title} · hasta {previewDate(e.ret)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">Nada vence en los próximos 90 días.</p>
          )}
          <p className="mt-2 text-sm text-slate-800">
            Vencer la retención no borra nada: la supresión requiere una acción aparte.
          </p>
        </section>
        <section aria-label="Integridad" className="rounded border bg-white p-4">
          <h3 className="font-semibold">Integridad</h3>
          <p className="text-sm">{previewEvents.length} eventos en la bitácora de ejemplo.</p>
          <p className="mt-2">
            <Chip tone="ok">Cadena íntegra (ejemplo)</Chip>
          </p>
        </section>
      </div>
    </div>
  );
}

function EvidenceList() {
  const base = useId();
  const [origin, setOrigin] = useState("all");
  const [state, setState] = useState("all");
  const [element, setElement] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const list = previewEvidences.filter(
    (e) =>
      (origin === "all" || e.origin === origin) &&
      (element === "all" || e.elem === element) &&
      (state === "all" || evidenceStatus(e)[2] === state)
  );
  const detail = previewEvidences.find((e) => e.id === selected);
  if (detail) {
    const st = evidenceStatus(detail);
    return (
      <div className="space-y-4">
        <button type="button" className={chooserClass(false)} onClick={() => setSelected(null)}>
          Volver a la lista de evidencias
        </button>
        <h2 className="text-2xl font-bold">
          {detail.title} <Chip tone="warn">Maqueta</Chip>
        </h2>
        <section
          aria-label="Ficha de la evidencia"
          className="space-y-3 rounded border bg-white p-4"
        >
          <p className="flex flex-wrap gap-2">
            <Chip tone={st[1]}>{st[0]}</Chip>
            {scanChip(detail)}
            <Chip tone="info">
              {detail.origin === "cargada" ? "Cargada" : "Generada por el sistema"}
            </Chip>
          </p>
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[14rem_1fr]">
            <dt className="font-semibold">Descripción</dt>
            <dd>{detail.desc}</dd>
            <dt className="font-semibold">Archivo</dt>
            <dd>
              {detail.name} · {fileSize(detail.size)}
            </dd>
            <dt className="font-semibold">Fecha del hecho</dt>
            <dd>{previewDate(detail.fact)}</dd>
            <dt className="font-semibold">Fecha de carga (la pone el servidor)</dt>
            <dd>
              {previewDate(detail.at)} · {person(detail.by)}
            </dd>
            <dt className="font-semibold">Elemento del modelo</dt>
            <dd>{detail.elem}</dd>
            <dt className="font-semibold">Contiene datos personales</dt>
            <dd>{detail.pdata ? "Sí" : "No"}</dd>
            <dt className="font-semibold">Retención hasta</dt>
            <dd>{previewDate(detail.ret)}</dd>
            <dt className="font-semibold">Vínculos</dt>
            <dd>
              {detail.links.length
                ? detail.links.map((l) => `${l.kind}: ${l.label}`).join("; ")
                : "Sin vínculos"}
            </dd>
          </dl>
          <h3 className="font-semibold">Versiones del archivo</h3>
          <ul className="space-y-1 text-sm">
            {detail.versions.map((v) => (
              <li key={v.n}>
                Versión {v.n} · {previewDate(v.at)} · {person(v.by)} · huella{" "}
                <code>{shortHash(v.hash)}</code>
              </li>
            ))}
          </ul>
        </section>
        <section
          aria-label="Revisiones y decisiones"
          className="space-y-2 rounded border bg-white p-4"
        >
          <h3 className="font-semibold">Revisiones</h3>
          {detail.reviews.length === 0 ? (
            <p className="text-sm">Sin revisiones registradas.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {detail.reviews.map((r) => (
                <li key={r.n} className="rounded border p-2">
                  <b>Revisión n.º {r.n}</b>{" "}
                  <Chip tone={r.res === "sin_obs" ? "ok" : "warn"}>
                    {r.res === "sin_obs" ? "Sin observaciones" : "Con observaciones"}
                  </Chip>
                  <p>{r.why}</p>
                  <p className="text-slate-700">
                    {r.ref} · {person(r.by)} · {previewDate(r.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <h3 className="font-semibold">Decisiones de la organización</h3>
          {detail.decisions.length === 0 ? (
            <p className="text-sm">Sin decisiones registradas. Revisar nunca acepta.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {detail.decisions.map((d) => (
                <li key={d.n}>
                  Decisión n.º {d.n} · {d.res} · {person(d.by)} · {previewDate(d.at)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <PreviewHeading title="Evidencias">
        Archivos cargados y registros generados por el sistema, con su estado de revisión y
        retención.
      </PreviewHeading>
      <Notice tone="warn">
        Aviso de datos ficticios: «No cargue documentos reales». En la maqueta no se cargan
        archivos.
      </Notice>
      <div className="flex flex-wrap items-end gap-3 rounded border border-slate-300 bg-white p-3">
        {(
          [
            [
              "Origen",
              origin,
              setOrigin,
              [
                ["all", "Todos"],
                ["cargada", "Cargadas por una persona"],
                ["generada", "Generadas por el sistema"],
              ],
            ],
            [
              "Estado",
              state,
              setState,
              [
                ["all", "Todos"],
                ["sin", "Sin revisar"],
                ["con_obs", "Revisada con observaciones"],
                ["sin_obs", "Revisada sin observaciones"],
                ["acepta", "Aceptada por la organización"],
                ["rechaza", "Rechazada"],
                ["retirada", "Retirada"],
              ],
            ],
            [
              "Elemento del modelo",
              element,
              setElement,
              [["all", "Todos"], ...previewElements.map((m) => [m.c, `${m.c} · ${m.t}`])],
            ],
          ] as const
        ).map(([label, value, set, options]) => (
          <div key={label}>
            <label htmlFor={`${base}-${label}`} className="block font-semibold">
              {label}
            </label>
            <select
              id={`${base}-${label}`}
              value={value}
              onChange={(e) => set(e.target.value)}
              className="max-w-[20rem] rounded border border-slate-500 p-2"
            >
              {options.map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <p className="text-sm" role="status">
        {list.length} de {previewEvidences.length} evidencias
      </p>
      <Table
        label="Evidencias de la organización"
        head={["Evidencia", "Elemento", "Carga", "Estado", "Retención", ""]}
      >
        {list.map((e) => {
          const st = evidenceStatus(e);
          return (
            <tr key={e.id}>
              <td>
                <b>{e.title}</b>
                <div className="text-xs text-slate-700">
                  {e.name} · {fileSize(e.size)}
                </div>
              </td>
              <td>{e.elem}</td>
              <td>
                {previewDate(e.at)}
                <br />
                {person(e.by)}
              </td>
              <td>
                <Chip tone={st[1]}>{st[0]}</Chip> {scanChip(e)}
              </td>
              <td>{previewDate(e.ret)}</td>
              <td>
                <button
                  type="button"
                  aria-label={`Abrir evidencia ${e.id}`}
                  className={chooserClass(false)}
                  onClick={() => setSelected(e.id)}
                >
                  Abrir
                </button>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

function Packages() {
  return (
    <div className="space-y-4">
      <PreviewHeading title="Paquetes de exportación">
        Un paquete reúne las evidencias limpias con un manifiesto de huellas, el resultado de
        verificar la bitácora y las referencias con su versión. Sirve para responder un
        requerimiento o para una revisión externa.
      </PreviewHeading>
      <Notice>
        Un paquete no es un documento presentado ni una certificación. Generarlo y descargarlo deja
        un evento en la bitácora.
      </Notice>
      <section aria-label="Paquetes generados" className="rounded border bg-white p-4">
        <p>En la maqueta no hay paquetes generados ni se pueden generar.</p>
      </section>
    </div>
  );
}

function Log() {
  return (
    <div className="space-y-4">
      <PreviewHeading title="Bitácora e integridad">
        Cada evento incluye la huella del anterior. Si alguien cambia un evento pasado, la
        verificación lo detecta. La bitácora solo se agrega, no se edita ni se borra.
      </PreviewHeading>
      <section aria-label="Estado de la cadena" className="rounded border bg-white p-4">
        <h3 className="font-semibold">Verificar la cadena</h3>
        <p className="text-sm">
          En la maqueta no se recalculan huellas. Ejemplo del resultado esperado:
        </p>
        <p className="mt-2">
          <Chip tone="ok">Cadena íntegra (ejemplo)</Chip> {previewEvents.length} eventos.
        </p>
      </section>
      <section aria-label="Eventos de la bitácora" className="space-y-2">
        <h3 className="font-semibold">Eventos ({previewEvents.length})</h3>
        <Table
          label="Eventos de la bitácora"
          head={["N.º", "Fecha", "Tipo", "Resumen", "Persona", "Huella"]}
        >
          {[...previewEvents].reverse().map((e) => (
            <tr key={e.seq}>
              <td>{e.seq}</td>
              <td>{previewDate(e.at)}</td>
              <td>
                <Chip>{eventTypes[e.type] ?? e.type}</Chip>
              </td>
              <td>{e.summary}</td>
              <td>{person(e.who)}</td>
              <td>
                <code className="text-xs">{shortHash(e.hash)}</code>
              </td>
            </tr>
          ))}
        </Table>
      </section>
      <section aria-label="Retención" className="space-y-2">
        <h3 className="font-semibold">Retención</h3>
        <p className="text-sm">
          La retención fija hasta cuándo se conserva una evidencia. Vencerla no la borra: hace falta
          una acción de supresión con doble confirmación.
        </p>
        <Table
          label="Retención de las evidencias"
          head={["Evidencia", "Retención hasta", "Situación"]}
        >
          {previewEvidences.map((e) => (
            <tr key={e.id}>
              <td>{e.title}</td>
              <td>{previewDate(e.ret)}</td>
              <td>
                {dueSoon(e) ? (
                  <Chip tone="warn">Vence en menos de 90 días</Chip>
                ) : (
                  <Chip tone="ok">Dentro del plazo</Chip>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </section>
    </div>
  );
}

export function EvidencePreview({ section }: { section: string }) {
  return (
    <div data-testid="evidence-preview" className="space-y-4">
      {section === "evidencias" ? (
        <EvidenceList />
      ) : section === "paquetes" ? (
        <Packages />
      ) : section === "bitacora" ? (
        <Log />
      ) : (
        <Summary />
      )}
      <MaquetaRibbon />
    </div>
  );
}
