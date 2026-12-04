"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readPendingInvitation } from "@/lib/invitations/pending";

// Si la persona abrió un enlace de invitación y terminó en el panel (por ejemplo, tras confirmar
// su correo), se le recuerda que la invitación sigue sin aceptar.
export function PendingInvitationNotice() {
  const [pending, setPending] = useState(false);
  useEffect(() => setPending(readPendingInvitation() !== null), []);
  if (!pending) return null;
  return (
    <p
      className="border-b border-blue-200 bg-blue-50 px-6 py-2 text-sm text-blue-800"
      data-testid="pending-invitation-notice"
    >
      Tienes una invitación a una organización sin aceptar.{" "}
      <Link href="/invitacion" className="font-medium underline">
        Revisar y aceptar la invitación
      </Link>
    </p>
  );
}
