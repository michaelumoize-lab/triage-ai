import { getServerSession } from "@/lib/session";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PatientHeader } from "./_components/patient-header";
import { PatientInfo } from "./_components/patient-info";
import { ConsultationHistory } from "./_components/consultation-history";
import { PatientActions } from "./_components/patient-actions";

export const dynamic = "force-dynamic";

type PageParams = Promise<{
  id: string;
}>;

export default async function PatientDetailPage({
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
    <div className="space-y-6">
      <Link
        href="/patients"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Patients
      </Link>

      <PatientHeader patient={patient} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <PatientInfo patient={patient} />
          <ConsultationHistory
            consultations={patient.consultations}
            patientId={patient.id}
          />
        </div>

        <div className="lg:col-span-1 lg:sticky lg:top-20">
          <PatientActions
            patientId={patient.id}
            isArchived={patient.isArchived}
          />
        </div>
      </div>
    </div>
  );
}
