"use client";
import { baseHelp, baseHelpNotice } from "@/lib/licitud/base-help";

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h5 className="font-semibold">{title}</h5>
      <ul className="list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Ayuda fija y plegable para escribir el fundamento de una base sin formulario propio. */
export function BaseHelpPanel({ basis }: { basis: string }) {
  const help = baseHelp[basis];
  if (!help) return null;
  return (
    <details
      key={basis}
      className="rounded border border-blue-200 bg-blue-50 p-3 text-sm"
      data-testid="ayuda-base"
    >
      <summary className="cursor-pointer font-medium text-blue-800">
        ¿Cómo escribir el fundamento? Ayuda y ejemplo de «{help.title}»
      </summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs text-amber-900">{baseHelpNotice}</p>
        <p>
          <strong>Qué se pide:</strong> {help.asks}
        </p>
        <List title="Qué dice la ley" items={help.law} />
        <List title="Preguntas para pensar" items={help.questions} />
        <List title="Un buen fundamento incluye" items={help.checklist} />
        <List title="Señales de un fundamento débil" items={help.warnings} />
        <div>
          <h5 className="font-semibold">Ejemplo ilustrativo</h5>
          <p className="rounded border border-blue-200 bg-white p-2">{help.example}</p>
        </div>
        <p className="text-xs">
          Esta ayuda no se copia al formulario ni evalúa lo que escribas. Úsala para pensar tu
          fundamento con tus propias palabras.
        </p>
      </div>
    </details>
  );
}
