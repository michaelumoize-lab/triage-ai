"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "@/lib/session";
import { db } from "@/lib/db";
import { z } from "zod";

// ============================================
// VALIDATION SCHEMAS
// ============================================

const feedbackSchema = z.object({
  consultationId: z.string().min(1),
  wasCorrect: z.boolean(),
  actualDisease: z.string().min(1),
  confidenceRating: z.number().int().min(1).max(5),
  comments: z.string().optional(),
});

// ============================================
// HELPERS
// ============================================

async function verifyConsultationOwnership(
  consultationId: string,
  doctorId: string,
): Promise<boolean> {
  const consultation = await db.getConsultationById(consultationId, doctorId);
  return !!consultation;
}

// ============================================
// SERVER ACTIONS
// ============================================

export async function updateConsultationWithDoctorFeedback(data: {
  consultationId: string;
  actualDiagnosis: string;
  doctorNotes: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
}) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await db.updateConsultation(data.consultationId, session.user.id, {
    actualDiagnosis: data.actualDiagnosis,
    doctorNotes: data.doctorNotes,
    status: data.status,
    updatedBy: session.user.id,
  });

  await db.createAuditLog({
    userId: session.user.id,
    action: "UPDATE",
    entityType: "Consultation",
    entityId: data.consultationId,
    changes: {
      actualDiagnosis: data.actualDiagnosis,
      status: data.status,
    },
  });

  revalidatePath(`/consultations/${data.consultationId}`);
}

export async function submitFeedback(data: unknown) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized");
  }

  const validated = feedbackSchema.parse(data);

  const isOwner = await verifyConsultationOwnership(
    validated.consultationId,
    session.user.id,
  );
  if (!isOwner) {
    throw new Error("Consultation not found or access denied");
  }

  await db.createFeedback({
    consultationId: validated.consultationId,
    doctorId: session.user.id,
    wasCorrect: validated.wasCorrect,
    actualDisease: validated.actualDisease,
    confidenceRating: validated.confidenceRating,
    comments: validated.comments,
  });

  await db.createAuditLog({
    userId: session.user.id,
    action: "CREATE",
    entityType: "Feedback",
    entityId: validated.consultationId,
    changes: {
      wasCorrect: validated.wasCorrect,
      actualDisease: validated.actualDisease,
    },
  });

  revalidatePath(`/consultations/${validated.consultationId}`);
}
