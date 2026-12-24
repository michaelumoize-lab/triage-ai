import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { ConsultationsTable } from "./_components/consultations-table";

export const dynamic = "force-dynamic";

export default async function DiagnosisHistoryPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const consultations = await db.getConsultations(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Diagnosis History
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {consultations.length}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Review past AI-assisted triage assessments, clinical notes, and
            feedback.
          </p>
        </div>

        <Link href="/diagnosis/new">
          <Button size="sm" className="h-9 shadow-2xs">
            <Plus className="mr-1.5 h-4 w-4" />
            New Diagnosis
          </Button>
        </Link>
      </div>

      <ConsultationsTable consultations={consultations} />
    </div>
  );
}
