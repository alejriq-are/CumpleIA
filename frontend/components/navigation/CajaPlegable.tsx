"use client";

// Caja plegable de una pantalla de trabajo: título, estado breve y contenido que se abre o se
// pliega. El contenido NO se desmonta al plegar (solo se oculta): los borradores y los avisos
// de «sin guardar» se conservan. Se oculta con una clase y no con el atributo `hidden`, para que
// las acciones de registro del pie sigan disponibles aunque la caja esté plegada.
import { useId, useState, type ReactNode } from "react";

export function CajaPlegable({
  title,
  status,
  defaultOpen = true,
  testId,
  children,
}: {
  title: string;
  /** Texto breve junto al título, p. ej. «2 de 20». */
  status?: string;
  defaultOpen?: boolean;
  testId?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const base = useId();
  const bodyId = `${base}-body`;
  return (
    <div data-testid={testId} className="mb-4 rounded border border-slate-300 bg-white">
      <h2 className="m-0 text-lg font-bold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-3 rounded p-3 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <span>{title}</span>
          <span className="flex items-center gap-3 text-sm font-semibold">
            {status && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-800">{status}</span>
            )}
            <span aria-hidden="true">{open ? "▲" : "▼"}</span>
          </span>
        </button>
      </h2>
      <div id={bodyId} className={open ? "border-t p-3" : "hidden"}>
        {children}
      </div>
    </div>
  );
}
