// Aviso interno de que cambió la lista de personas o algún rol (cambio de rol o baja hecha en
// Mi organización). Las pantallas que ya estaban abiertas con una copia de esa lista (p. ej.
// «Funciones de este expediente») la consultan de nuevo, para no mostrar roles desactualizados.
export const MEMBERS_CHANGED = "cumpleia:members-changed";

export function announceMembersChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MEMBERS_CHANGED));
}
