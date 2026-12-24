import { getServerSession } from "@/lib/session";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ConsultationDetail } from "./_components/consultation-detail";

type PageParams = Promise<{ id: string }>;

export default async function ConsultationDetailPage({
  params,
}: {
  params: PageParams;
}) {
  const session = await getServerSession();
  if (!session) redirect("/sign-in");

  const { id } = await params;
  const [consultation, allSymptoms] = await Promise.all([
    db.getConsultationById(id, session.user.id),
    db.getSymptoms(),
  ]);

  if (!consultation) notFound();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/diagnosis/history"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Diagnosis History
        </Link>

        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Consultation Details
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Review AI triage output, adjust presenting symptoms, and record
            clinical notes.
          </p>
        </div>
      </div>

      <ConsultationDetail
        consultation={consultation}
        allSymptoms={allSymptoms}
      />
    </div>
  );
}
