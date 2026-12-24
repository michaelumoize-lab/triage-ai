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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  updateConsultation,
  updateConsultationWithNewDiagnosis,
} from "@/actions/consultations";
import {
  Calendar,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Brain,
  Activity,
  Pencil,
  X,
  BookOpen,
  Loader2,
  ShieldAlert,
  BarChart3,
  MessageSquarePlus,
  User as UserIcon,
} from "lucide-react";
import type { Consultation, Patient, User, Symptom } from "@prisma/client";
import Link from "next/link";
import { SymptomSelector } from "@/app/(dashboard)/diagnosis/new/_components/symptom-selector";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  STATUS_META,
  formatSymptomName,
  getInitials,
  type ConsultationStatus,
} from "@/lib/clinical";

type ConsultationWithRelations = Consultation & {
  patient: Patient | null;
  doctor: Pick<User, "id" | "name" | "specialty"> | null;
  feedback: {
    id: string;
    wasCorrect: boolean;
    actualDisease: string;
    confidenceRating: number | null;
    comments: string | null;
  } | null;
};

interface ConsultationDetailProps {
  consultation: ConsultationWithRelations;
  allSymptoms: Symptom[];
}

type ReDiagnosePayload = {
  patient_id: string;
  symptoms: string[];
  age?: number;
  gender?: string;
  duration_days?: number;
  red_flags?: string[];
};

interface DiseaseExplanation {
  name: string;
  description: string;
  treatment: string;
  symptoms: string[];
  specialist: string;
  category?: string | null;
}

interface FeatureContribution {
  symptom: string;
  importance: number;
}

function parseFeatureContributions(raw: unknown): FeatureContribution[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is FeatureContribution =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as FeatureContribution).symptom === "string" &&
      typeof (item as FeatureContribution).importance === "number",
  );
}

export function ConsultationDetail({
  consultation,
  allSymptoms,
}: ConsultationDetailProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isEditingSymptoms, setIsEditingSymptoms] = useState(false);
  const [isReDiagnosing, setIsReDiagnosing] = useState(false);
  const [notes, setNotes] = useState(consultation.doctorNotes || "");
  const [status, setStatus] = useState<ConsultationStatus>(
    (consultation.status as ConsultationStatus) || "PENDING",
  );
  const [actualDiagnosis, setActualDiagnosis] = useState(
    consultation.actualDiagnosis || "",
  );

  const symptomNames = (consultation.symptomNames as string[]) || [];
  const [editedSymptoms, setEditedSymptoms] = useState<string[]>(symptomNames);

  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [explanation, setExplanation] = useState<DiseaseExplanation | null>(
    null,
  );
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);

  const statusMeta = STATUS_META[status] ?? STATUS_META.PENDING;
  const featureContributions = parseFeatureContributions(
    consultation.explanation,
  );
  const explanationText =
    typeof consultation.explanation === "string"
      ? consultation.explanation
      : null;

  const handleSave = () => {
    startTransition(async () => {
      try {
        await updateConsultation({
          consultationId: consultation.id,
          doctorNotes: notes,
          status,
          actualDiagnosis: actualDiagnosis || undefined,
        });
        toast.success("Clinical review saved");
        router.refresh();
      } catch {
        toast.error("Failed to update consultation");
      }
    });
  };

  const handleReDiagnose = async () => {
    if (editedSymptoms.length === 0) {
      toast.error("Please select at least one symptom");
      return;
    }

    setIsReDiagnosing(true);
    try {
      const payload: ReDiagnosePayload = {
        patient_id: consultation.patientId,
        symptoms: editedSymptoms,
      };

      if (consultation.patient) {
        if (
          consultation.patient.age !== null &&
          consultation.patient.age !== undefined
        ) {
          payload.age = consultation.patient.age;
        }
        if (consultation.patient.gender) {
          payload.gender = consultation.patient.gender;
        }
      }

      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Re-diagnosis failed");
      }

      const result = await response.json();

      const symptomArray = new Array(132).fill(0);
      editedSymptoms.forEach((symptomName) => {
        const symptom = allSymptoms.find((s) => s.name === symptomName);
        if (symptom) symptomArray[symptom.index] = 1;
      });

      await updateConsultationWithNewDiagnosis({
        consultationId: consultation.id,
        symptoms: symptomArray,
        selectedSymptoms: editedSymptoms,
        symptomNames: editedSymptoms,
        predictedDisease: result.primary_diagnosis.condition,
        confidence: result.primary_diagnosis.probability,
        topPredictions: result.differential_diagnoses,
        isEmergency:
          result.triage_level === "immediate" ||
          result.triage_level === "emergency",
        emergencySymptoms: result.red_flags || [],
      });

      toast.success("Diagnosis updated with new symptoms");
      router.refresh();
      setIsEditingSymptoms(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to re-run diagnosis",
      );
    } finally {
      setIsReDiagnosing(false);
    }
  };

  const handleToggleEdit = () => {
    if (isEditingSymptoms) {
      setEditedSymptoms(symptomNames);
    }
    setIsEditingSymptoms(!isEditingSymptoms);
  };

  const handleLearnMore = async () => {
    if (explanation) {
      setIsExplanationOpen(true);
      return;
    }

    const diseaseName = consultation.predictedDisease;
    if (!diseaseName) {
      toast.error("No condition available to explain");
      return;
    }

    setIsLoadingExplanation(true);
    try {
      const response = await fetch(
        `/api/disease/${encodeURIComponent(diseaseName)}/explain`,
      );
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setExplanation(data);
      setIsExplanationOpen(true);
    } catch {
      toast.error("Could not load clinical reference. Please try again.");
    } finally {
      setIsLoadingExplanation(false);
    }
  };

  const topPredictions =
    (consultation.topPredictions as Array<{
      condition: string;
      probability: number;
    }>) || [];

  const patientName = consultation.patient?.name || "Unknown Patient";

  return (
    <>
      <div className="space-y-6">
        {/* Top Summary Strip */}
        <Card className="border-border/80 shadow-2xs">
          <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary text-sm font-semibold">
                {getInitials(patientName)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/patients/${consultation.patientId}`}
                    className="text-base font-semibold text-foreground hover:text-primary transition-colors truncate"
                  >
                    {patientName}
                  </Link>
                  {consultation.isEmergency && (
                    <Badge variant="destructive" className="text-[11px]">
                      <AlertTriangle className="h-3 w-3" />
                      Emergency Flag
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className={cn("font-medium", statusMeta.badgeClass)}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        statusMeta.dotClass,
                      )}
                    />
                    {statusMeta.label}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(consultation.createdAt).toLocaleString()}
                  </span>
                  {consultation.doctor && (
                    <span className="inline-flex items-center gap-1">
                      <Stethoscope className="h-3.5 w-3.5" />
                      Dr. {consultation.doctor.name}
                      {consultation.doctor.specialty &&
                        ` · ${consultation.doctor.specialty}`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link href={`/patients/${consultation.patientId}`}>
                <Button variant="outline" size="sm" className="h-8 text-xs">
                  <UserIcon className="mr-1.5 h-3.5 w-3.5" />
                  Patient Record
                </Button>
              </Link>
              <Link href={`/consultations/${consultation.id}/feedback`}>
                <Button variant="outline" size="sm" className="h-8 text-xs">
                  <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" />
                  {consultation.feedback ? "Edit Feedback" : "Give Feedback"}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Red Flag Alert */}
        {consultation.emergencySymptoms &&
          consultation.emergencySymptoms.length > 0 && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <h2 className="text-sm font-semibold">
                  Red Flag Symptoms Identified
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {consultation.emergencySymptoms.map((flag, index) => (
                  <Badge key={index} variant="destructive" className="text-xs">
                    <AlertTriangle className="h-3 w-3" />
                    {formatSymptomName(flag)}
                  </Badge>
                ))}
              </div>
            </div>
          )}

        {/* Main 2-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left: AI Output, Symptoms, Feedback (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* AI Diagnosis */}
            <Card className="border-border/80 shadow-2xs">
              <CardHeader className="pb-4 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Brain className="h-4 w-4 text-primary" />
                    AI Differential Assessment
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Calibrated prediction from presenting symptom vector
                  </CardDescription>
                </div>
                {consultation.predictedDisease && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLearnMore}
                    disabled={isLoadingExplanation}
                    className="h-8 text-xs shrink-0"
                  >
                    {isLoadingExplanation ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>
                        <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                        Clinical Reference
                      </>
                    )}
                  </Button>
                )}
              </CardHeader>

              <CardContent className="p-5 sm:p-6 space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Primary Predicted Condition
                  </p>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-2xl font-semibold tracking-tight">
                      {consultation.predictedDisease || "Not available"}
                    </p>
                    {consultation.confidence !== null && (
                      <span className="font-mono text-sm font-semibold tabular-nums text-primary">
                        {(consultation.confidence * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {consultation.confidence !== null && (
                    <Progress
                      value={consultation.confidence * 100}
                      className="h-2"
                    />
                  )}
                </div>

                {topPredictions.length > 0 && (
                  <div className="space-y-3 pt-5 border-t border-border/60">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Differential Ranking
                    </p>
                    <div className="space-y-3">
                      {topPredictions.map((pred, index) => (
                        <div key={index} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[11px] text-muted-foreground w-4">
                                0{index + 1}
                              </span>
                              <span className="font-medium truncate">
                                {pred.condition}
                              </span>
                            </div>
                            <span className="font-mono text-xs tabular-nums text-muted-foreground shrink-0">
                              {(pred.probability * 100).toFixed(1)}%
                            </span>
                          </div>
                          <Progress
                            value={pred.probability * 100}
                            className="h-1.5"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {featureContributions.length > 0 && (
                  <div className="space-y-3 pt-5 border-t border-border/60">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <BarChart3 className="h-3.5 w-3.5" />
                      Key Contributing Symptoms
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {featureContributions.slice(0, 6).map((item) => (
                        <div
                          key={item.symptom}
                          className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-medium truncate">
                              {formatSymptomName(item.symptom)}
                            </span>
                            <span className="font-mono tabular-nums text-muted-foreground">
                              {(item.importance * 100).toFixed(0)}%
                            </span>
                          </div>
                          <Progress
                            value={item.importance * 100}
                            className="h-1.5"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {explanationText && (
                  <div className="space-y-1.5 pt-5 border-t border-border/60">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Model Notes
                    </p>
                    <p className="text-sm text-foreground/90 leading-relaxed">
                      {explanationText}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Symptoms Card with inline Edit */}
            <Card className="border-border/80 shadow-2xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border/60">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    Documented Symptoms ({symptomNames.length})
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Edit symptoms to re-run triage and update differentials
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleEdit}
                  className="h-8 text-xs gap-1.5"
                >
                  {isEditingSymptoms ? (
                    <>
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </>
                  ) : (
                    <>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Symptoms
                    </>
                  )}
                </Button>
              </CardHeader>
              <CardContent className="p-5 sm:p-6">
                {isEditingSymptoms ? (
                  <SymptomSelector
                    symptoms={allSymptoms}
                    selectedSymptoms={editedSymptoms}
                    onToggle={(symptomName) => {
                      setEditedSymptoms((prev) =>
                        prev.includes(symptomName)
                          ? prev.filter((s) => s !== symptomName)
                          : [...prev, symptomName],
                      );
                    }}
                    onClearAll={() => setEditedSymptoms([])}
                    onSubmit={handleReDiagnose}
                    isLoading={isReDiagnosing}
                    selectedCount={editedSymptoms.length}
                    submitLabel="Re-run Diagnosis"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {symptomNames.length > 0 ? (
                      symptomNames.map((symptom) => (
                        <Badge
                          key={symptom}
                          variant="secondary"
                          className="text-xs py-1 px-2.5 h-auto"
                        >
                          {formatSymptomName(symptom)}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No symptoms recorded for this consultation.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recorded Feedback */}
            {consultation.feedback && (
              <Card className="border-border/80 shadow-2xs">
                <CardHeader className="pb-3 border-b border-border/60">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    {consultation.feedback.wasCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                    Clinician Feedback
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge
                      variant={
                        consultation.feedback.wasCorrect
                          ? "success"
                          : "destructive"
                      }
                    >
                      {consultation.feedback.wasCorrect
                        ? "AI Prediction Confirmed"
                        : "Corrected by Clinician"}
                    </Badge>
                    {consultation.feedback.confidenceRating && (
                      <Badge variant="outline" className="font-mono text-xs">
                        Clinician Confidence:{" "}
                        {consultation.feedback.confidenceRating}/5
                      </Badge>
                    )}
                  </div>
                  {consultation.feedback.actualDisease && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">
                        Final Condition:{" "}
                      </span>
                      <span className="font-medium text-foreground">
                        {consultation.feedback.actualDisease}
                      </span>
                    </p>
                  )}
                  {consultation.feedback.comments && (
                    <p className="text-sm text-muted-foreground leading-relaxed rounded-lg bg-muted/40 p-3">
                      {consultation.feedback.comments}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Sticky Clinical Review Form */}
          <div className="lg:col-span-1 lg:sticky lg:top-20">
            <Card className="border-border/80 shadow-2xs">
              <CardHeader className="pb-4 border-b border-border/60">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Clinical Review
                </CardTitle>
                <CardDescription className="text-xs">
                  Document your final impression and status
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="actualDiagnosis" className="text-xs">
                    Final Diagnosis (if different)
                  </Label>
                  <Input
                    id="actualDiagnosis"
                    placeholder="Enter confirmed diagnosis"
                    value={actualDiagnosis}
                    onChange={(e) => setActualDiagnosis(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-xs">
                    Consultation Status
                  </Label>
                  <Select
                    value={status}
                    onValueChange={(val) =>
                      setStatus(val as ConsultationStatus)
                    }
                  >
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes" className="text-xs">
                    Clinical Notes
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="Physical exam findings, plan, follow-up..."
                    rows={5}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button
                  onClick={handleSave}
                  disabled={isPending}
                  className="w-full"
                >
                  {isPending && (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  )}
                  {isPending ? "Saving..." : "Save Review"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Clinical Reference Dialog */}
      <Dialog open={isExplanationOpen} onOpenChange={setIsExplanationOpen}>
        <DialogContent className="max-w-2xl max-h-[82vh] overflow-y-auto">
          <DialogHeader className="pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-[11px]">
                Clinical Reference
              </Badge>
              {explanation?.category && (
                <Badge variant="outline" className="text-[11px]">
                  {explanation.category}
                </Badge>
              )}
            </div>
            <DialogTitle className="text-xl font-semibold pt-1">
              {explanation?.name || consultation.predictedDisease || "Condition"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              AI-synthesized clinical summary for educational and decision-support
              review.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {explanation?.description && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Overview
                </h4>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {explanation.description}
                </p>
              </div>
            )}
            {explanation?.symptoms && explanation.symptoms.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Common Presentations
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {explanation.symptoms.map((symptom) => (
                    <Badge key={symptom} variant="secondary">
                      {symptom}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {explanation?.treatment && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Typical Management
                </h4>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {explanation.treatment}
                </p>
              </div>
            )}
            {explanation?.specialist && (
              <div className="rounded-lg border border-border/70 bg-muted/30 p-3.5 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Recommended Specialist
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {explanation.specialist}
                </span>
              </div>
            )}
            {!explanation && (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No reference details available.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
