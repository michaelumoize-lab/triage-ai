"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { submitFeedback } from "@/actions/feedback";
import { cn } from "@/lib/utils";
import type { Consultation, Patient, Feedback } from "@prisma/client";

interface FeedbackFormProps {
  consultation: Consultation & {
    patient: Patient | null;
  };
  existingFeedback: Feedback | null;
}

const CONFIDENCE_OPTIONS = [
  { value: "1", label: "1", caption: "Very Low" },
  { value: "2", label: "2", caption: "Low" },
  { value: "3", label: "3", caption: "Moderate" },
  { value: "4", label: "4", caption: "High" },
  { value: "5", label: "5", caption: "Very High" },
];

export function FeedbackForm({
  consultation,
  existingFeedback,
}: FeedbackFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [wasCorrect, setWasCorrect] = useState<boolean | undefined>(
    existingFeedback?.wasCorrect ?? undefined,
  );
  const [actualDisease, setActualDisease] = useState<string>(
    existingFeedback?.actualDisease ?? consultation.predictedDisease ?? "",
  );
  const [confidenceRating, setConfidenceRating] = useState<string>(
    existingFeedback?.confidenceRating?.toString() ?? "",
  );
  const [comments, setComments] = useState<string>(
    existingFeedback?.comments ?? "",
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (wasCorrect === undefined) {
      toast.error("Please indicate whether the AI prediction was accurate");
      return;
    }

    if (!actualDisease.trim()) {
      toast.error("Please enter the confirmed diagnosis");
      return;
    }

    startTransition(async () => {
      try {
        const result = await submitFeedback({
          consultationId: consultation.id,
          wasCorrect,
          actualDisease: actualDisease.trim(),
          confidenceRating: confidenceRating
            ? parseInt(confidenceRating, 10)
            : undefined,
          comments: comments.trim() || undefined,
        });

        toast.success(result.message);
        router.push(`/consultations/${consultation.id}`);
        router.refresh();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to submit feedback",
        );
      }
    });
  };

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardHeader className="pb-4 border-b border-border/60">
        <CardTitle className="text-base font-semibold">
          Feedback for {consultation.patient?.name || "Patient"}
        </CardTitle>
        <CardDescription className="text-xs">
          {existingFeedback
            ? "You previously submitted feedback for this case. You can update it below."
            : "Your clinical evaluation is used for audited model retraining."}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 space-y-6">
        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-border/60 bg-muted/30 p-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Predicted
            </p>
            <p className="text-sm font-medium mt-0.5 truncate">
              {consultation.predictedDisease || "N/A"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Confidence
            </p>
            <p className="text-sm font-mono font-medium tabular-nums mt-0.5">
              {consultation.confidence !== null
                ? `${(consultation.confidence * 100).toFixed(0)}%`
                : "N/A"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Date
            </p>
            <p className="text-sm font-mono tabular-nums mt-0.5">
              {new Date(consultation.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Status
            </p>
            <p className="text-sm font-medium mt-0.5 capitalize">
              {consultation.status.toLowerCase()}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Binary Accuracy Choice */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">
              Was the AI primary diagnosis accurate? *
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setWasCorrect(true);
                  if (!actualDisease && consultation.predictedDisease) {
                    setActualDisease(consultation.predictedDisease);
                  }
                }}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  wasCorrect === true
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border/80 bg-background hover:bg-muted/40 text-foreground",
                )}
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">Yes, accurate</p>
                  <p className="text-xs opacity-75">
                    Matched my clinical assessment
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setWasCorrect(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  wasCorrect === false
                    ? "border-destructive/50 bg-destructive/10 text-destructive"
                    : "border-border/80 bg-background hover:bg-muted/40 text-foreground",
                )}
              >
                <XCircle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">No, needs correction</p>
                  <p className="text-xs opacity-75">
                    Final diagnosis was different
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Confirmed Diagnosis */}
          <div className="space-y-1.5">
            <Label htmlFor="actualDisease" className="text-xs font-medium">
              Confirmed Diagnosis *
            </Label>
            <Input
              id="actualDisease"
              placeholder="Enter the confirmed condition"
              value={actualDisease}
              onChange={(e) => setActualDisease(e.target.value)}
              required
            />
          </div>

          {/* Confidence Rating Pills */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">
              Your Diagnostic Confidence (Optional)
            </Label>
            <div className="grid grid-cols-5 gap-2">
              {CONFIDENCE_OPTIONS.map((opt) => {
                const selected = confidenceRating === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setConfidenceRating(selected ? "" : opt.value)
                    }
                    className={cn(
                      "rounded-lg border py-2 px-1 text-center transition-all",
                      selected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border/80 bg-background hover:bg-muted/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <p className="font-mono text-sm font-semibold">
                      {opt.label}
                    </p>
                    <p className="text-[10px] truncate hidden sm:block">
                      {opt.caption}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comments */}
          <div className="space-y-1.5">
            <Label htmlFor="comments" className="text-xs font-medium">
              Additional Clinical Notes
            </Label>
            <Textarea
              id="comments"
              placeholder="Share relevant context, edge cases, or symptom nuances..."
              rows={4}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/consultations/${consultation.id}`)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {isPending
                ? existingFeedback
                  ? "Updating..."
                  : "Submitting..."
                : existingFeedback
                  ? "Update Feedback"
                  : "Submit Feedback"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
