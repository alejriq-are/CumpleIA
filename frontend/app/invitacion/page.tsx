import { InvitationAccept } from "@/components/auth/InvitationAccept";

export default function InvitationPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-8 shadow-md">
        <div>
          <h1 className="text-3xl font-bold text-blue-800">CumpleIA</h1>
          <p className="mt-2 text-sm text-gray-500">Invitación a una organización</p>
        </div>
        <InvitationAccept />
      </div>
    </div>
  );
}
