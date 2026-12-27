import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { api } from "@/lib/api/client";
import { EsencialConnected } from "@/components/autoevaluacion/EsencialConnected";
import { ConnectedWorkspace } from "@/components/navigation/ConnectedWorkspace";
export const metadata = { title: "Espacio de trabajo | CumpleIA" };

export default async function ConnectedPage() {
  const {
    data: { session },
  } = await (await createClient()).auth.getSession();
  if (!session) redirect("/login");
  const [organizations, profile] = await Promise.all([
    api.me.organizations(session.access_token),
    api.me.get(session.access_token),
  ]);
  // Sin organización: autoevaluación esencial gratuita (crear una organización requiere
  // habilitación manual tras validar el pago; ver /dashboard/organizacion).
  if (!organizations.length)
    return (
      <main className="space-y-4" aria-label="Autoevaluación esencial">
        <EsencialConnected />
        <p className="max-w-3xl text-sm text-gray-600" data-testid="esencial-org-note">
          Para crear una organización necesitas una suscripción validada.
        </p>
      </main>
    );
  return (
    <ConnectedWorkspace
      organizations={organizations}
      currentUser={{ id: profile.id, email: profile.email, full_name: profile.full_name }}
    />
  );
}
