"use client";

// Vista previa (maqueta) de Políticas y referencias normativas. Solo lectura: no guarda, no
// envía a revisión, no acepta ni exporta. El contenido es ficticio y está por verificar.
import { useId, useState } from "react";
import {
  previewPolicies,
  previewSources,
  previewTemplates,
  type PreviewPolicyVersion,
  type PreviewSource,
} from "@/lib/maqueta/modulos-ab-data";
import {
  Chip,
  MaquetaRibbon,
  Notice,
  PreviewHeading,
  Table,
  chooserClass,
  person,
  previewDate,
  shortHash,
  type Tone,
} from "./MaquetaParts";

const lastVersion = (s: PreviewSource) => s.ver[s.ver.length - 1];
export function sourceStatus(s: PreviewSource): [string, Tone, string] {
  const last = lastVersion(s);
  if (s.vig === "sin") return ["Sin instrumento identificado", "", "sin"];
  if (!last.verified) return ["Por verificar", "warn", "verificar"];
  return s.vig === "diferida"
    ? ["Vigencia diferida · verificada", "info", "diferida"]
    : ["Vigente · verificada", "ok", "vigente"];
}
const policyStates: Record<PreviewPolicyVersion["state"], [string, Tone]> = {
  borrador: ["Borrador", ""],
  devuelta: ["Devuelta: requiere cambios", "warn"],
  en_revision: ["En revisión", "info"],
  aceptada: ["Aceptada por la organización", "ok"],
  vigente: ["Vigente", "ok"],
  reemplazada: ["Reemplazada", ""],
  retirada: ["Retirada", "bad"],
};
const reviewResults = { sin_obs: "Sin observaciones", con_obs: "Con observaciones" } as const;
const decisionResults = {
  acepta: ["Acepta", "ok"],
  cambios: ["Requiere cambios", "warn"],
  rechaza: ["Rechaza", "bad"],
} as const;

function References() {
  const search = useId();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sourceId, setSourceId] = useState(previewSources[0].id);
  const [unitId, setUnitId] = useState<string | null>(null);
  const term = q.toLowerCase().trim();
  const list = previewSources.filter(
    (s) =>
      (filter === "all" || sourceStatus(s)[2] === filter) &&
      (!term ||
        `${s.name} ${s.tipo} ${s.emisor}`.toLowerCase().includes(term) ||
        s.units.some((u) => `${u.t} ${u.x}`.toLowerCase().includes(term)))
  );
  const hits = term
    ? previewSources.flatMap((s) =>
        s.units.filter((u) => `${u.t} ${u.x}`.toLowerCase().includes(term)).map((u) => ({ s, u }))
      )
    : [];
  const cur = previewSources.find((s) => s.id === sourceId) ?? previewSources[0];
  const last = lastVersion(cur);
  const status = sourceStatus(cur);
  const unit = cur.units.find((u) => u.id === unitId);
  const open = (s: string, u: string | null) => {
    setSourceId(s);
    setUnitId(u);
  };
  return (
    <div className="space-y-4">
      <PreviewHeading title="Referencias normativas">
        Catálogo de fuentes que usarán tus políticas, evaluaciones y evidencias. Cada fuente tiene
        versiones y una verificación hecha por una persona. Sin verificación se muestra «Por
        verificar» y no «Vigente».
      </PreviewHeading>
      <Notice>
        El catálogo es de consulta para tu organización: solo la administración de la plataforma lo
        modifica. Los resúmenes no reemplazan el texto oficial.
      </Notice>
      <div className="flex flex-wrap items-end gap-3 rounded border border-slate-300 bg-white p-3">
        <div className="min-w-[14rem] grow">
          <label htmlFor={search} className="block font-semibold">
            Buscar en fuentes y artículos
          </label>
          <input
            id={search}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ej. delegado, certificación"
            className="w-full rounded border border-slate-500 p-2"
          />
        </div>
        <div>
          <label htmlFor={`${search}-estado`} className="block font-semibold">
            Estado de vigencia
          </label>
          <select
            id={`${search}-estado`}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded border border-slate-500 p-2"
          >
            <option value="all">Todos</option>
            <option value="vigente">Vigente · verificada</option>
            <option value="diferida">Vigencia diferida · verificada</option>
            <option value="verificar">Por verificar</option>
            <option value="sin">Sin instrumento identificado</option>
          </select>
        </div>
      </div>
      {term && (
        <section aria-label="Artículos que coinciden" className="rounded border bg-white p-3">
          <h3 className="font-semibold">Artículos que coinciden ({hits.length})</h3>
          {hits.length === 0 ? (
            <p className="text-sm">Ningún artículo coincide con la búsqueda.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {hits.map((h) => (
                <li key={`${h.s.id}:${h.u.id}`}>
                  <button
                    type="button"
                    className="text-left underline"
                    onClick={() => open(h.s.id, h.u.id)}
                  >
                    {h.s.short} · {h.u.t}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <Table label="Fuentes del catálogo" head={["Fuente", "Tipo", "Publicación", "Estado", ""]}>
        {list.map((s) => {
          const st = sourceStatus(s);
          return (
            <tr key={s.id}>
              <td>
                <b>{s.short}</b>
                <div className="text-xs text-slate-700">{s.name}</div>
              </td>
              <td>{s.tipo}</td>
              <td>{previewDate(s.pub)}</td>
              <td>
                <Chip tone={st[1]}>{st[0]}</Chip>
              </td>
              <td>
                <button
                  type="button"
                  aria-label={`Abrir fuente ${s.short}`}
                  aria-current={s.id === cur.id ? "true" : undefined}
                  className={chooserClass(s.id === cur.id)}
                  onClick={() => open(s.id, null)}
                >
                  Abrir
                </button>
              </td>
            </tr>
          );
        })}
      </Table>
      <section aria-label={`Fuente ${cur.short}`} className="space-y-3 rounded border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold">{cur.short}</h3>
            <p className="text-sm text-slate-800">{cur.name}</p>
          </div>
          <Chip tone={status[1]}>{status[0]}</Chip>
        </div>
        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[14rem_1fr]">
          <dt className="font-semibold">Emisor</dt>
          <dd>{cur.emisor}</dd>
          <dt className="font-semibold">Versión registrada</dt>
          <dd>
            v{last.n} · {previewDate(last.at)}
          </dd>
          <dt className="font-semibold">Verificación humana</dt>
          <dd>
            {last.verified
              ? `Verificada por ${person(last.by)} el ${previewDate(last.at)} contra: ${last.on}`
              : `Sin verificación registrada. Origen: ${last.on}`}
          </dd>
          <dt className="font-semibold">Vigencia</dt>
          <dd>{cur.vigNote}</dd>
          <dt className="font-semibold">Enlace oficial</dt>
          <dd className="break-all">{cur.url ?? "Sin enlace oficial identificado"}</dd>
        </dl>
        <div>
          <h4 className="font-semibold">Artículos citables</h4>
          {cur.units.length === 0 ? (
            <p className="text-sm">Esta fuente no tiene artículos cargados.</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {cur.units.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    aria-current={u.id === unitId ? "true" : undefined}
                    className={chooserClass(u.id === unitId)}
                    onClick={() => setUnitId(u.id)}
                  >
                    {u.t}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {unit && (
            <div className="mt-3 rounded border border-slate-300 bg-slate-50 p-3">
              <h5 className="font-semibold">{unit.t}</h5>
              <p className="mt-1">{unit.x}</p>
              <p className="mt-2 text-sm text-slate-800">
                Resumen de {cur.short} v{last.n}.{" "}
                {!last.verified && <b>Por verificar contra el texto oficial. </b>}
                Una cita apunta a la versión exacta, no a la más reciente.
              </p>
            </div>
          )}
        </div>
      </section>
      <Notice tone="warn">
        <b>Qué falta confirmar.</b> El Decreto 662 y las instrucciones de la Agencia están sin
        verificar. Ninguna función debe darlos por vigentes hasta que alguien con formación jurídica
        los contraste.
      </Notice>
    </div>
  );
}

function Templates() {
  const label = (s: string, u: string) => {
    const src = previewSources.find((x) => x.id === s);
    return `${src?.short ?? s} · ${src?.units.find((x) => x.id === u)?.t.split(" · ")[0] ?? u}`;
  };
  return (
    <div className="space-y-4">
      <PreviewHeading title="Plantillas">
        Textos de partida para políticas y procedimientos. Una plantilla es un borrador de trabajo:
        no es asesoría jurídica y siempre requiere revisión de una persona de tu organización.
      </PreviewHeading>
      <Notice>
        Cada plantilla indica qué elemento del modelo de prevención (Decreto 662, por verificar)
        ayuda a documentar. Usarla no acredita el elemento.
      </Notice>
      <ul className="grid gap-4 lg:grid-cols-2">
        {previewTemplates.map((t) => (
          <li key={t.id} className="space-y-2 rounded border bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-bold">{t.name}</h3>
              <Chip tone="info">Elemento {t.mpi}</Chip>
            </div>
            <p className="text-sm text-slate-800">{t.desc}</p>
            <p className="text-sm">
              <b>Fuentes sugeridas:</b> {t.cites.map(([s, u]) => label(s, u)).join("; ")}
            </p>
            <details>
              <summary className="cursor-pointer font-semibold">Ver el texto de partida</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-2 text-sm">
                {t.body}
              </pre>
            </details>
            <p className="text-xs font-semibold text-amber-900">
              Borrador de trabajo; no es asesoría jurídica.
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MyPolicies() {
  const [policyId, setPolicyId] = useState(previewPolicies[0].id);
  const [versionN, setVersionN] = useState(previewPolicies[0].versions.length);
  const [tab, setTab] = useState<"resumen" | "contenido" | "revision" | "decision">("resumen");
  const policy = previewPolicies.find((p) => p.id === policyId) ?? previewPolicies[0];
  const version = policy.versions.find((v) => v.n === versionN) ?? policy.versions.at(-1)!;
  const state = policyStates[version.state];
  const tabs = [
    ["resumen", "Resumen"],
    ["contenido", "Contenido y referencias"],
    ["revision", `Revisión (${version.reviews.length})`],
    ["decision", `Decisión de la organización (${version.decisions.length})`],
  ] as const;
  return (
    <div className="space-y-4">
      <PreviewHeading title="Mis políticas">
        Políticas y procedimientos de la organización, con versiones que no se editan una vez
        enviadas a revisión.
      </PreviewHeading>
      <Notice>
        En la maqueta no hay acciones: crear, guardar, enviar a revisión, revisar, aceptar, poner en
        vigencia o exportar no están disponibles.
      </Notice>
      <nav aria-label="Políticas de la organización" className="space-y-2">
        {previewPolicies.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-2">
            <b className="text-sm">{p.title}</b>
            <span className="text-xs text-slate-700">elemento {p.mpi}</span>
            {[...p.versions].reverse().map((v) => (
              <button
                key={v.n}
                type="button"
                aria-label={`Abrir ${p.title}, versión ${v.n}`}
                aria-current={p.id === policy.id && v.n === version.n ? "true" : undefined}
                className={chooserClass(p.id === policy.id && v.n === version.n)}
                onClick={() => {
                  setPolicyId(p.id);
                  setVersionN(v.n);
                  setTab("resumen");
                }}
              >
                Versión {v.n} · {policyStates[v.state][0]}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <h3 className="text-xl font-bold">
        {policy.title} · Versión {version.n} <Chip tone={state[1]}>{state[0]}</Chip>
      </h3>
      <div role="tablist" aria-label="Partes de la versión" className="flex flex-wrap gap-2">
        {tabs.map(([k, t]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={chooserClass(tab === k)}
            onClick={() => setTab(k)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "resumen" && (
        <section className="space-y-3 rounded border bg-white p-4">
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[16rem_1fr]">
            <dt className="font-semibold">Política</dt>
            <dd>{policy.title}</dd>
            <dt className="font-semibold">Elemento que ayuda a documentar</dt>
            <dd>
              {policy.mpi} <Chip tone="warn">Catálogo por verificar</Chip>
            </dd>
            <dt className="font-semibold">Identificador de versión</dt>
            <dd>{version.ident}</dd>
            <dt className="font-semibold">Creada por</dt>
            <dd>
              {person(version.by)} · {previewDate(version.at)}
            </dd>
            <dt className="font-semibold">Huella de la versión</dt>
            <dd>{version.hash ? shortHash(version.hash) : "Aún editable: sin huella"}</dd>
            <dt className="font-semibold">Vigente desde</dt>
            <dd>{previewDate(version.start)}</dd>
            <dt className="font-semibold">Próxima revisión</dt>
            <dd>{previewDate(version.next)}</dd>
          </dl>
          <h4 className="font-semibold">Historial de estados</h4>
          <ul className="space-y-1 border-l-2 border-slate-300 pl-3 text-sm">
            {[...version.hist].reverse().map((h) => (
              <li key={h.at + h.t}>
                {h.t}{" "}
                <span className="text-slate-700">
                  · {previewDate(h.at)} · {person(h.by)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tab === "contenido" && (
        <section className="space-y-3 rounded border bg-white p-4">
          <Notice>
            {version.state === "borrador"
              ? "Borrador editable. Al enviarlo a revisión se congela y deja de poder editarse."
              : "Versión congelada. No cambia aunque se edite otra versión."}
          </Notice>
          <pre className="whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm">{version.text}</pre>
          <h4 className="font-semibold">Referencias citadas</h4>
          {version.cites.length === 0 ? (
            <p className="text-sm">Esta versión no cita referencias.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {version.cites.map((c) => {
                const src = previewSources.find((s) => s.id === c.s)!;
                const u = src.units.find((x) => x.id === c.u);
                return (
                  <li key={c.s + c.u}>
                    {src.short} · {u?.t.split(" · ")[0]} · v{c.v}{" "}
                    {!lastVersion(src).verified && <Chip tone="warn">Fuente por verificar</Chip>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
      {tab === "revision" && (
        <section className="space-y-3 rounded border bg-white p-4">
          <h4 className="font-semibold">Historial de revisiones</h4>
          {version.reviews.length === 0 ? (
            <p>No hay revisiones registradas para esta versión.</p>
          ) : (
            <ul className="space-y-2">
              {version.reviews.map((r) => (
                <li key={r.n} className="rounded border p-3 text-sm">
                  <b>Revisión n.º {r.n}</b>{" "}
                  <Chip tone={r.res === "sin_obs" ? "ok" : "warn"}>{reviewResults[r.res]}</Chip>
                  <p className="mt-1">{r.why}</p>
                  <p className="text-slate-700">
                    Referencia: {r.ref} · {person(r.by)} · {previewDate(r.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm">Revisar nunca acepta: la aceptación es una decisión aparte.</p>
        </section>
      )}
      {tab === "decision" && (
        <section className="space-y-3 rounded border bg-white p-4">
          <h4 className="font-semibold">Historial de decisiones</h4>
          {version.decisions.length === 0 ? (
            <p>No hay decisiones registradas para esta versión.</p>
          ) : (
            <ul className="space-y-2">
              {version.decisions.map((d) => (
                <li key={d.n} className="rounded border p-3 text-sm">
                  <b>Decisión n.º {d.n}</b>{" "}
                  <Chip tone={decisionResults[d.res][1]}>{decisionResults[d.res][0]}</Chip>
                  <p className="mt-1">{d.why}</p>
                  <p className="text-slate-700">
                    Referencia: {d.ref} · {person(d.by)} · {previewDate(d.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function PolicyHistory() {
  const events = previewPolicies
    .flatMap((p) =>
      p.versions.flatMap((v) =>
        v.hist.map((h) => ({ at: h.at, by: h.by, text: `${p.title} v${v.n}: ${h.t}` }))
      )
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  const cited = previewSources.filter((s) =>
    previewPolicies.some((p) => p.versions.some((v) => v.cites.some((c) => c.s === s.id)))
  );
  return (
    <div className="space-y-4">
      <PreviewHeading title="Historial y descargas" />
      <section aria-label="Fuentes citadas por tus políticas" className="space-y-2">
        <h3 className="font-semibold">Fuentes citadas por tus políticas</h3>
        <Table
          label="Fuentes citadas"
          head={["Fuente", "Estado", "Versión del catálogo", "Citada en"]}
        >
          {cited.map((s) => {
            const st = sourceStatus(s);
            const used = previewPolicies
              .filter((p) => p.versions.some((v) => v.cites.some((c) => c.s === s.id)))
              .map((p) => p.title);
            return (
              <tr key={s.id}>
                <td>
                  <b>{s.short}</b>
                </td>
                <td>
                  <Chip tone={st[1]}>{st[0]}</Chip>
                </td>
                <td>v{lastVersion(s).n}</td>
                <td>{used.join("; ")}</td>
              </tr>
            );
          })}
        </Table>
      </section>
      <section aria-label="Línea de tiempo de las políticas" className="space-y-2">
        <p className="text-sm text-slate-800">
          Línea de tiempo de las políticas. No se borra nada. En la maqueta no hay descargas.
        </p>
        <ul className="space-y-1 border-l-2 border-slate-300 pl-3 text-sm">
          {events.map((e) => (
            <li key={e.at + e.text}>
              {e.text}{" "}
              <span className="text-slate-700">
                · {previewDate(e.at)} · {person(e.by)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function PoliciesPreview({ section }: { section: string }) {
  return (
    <div data-testid="policies-preview" className="space-y-4">
      {section === "plantillas" ? (
        <Templates />
      ) : section === "politicas" ? (
        <MyPolicies />
      ) : section === "historial" ? (
        <PolicyHistory />
      ) : (
        <References />
      )}
      <MaquetaRibbon />
    </div>
  );
}
