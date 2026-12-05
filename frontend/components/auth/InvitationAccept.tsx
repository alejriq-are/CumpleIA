"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, type InvitationPreview } from "@/lib/api/client";
import { requiresSignIn, sessionToken } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/client";
import { roleNames } from "@/components/navigation/SessionIdentity";
import {
  clearPendingInvitation,
  codeFromHash,
  readPendingInvitation,
  savePendingInvitation,
} from "@/lib/invitations/pending";

type View =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "signin" }
  | { kind: "invalid"; text: string }
  | { kind: "preview"; code: string; data: InvitationPreview }
  | { kind: "done"; organizationId: string; name: string; role: string };

function message(e: unknown) {
  const detail = e instanceof ApiError ? (e.detail as { message?: string } | undefined) : undefined;
  return detail?.message ?? "No se pudo completar la acción. Intenta de nuevo.";
}

export function InvitationAccept() {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const fromLink = codeFromHash(window.location.hash);
    if (fromLink) {
      savePendingInvitation(fromLink);
      // El código no debe quedar en la barra de direcciones ni en el historial.
      window.history.replaceState(null, "", window.location.pathname);
    }
    const code = fromLink ?? readPendingInvitation();
    if (!code) return setView({ kind: "missing" });
    try {
      const token = await sessionToken();
      const data = await api.invitations.preview(token, code);
      setView({ kind: "preview", code, data });
    } catch (e) {
      if (requiresSignIn(e)) return setView({ kind: "signin" });
      if (e instanceof ApiError && e.status === 404) clearPendingInvitation();
      setView({ kind: "invalid", text: message(e) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Un enlace pegado en una pestaña que ya muestra esta página solo cambia el hash:
  // se vuelve a consultar y el código sale de la barra de direcciones.
  useEffect(() => {
    const onHash = () => {
      if (!codeFromHash(window.location.hash)) return;
      setError(null);
      setView({ kind: "loading" });
      void load();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [load]);

  async function accept(code: string, name: string) {
    setBusy(true);
    setError(null);
    try {
      const token = await sessionToken();
      const done = await api.invitations.accept(token, code);
      clearPendingInvitation();
      setView({ kind: "done", organizationId: done.organization_id, name, role: done.role });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 409)) clearPendingInvitation();
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount() {
    await createClient().auth.signOut();
    window.location.assign("/login");
  }

  return (
    <div className="space-y-4" data-testid="invitation">
      {view.kind === "loading" && <p className="text-sm">Revisando la invitación…</p>}
      {view.kind === "missing" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          Falta el código de la invitación. Abre el enlace completo que te enviaron o pide uno
          nuevo.
        </p>
      )}
      {view.kind === "signin" && (
        <>
          <p className="text-sm">
            Para aceptar la invitación, inicia sesión o regístrate con el mismo correo electrónico
            al que te invitaron.
          </p>
          <Link
            href="/login"
            className="block rounded-lg bg-blue-700 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-800"
          >
            Iniciar sesión o registrarme
          </Link>
        </>
      )}
      {view.kind === "invalid" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {view.text}
        </p>
      )}
      {view.kind === "preview" && (
        <>
          <p className="text-sm">
            Te invitaron a <strong>{view.data.organization_name}</strong> con el rol{" "}
            <strong>{roleNames[view.data.role] ?? view.data.role}</strong>.
          </p>
          {view.data.email_matches ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void accept(view.code, view.data.organization_name)}
              className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {busy ? "Procesando…" : "Aceptar invitación"}
            </button>
          ) : (
            <>
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                Esta invitación es para {view.data.invited_email_hint}. Estás con otra cuenta.
              </p>
              <button
                type="button"
                onClick={() => void switchAccount()}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50"
              >
                Cerrar sesión e ingresar con otra cuenta
              </button>
            </>
          )}
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
        </>
      )}
      {view.kind === "done" && (
        <>
          <p
            className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900"
            role="status"
            data-testid="invitation-done"
          >
            Ya formas parte de {view.name} como {roleNames[view.role] ?? view.role}.
          </p>
          <a
            href={`/dashboard#/organizacion/resumen?organizationId=${view.organizationId}`}
            className="block rounded-lg bg-blue-700 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-800"
          >
            Ir a la organización
          </a>
        </>
      )}
    </div>
  );
}
