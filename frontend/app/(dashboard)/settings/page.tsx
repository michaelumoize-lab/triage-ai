import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { SettingsForm } from "./_components/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your clinician profile, specialty details, and account security.
        </p>
      </div>

      <SettingsForm user={session.user} />
    </div>
  );
}
