import Link from "next/link";
import { DashboardContent } from "@/components/navigation/DashboardContent";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { api } from "@/lib/api/client";
import { PendingInvitationNotice } from "@/components/auth/PendingInvitationNotice";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Solo la superadmin ve el acceso al Panel interno; si la consulta falla, el enlace no aparece.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const isSuperadmin = session
    ? await api.me
        .get(session.access_token)
        .then((p) => p.is_superadmin === true)
        .catch(() => false)
    : false;

  return (
    <div className="dashboard-shell min-h-screen bg-gray-50">
      <nav className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xl font-bold text-blue-800">CumpleIA</span>
          <div className="flex w-full min-w-0 flex-col items-start gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            {isSuperadmin && (
              <Link
                href="/admin"
                className="shrink-0 text-sm font-medium text-blue-800 hover:underline"
              >
                Panel interno
              </Link>
            )}
            <Link
              href="/dashboard/organizacion"
              className="shrink-0 text-sm text-gray-500 hover:text-gray-700"
            >
              Mi organización
            </Link>
            <span className="min-w-0 max-w-full break-all text-sm text-gray-500">{user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </nav>
      <PendingInvitationNotice />
      <DashboardContent>{children}</DashboardContent>
    </div>
  );
}
