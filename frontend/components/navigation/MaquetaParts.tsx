"use client";

// Piezas comunes de las vistas previas de Políticas y Carpeta de evidencias: cinta fija
// «MAQUETA», etiquetas, avisos y formatos. Todo es de solo lectura y con contenido ficticio.
import type { ReactNode } from "react";
import { people, type PersonKey } from "@/lib/maqueta/modulos-ab-data";

export type Tone = "" | "ok" | "warn" | "bad" | "info";
const tones: Record<Tone, string> = {
  "": "border-slate-400 bg-slate-100 text-slate-900",
  ok: "border-green-700 bg-green-50 text-green-950",
  warn: "border-amber-600 bg-amber-50 text-amber-950",
  bad: "border-red-700 bg-red-50 text-red-950",
  info: "border-blue-700 bg-blue-50 text-blue-950",
};

export function Chip({ tone = "", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-sm font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
export function Notice({
  tone = "info",
  children,
  role,
}: {
  tone?: Tone;
  children: ReactNode;
  role?: "note";
}) {
  return (
    <div role={role} className={`rounded border p-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}

/** Cinta fija al pie del área de trabajo. No captura clics: lo de debajo sigue accesible. */
export function MaquetaRibbon() {
  return (
    <div
      data-testid="maqueta-ribbon"
      className="pointer-events-none sticky bottom-0 z-10 mt-6 border-t-4 border-amber-500 bg-amber-100 px-4 py-1 text-sm leading-snug font-semibold text-amber-950"
    >
      MAQUETA · no guarda datos · contenido ficticio y por verificar
    </div>
  );
}

export function PreviewHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="text-2xl font-bold">
        {title} <Chip tone="warn">Maqueta</Chip>
      </h2>
      {children && <p className="text-slate-800">{children}</p>}
    </div>
  );
}

export const person = (key: PersonKey | null | undefined) => (key ? people[key] : "—");
/** dd-mm-aaaa, con hora si el valor la trae. */
export function previewDate(iso?: string | null) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}-${m}-${y}${iso.length > 10 ? ` ${iso.slice(11, 16)}` : ""}`;
}
export const shortHash = (hash: string | null | undefined) =>
  hash ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : "—";
export const fileSize = (n: number) =>
  n > 1048576 ? `${(n / 1048576).toFixed(1)} MiB` : `${Math.max(1, Math.round(n / 1024))} KiB`;

export function Table({
  label,
  head,
  children,
}: {
  label: string;
  head: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded border border-slate-300 bg-white">
      <table aria-label={label} className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <thead className="bg-slate-100">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="border-b border-slate-300 p-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-slate-200 [&_td]:p-2 [&_td]:align-top">
          {children}
        </tbody>
      </table>
    </div>
  );
}
export const chooserClass = (current: boolean) =>
  `rounded border px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
    current
      ? "border-blue-800 bg-blue-800 text-white"
      : "border-slate-400 bg-white text-slate-900 hover:bg-slate-50"
  }`;
