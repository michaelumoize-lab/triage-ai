"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PatientSelector } from "./patient-selector";
import { SymptomSelector } from "./symptom-selector";
import { DiagnosisResult } from "./diagnosis-result";
import { DiagnosisActions } from "./diagnosis-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, User, Stethoscope, Activity, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatGender, getInitials } from "@/lib/clinical";
import type { Patient, Symptom } from "@prisma/client";

interface DiagnosisFormProps {
  patients: Patient[];
  symptoms: Symptom[];
  preselectedPatientId: string | null;
  doctorId: string;
}

interface DiagnosisItem {
  condition: string;
  probability: number;
}

interface DiagnosisResponse {
  patient_id: string;
  triage_level:
    | "immediate"
    | "emergency"
    | "urgent"
    | "semi_urgent"
    | "non_urgent";
  primary_diagnosis: DiagnosisItem;
  differential_diagnoses: DiagnosisItem[];
  red_flags: string[];
  recommended_specialist: string;
  confidence_score: number;
  treatment_urgency?: string;
  feature_contributions?: {
    symptom: string;
    importance: number;
  }[];
}

type DiagnoseRequestPayload = {
  patient_id: string;
  symptoms: string[];
  age?: number | null;
  gender?: string | null;
  duration_days?: number | null;
  red_flags?: string[];
};

const STEPS = [
  { id: "select", label: "Select Patient", icon: User },
  { id: "symptoms", label: "Presenting Symptoms", icon: Stethoscope },
  { id: "result", label: "Triage & Differential", icon: Activity },
] as const;

export function DiagnosisForm({
  patients,
  symptoms,
  preselectedPatientId,
}: DiagnosisFormProps) {
  const router = useRouter();
  const hasValidPreselected = Boolean(
    preselectedPatientId && patients.some((p) => p.id === preselectedPatientId),
  );

  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    hasValidPreselected ? preselectedPatientId : null,
  );
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [step, setStep] = useState<"select" | "symptoms" | "result">(
    hasValidPreselected ? "symptoms" : "select",
  );
  const [isSaving, setIsSaving] = useState(false);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const diagnosisMutation = useMutation({
    mutationFn: async () => {
      const payload: DiagnoseRequestPayload = {
        patient_id: selectedPatientId!,
        symptoms: selectedSymptoms,
      };

      if (selectedPatient) {
        if (selectedPatient.age !== null && selectedPatient.age !== undefined) {
          payload.age = selectedPatient.age;
        }
        if (selectedPatient.gender) {
          payload.gender = selectedPatient.gender;
        }
      }

      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Diagnosis failed");
      }

      return response.json() as Promise<DiagnosisResponse>;
    },
    onSuccess: (data) => {
      setResult(data);
      setStep("result");
      toast.success("Clinical assessment complete");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to run diagnosis");
    },
  });

  const handlePatientSelect = (patientId: string) => {
    setSelectedPatientId(patientId);
    setStep("symptoms");
  };

  const handleSymptomsSubmit = () => {
    if (selectedSymptoms.length === 0) {
      toast.error("Please select at least one symptom");
      return;
    }
    diagnosisMutation.mutate();
  };

  const handleReset = () => {
    setResult(null);
    setSelectedSymptoms([]);
    setStep("select");
  };

  const handleSave = async () => {
    if (!result || !selectedPatientId || isSaving) return;

    setIsSaving(true);
    try {
      const response = await fetch("/api/diagnosis/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatientId,
          symptoms: selectedSymptoms,
          predictedDisease: result.primary_diagnosis.condition,
          confidence: result.primary_diagnosis.probability,
          topPredictions: result.differential_diagnoses,
          explanation: result.feature_contributions || [],
          isEmergency:
            result.triage_level === "immediate" ||
            result.triage_level === "emergency",
          emergencySymptoms: result.red_flags || [],
          status: "COMPLETED",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save diagnosis");
      }

      toast.success("Consultation saved to patient record");
      router.push(`/patients/${selectedPatientId}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save diagnosis",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const currentStepIdx = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <nav aria-label="Assessment progress">
        <ol className="grid grid-cols-3 gap-2 sm:gap-4 rounded-xl border border-border/80 bg-card p-2 shadow-2xs">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isCompleted = idx < currentStepIdx;
            const isActive = idx === currentStepIdx;
            const isClickable =
              (s.id === "select" && step !== "select") ||
              (s.id === "symptoms" && step === "result" && Boolean(selectedPatientId));

            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && setStep(s.id)}
                  className={cn(
                    "w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors",
                    isActive && "bg-primary/10 text-primary",
                    isCompleted && "text-foreground hover:bg-muted/60",
                    !isActive && !isCompleted && "text-muted-foreground",
                    isClickable ? "cursor-pointer" : "cursor-default",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold border transition-colors",
                      isCompleted &&
                        "bg-primary border-primary text-primary-foreground",
                      isActive &&
                        "border-primary bg-background text-primary",
                      !isActive &&
                        !isCompleted &&
                        "border-border bg-muted/50 text-muted-foreground",
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <span className="font-mono text-[11px]">{idx + 1}</span>
                    )}
                  </span>
                  <div className="min-w-0 hidden sm:block">
                    <p className="text-xs font-medium truncate">{s.label}</p>
                  </div>
                  <Icon className="h-4 w-4 sm:hidden shrink-0" />
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step 1: Patient Selection */}
      {step === "select" && (
        <Card className="border-border/80 shadow-2xs">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold">Select Patient</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Choose the patient for this clinical evaluation. Demographics
                will be included automatically.
              </p>
            </div>
            <PatientSelector
              patients={patients}
              onSelect={handlePatientSelect}
              preselectedId={selectedPatientId}
            />
          </CardContent>
        </Card>
      )}

      {/* Step 2: Symptoms */}
      {step === "symptoms" && (
        <div className="space-y-4">
          {selectedPatient && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary text-xs font-semibold">
                  {getInitials(selectedPatient.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {selectedPatient.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedPatient.age !== null &&
                    selectedPatient.age !== undefined
                      ? `${selectedPatient.age} yrs`
                      : "Age unknown"}
                    {" · "}
                    {formatGender(selectedPatient.gender)}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setStep("select")}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Change Patient
              </Button>
            </div>
          )}

          <SymptomSelector
            symptoms={symptoms}
            selectedSymptoms={selectedSymptoms}
            onToggle={(symptomName) => {
              setSelectedSymptoms((prev) =>
                prev.includes(symptomName)
                  ? prev.filter((s) => s !== symptomName)
                  : [...prev, symptomName],
              );
            }}
            onClearAll={() => setSelectedSymptoms([])}
            onSubmit={handleSymptomsSubmit}
            isLoading={diagnosisMutation.isPending}
            selectedCount={selectedSymptoms.length}
          />
        </div>
      )}

      {/* Step 3: Result */}
      {step === "result" && result && (
        <div className="space-y-6">
          <DiagnosisResult result={result} />

          <DiagnosisActions
            onSave={handleSave}
            onRetry={handleReset}
            isSaving={isSaving}
          />
        </div>
      )}
    </div>
  );
}
