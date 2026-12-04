// Código de invitación recibido por enlace. Se guarda en localStorage (no en la URL ni en
// sessionStorage) porque la persona puede registrarse, confirmar su correo en otra pestaña y
// volver a ingresar antes de aceptar. Se borra al aceptar o cuando el servidor lo rechaza.
const KEY = "cumpleia:invitacion";

export function savePendingInvitation(code: string) {
  try {
    window.localStorage.setItem(KEY, code);
  } catch {
    /* sin almacenamiento: el enlace original sigue sirviendo */
  }
}
export function readPendingInvitation(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
export function clearPendingInvitation() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nada que borrar */
  }
}
export function invitationLink(origin: string, code: string) {
  return `${origin}/invitacion#codigo=${code}`;
}
export function codeFromHash(hash: string): string | null {
  const m = /(?:^#|&)codigo=([A-Za-z0-9_-]+)/.exec(hash);
  return m ? m[1] : null;
}
