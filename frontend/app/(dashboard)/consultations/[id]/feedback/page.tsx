import { getServerSession } from "@/lib/session";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FeedbackForm } from "./_components/feedback-form";

export const dynamic = "force-dynamic";

type PageParams = Promise<{
  id: string;
}>;

export default async function FeedbackPage({ params }: { params: PageParams }) {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const consultation = await db.getConsultationById(id, session.user.id);

  if (!consultation) {
    notFound();
  }

  const existingFeedback = await db.getFeedbackByConsultationId(id);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <Link
          href={`/consultations/${consultation.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Consultation
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Model Accuracy Feedback
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Verify or correct the AI prediction to improve future model
            calibration.
          </p>
        </div>
      </div>

      <FeedbackForm
        consultation={consultation}
        existingFeedback={existingFeedback}
      />
    </div>
  );
}
