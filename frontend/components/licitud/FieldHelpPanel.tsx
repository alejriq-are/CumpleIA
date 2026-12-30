"use client";
import { fieldHelpNotice, type FieldHelp } from "@/lib/licitud/field-help";
import type { FieldRequirement } from "@/lib/licitud/lia-fields";

const ifEmpty: Record<FieldRequirement, string> = {
  obligatoria: "La persona revisora no podrá entregar un resultado Favorable.",
  condicional:
    "Si no está habilitada, no bloquea. Si está habilitada, la persona revisora no podrá entregar un resultado Favorable.",
  opcional: "No bloquea el resultado Favorable, pero la evaluación queda menos sólida.",
};

/** Ayuda plegable y de solo lectura de una pregunta: qué significa, cómo responderla y un ejemplo. */
export function FieldHelpPanel({
  code,
  help,
  req,
  ifEmptyText,
  options,
}: {
  code: string;
  help: FieldHelp;
  req: FieldRequirement;
  /** Texto propio cuando «sin responder» no se refiere al resultado Favorable. */
  ifEmptyText?: string;
  /** Qué significa cada opción de respuesta. */
  options?: { label: string; text: string }[];
}) {
  return (
    <details
      className="rounded border border-blue-200 bg-blue-50 p-2 text-sm"
      data-testid="ayuda-campo"
    >
      <summary className="cursor-pointer font-medium text-blue-800">
        ¿Qué significa? Ayuda de {code}
      </summary>
      <div className="mt-2 space-y-2">
        <p className="text-xs text-amber-900">{fieldHelpNotice}</p>
        <p>
          <strong>Qué significa:</strong> {help.means}
        </p>
        <p>
          <strong>Cómo responderla:</strong> {help.how}
        </p>
        {options && options.length > 0 && (
          <div>
            <strong>Qué significa cada opción:</strong>
            <ul className="list-disc pl-5">
              {options.map((o) => (
                <li key={o.label}>
                  <strong>{o.label}:</strong> {o.text}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p>
          <strong>Si la dejas sin responder:</strong> {ifEmptyText ?? ifEmpty[req]}
        </p>
        <p className="rounded border border-blue-200 bg-white p-2">
          <strong>Ejemplo ilustrativo:</strong> {help.example}
        </p>
        <p className="text-xs">Esta ayuda no se copia al formulario ni evalúa lo que escribas.</p>
      </div>
    </details>
  );
}
