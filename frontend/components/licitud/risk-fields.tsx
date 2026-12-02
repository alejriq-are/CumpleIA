"use client";
import { useId } from "react";
import { levelLabels, ratingLevel, type Rank, type Rating } from "@/lib/api/assessment-support";
import { impactLabels, probabilityLabels } from "@/lib/licitud/risk-matrix";

export const textClass = "block w-full rounded border p-2";

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  help?: string;
}) {
  const helpId = useId();
  return (
    <label className="block">
      {label}
      {type === "date" ? (
        <input
          type="date"
          aria-label={label}
          aria-describedby={help ? helpId : undefined}
          className={textClass}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <textarea
          aria-label={label}
          aria-describedby={help ? helpId : undefined}
          className={textClass}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {help && (
        <span id={helpId} className="mt-1 block text-sm text-slate-700">
          {help}
        </span>
      )}
    </label>
  );
}

/** Alternativa a la matriz: la misma valoración elegida con listas. El fundamento va fuera. */
export function RatingSelects({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  value: Rating;
  onChange: (value: Rating) => void;
}) {
  const helpId = useId();
  return (
    <fieldset aria-describedby={help ? helpId : undefined} className="space-y-3 rounded border p-3">
      <legend className="font-semibold">{label}</legend>
      {help && (
        <p id={helpId} className="rounded bg-blue-50 p-3 text-base leading-relaxed">
          {help}
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {(["probability", "impact"] as const).map((key) => (
          <label key={key}>
            {key === "probability" ? "Probabilidad" : "Impacto en las personas"}
            <select
              aria-label={`${label} — ${key === "probability" ? "Probabilidad" : "Impacto"}`}
              className={textClass}
              value={value[key] ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  [key]: e.target.value ? (Number(e.target.value) as Rank) : null,
                })
              }
            >
              <option value="">Sin evaluar</option>
              {(key === "probability" ? probabilityLabels : impactLabels).map((text, index) => (
                <option key={index} value={index + 1}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="rounded bg-blue-50 p-2">
        Nivel orientativo: <strong>{levelLabels[ratingLevel(value)]}</strong>. Se combina la matriz
        definida, no una probabilidad estadística.
      </p>
    </fieldset>
  );
}
