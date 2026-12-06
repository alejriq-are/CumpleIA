"use client";

export type CodeOption = { code: string; description: string };

// Selección múltiple entre códigos ya registrados: evita escribirlos a mano y equivocarse.
export function CodeChecklist({
  label,
  options,
  selected,
  onChange,
  emptyText,
  orphanText,
  describedBy,
}: {
  label: string;
  options: CodeOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  emptyText: string;
  orphanText: string;
  describedBy?: string;
}) {
  const known = new Set(options.map((option) => option.code));
  // Códigos guardados que ya no corresponden a ninguna opción: se muestran para poder quitarlos.
  const orphans = selected.filter((code) => !known.has(code.trim()));
  const toggle = (code: string, on: boolean) =>
    onChange(on ? [...selected, code] : selected.filter((item) => item.trim() !== code));
  return (
    <fieldset
      aria-label={label}
      aria-describedby={describedBy}
      className="space-y-2 rounded border p-3"
    >
      <legend>{label}</legend>
      {options.length === 0 && orphans.length === 0 && <p className="text-sm">{emptyText}</p>}
      {options.map(({ code, description }) => (
        <label key={code} className="flex items-start gap-2 font-normal">
          <input
            type="checkbox"
            className="mt-1"
            checked={selected.some((item) => item.trim() === code)}
            onChange={(e) => toggle(code, e.target.checked)}
          />
          <span>
            <strong>{code}</strong>
            {description
              ? ` — ${description.length > 90 ? `${description.slice(0, 90)}…` : description}`
              : ""}
          </span>
        </label>
      ))}
      {orphans.map((code) => (
        <label
          key={`huerfano-${code}`}
          className="flex items-start gap-2 rounded border border-amber-600 bg-amber-50 p-2 font-normal text-amber-950"
        >
          <input
            type="checkbox"
            className="mt-1"
            checked
            onChange={() => onChange(selected.filter((item) => item !== code))}
          />
          <span>
            <strong>{code}</strong> — {orphanText}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
