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

const SANTIAGO = "America/Santiago";
const parts = (date: Date, timeZone: string, withTime: boolean) => {
  const f = new Intl.DateTimeFormat("es-CL", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime
      ? {
          hour: "2-digit" as const,
          minute: "2-digit" as const,
          second: "2-digit" as const,
          hourCycle: "h23" as const,
        }
      : {}),
  });
  const get = Object.fromEntries(f.formatToParts(date).map((p) => [p.type, p.value]));
  const day = `${get.day}-${get.month}-${get.year}`;
  return withTime ? `${day} ${get.hour}:${get.minute}:${get.second}` : day;
};
// dd-mm-aaaa. Un valor con hora se muestra en hora de Chile; una fecha sola, tal cual.
export function formatDay(value?: string | null): string {
  const date = new Date(value ?? "");
  if (!value || Number.isNaN(date.getTime())) return "Fecha no disponible";
  return parts(date, value.includes("T") ? SANTIAGO : "UTC", false);
}
// dd-mm-aaaa HH:MM:SS en hora de Chile.
export function formatDateTime(value?: string | null): string {
  const date = new Date(value ?? "");
  if (!value || Number.isNaN(date.getTime())) return "Fecha no disponible";
  return parts(date, value.includes("T") ? SANTIAGO : "UTC", value.includes("T"));
}
