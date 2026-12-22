"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { readPendingInvitation } from "@/lib/invitations/pending";

type Mode = "login" | "register";
type Message = { type: "error" | "info"; text: string };

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);
  const [invited, setInvited] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setInvited(readPendingInvitation() !== null);
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "success") {
      setMessage({ type: "info", text: "Contraseña actualizada. Ya puedes iniciar sesión." });
    }
  }, []);

  function switchMode(m: Mode) {
    setMode(m);
    setMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else {
        // Con una invitación pendiente se vuelve a aceptarla en vez de ir al panel.
        router.push(readPendingInvitation() ? "/invitacion" : "/dashboard");
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        // El nombre viaja en los datos de la cuenta; el servidor lo copia al perfil al ingresar.
        options: { data: { full_name: fullName.trim().replace(/\s+/g, " ") } },
      });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else {
        setMessage({
          type: "info",
          text: "Cuenta creada. Revisa tu correo para confirmar el registro.",
        });
      }
    }

    setLoading(false);
  }

  return (
    <div className="space-y-6">
      {invited && (
        <p
          className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700"
          data-testid="login-invitation-note"
        >
          Para aceptar la invitación, inicia sesión o regístrate con el mismo correo electrónico al
          que te invitaron.
        </p>
      )}
      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {(["login", "register"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              mode === m
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {m === "login" ? "Iniciar sesión" : "Registrarse"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label htmlFor="full-name" className="block text-sm font-medium text-gray-700">
              Nombre completo
            </label>
            <input
              id="full-name"
              type="text"
              required
              maxLength={120}
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nombre y apellido"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        )}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@empresa.cl"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {mode === "login" && (
          <a
            href="/forgot-password"
            className="block text-right text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            ¿Olvidaste tu contraseña?
          </a>
        )}

        {message && (
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              message.type === "error" ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? "Procesando…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>
    </div>
  );
}
