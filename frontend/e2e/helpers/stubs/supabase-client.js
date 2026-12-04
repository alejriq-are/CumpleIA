// Sustituye al cliente de Supabase en las pruebas de navegador: la sesión sale de
// globalThis.__testSessionResult y cerrar sesión deja una marca en sessionStorage.
export const createClient = () => ({
  auth: {
    getSession: async () =>
      globalThis.__testSessionResult ?? { data: { session: { access_token: "PRUEBA" } } },
    signOut: async () => {
      window.sessionStorage.setItem("signedOut", "1");
      return {};
    },
  },
});
