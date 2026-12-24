import { getServerSession } from "@/lib/session";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditPatientForm } from "./_components/edit-patient-form";

export const dynamic = "force-dynamic";

type PageParams = Promise<{
  id: string;
}>;

export default async function EditPatientPage({
  params,
}: {
  params: PageParams;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const patient = await db.getPatientById(id, session.user.id);

  if (!patient) {
    notFound();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <Link
          href={`/patients/${patient.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {patient.name}
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Edit Patient
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Update demographics, contact details, and medical background.
          </p>
        </div>
      </div>

      <EditPatientForm patient={patient} />
    </div>
  );
}
