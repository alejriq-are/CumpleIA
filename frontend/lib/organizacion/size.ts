// Tamaño de empresa según los ingresos anuales (Ley N.º 20.416). Tabla provista por la
// persona responsable del producto. El servidor calcula el mismo resultado al guardar
// (backend/app/services/organization_size.py); esta copia solo anticipa lo que se verá.
export type SizeKey = "micro" | "pequeña" | "mediana" | "grande";

export const SIZE_LABELS: Record<SizeKey, string> = {
  micro: "Microempresa",
  pequeña: "Pequeña empresa (PYME)",
  mediana: "Mediana empresa (PYME)",
  grande: "Gran empresa",
};

export const SIZE_TABLE: { size: SizeKey; range: string }[] = [
  { size: "micro", range: "Hasta 2.400 UF" },
  { size: "pequeña", range: "Más de 2.400 y hasta 25.000 UF" },
  { size: "mediana", range: "Más de 25.000 y hasta 100.000 UF" },
  { size: "grande", range: "Más de 100.000 UF" },
];

export function classifySize(uf: number): SizeKey {
  if (uf <= 2400) return "micro";
  if (uf <= 25000) return "pequeña";
  if (uf <= 100000) return "mediana";
  return "grande";
}

// Texto de la persona → número. El campo es numérico (punto decimal); vacío o inválido = null.
export function parseUf(text: string): number | null {
  const value = text.trim();
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function sizeLabel(size: string | null | undefined): string {
  return size && size in SIZE_LABELS ? SIZE_LABELS[size as SizeKey] : (size ?? "");
}
