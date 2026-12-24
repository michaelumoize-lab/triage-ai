import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { DiagnosisForm } from "./_components/diagnosis-form";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  patientId?: string;
}>;

export default async function NewDiagnosisPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const params = await searchParams;
  const preselectedPatientId = params.patientId || null;

  const [patients, symptoms] = await Promise.all([
    db.getPatients(session.user.id),
    db.getSymptoms(),
  ]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          New Clinical Assessment
        </h1>
        <p className="text-sm text-muted-foreground">
          Select a patient and document presenting symptoms for AI-assisted
          triage and differential diagnosis.
        </p>
      </div>

      <DiagnosisForm
        patients={patients}
        symptoms={symptoms}
        preselectedPatientId={preselectedPatientId}
        doctorId={session.user.id}
      />
    </div>
  );
}
