// Fecha de registro legible (hora de Chile). Si el valor no es una fecha válida se devuelve
// «Fecha no disponible»: nunca se muestra el texto crudo del servidor.
export function formatRegistered(value?: string | null): string {
  const date = new Date(value ?? "");
  if (!value || Number.isNaN(date.getTime())) return "Fecha no disponible";
  const hasTime = value.includes("T");
  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "long",
    hourCycle: "h23",
    ...(hasTime ? { timeStyle: "short" as const } : {}),
    timeZone: hasTime ? "America/Santiago" : "UTC",
  }).format(date);
}
