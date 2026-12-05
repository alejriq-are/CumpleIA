"use client";

// Selector de versiones de un documento guardado. La versión más reciente se abre sola; este
// selector permite pasar a las anteriores. Es solo navegación de lectura: no registra nada.
import { formatDateTime } from "@/lib/licitud/format-date";

export type PickerVersion = { id: string; version: number; created_at: string };

export function VersionPicker({
  label,
  versions,
  currentId,
  disabled,
  buttonLabel,
  onOpen,
}: {
  label: string;
  versions: PickerVersion[];
  currentId?: string;
  disabled?: boolean;
  buttonLabel: (version: number) => string;
  onOpen: (version: PickerVersion) => void;
}) {
  const sorted = [...versions].sort((a, b) => b.version - a.version);
  const latest = sorted[0]?.version;
  return (
    <nav aria-label={label} className="space-y-2" data-testid="version-picker">
      <p className="font-semibold">
        {sorted.length > 1
          ? "Versiones registradas: abre una anterior si la necesitas"
          : "Única versión registrada"}
      </p>
      <ul className="flex flex-wrap gap-2">
        {sorted.map((v) => {
          const current = v.id === currentId;
          return (
            <li key={v.id}>
              <button
                type="button"
                aria-label={buttonLabel(v.version)}
                aria-current={current ? "true" : undefined}
                disabled={disabled}
                onClick={() => onOpen(v)}
                className={`rounded border px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60 ${
                  current
                    ? "border-blue-800 bg-blue-800 text-white"
                    : "border-slate-400 bg-white text-slate-900 hover:bg-slate-50"
                }`}
              >
                <span className="block font-semibold">
                  Versión {v.version}
                  {v.version === latest ? " · última" : ""}
                </span>
                <span className="block text-xs">{formatDateTime(v.created_at)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
