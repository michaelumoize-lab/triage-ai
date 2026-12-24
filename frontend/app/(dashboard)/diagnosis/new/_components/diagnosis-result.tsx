"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Activity,
  Stethoscope,
  Loader2,
  BookOpen,
  ShieldAlert,
  BarChart3,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TRIAGE_META,
  formatSymptomName,
  type TriageLevel,
} from "@/lib/clinical";
import { toast } from "sonner";

interface DiagnosisResultProps {
  result: {
    patient_id: string;
    triage_level: TriageLevel;
    primary_diagnosis: {
      condition: string;
      probability: number;
    };
    differential_diagnoses: {
      condition: string;
      probability: number;
    }[];
    red_flags: string[];
    recommended_specialist: string;
    confidence_score: number;
    treatment_urgency?: string;
    feature_contributions?: {
      symptom: string;
      importance: number;
    }[];
  };
}

interface DiseaseExplanation {
  name: string;
  description: string;
  treatment: string;
  symptoms: string[];
  specialist: string;
  category?: string | null;
}

export function DiagnosisResult({ result }: DiagnosisResultProps) {
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [explanation, setExplanation] = useState<DiseaseExplanation | null>(
    null,
  );
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);

  const triage = TRIAGE_META[result.triage_level] ?? TRIAGE_META.non_urgent;

  const handleLearnMore = async () => {
    if (explanation) {
      setIsExplanationOpen(true);
      return;
    }

    setIsLoadingExplanation(true);
    try {
      const response = await fetch(
        `/api/disease/${encodeURIComponent(result.primary_diagnosis.condition)}/explain`,
      );
      if (!response.ok) {
        throw new Error("Failed to fetch explanation");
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

  return (
    <>
      <div className="space-y-5">
        {/* Triage Acuity Banner */}
        <div
          className={cn(
            "rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
            triage.bannerClass,
          )}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn("font-mono font-semibold", triage.badgeClass)}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", triage.dotClass)} />
                {triage.esiCode}
              </Badge>
              <span className="text-xs font-medium uppercase tracking-wider opacity-80">
                Clinical Triage Level
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
              {triage.label}
            </h2>
            <p className="text-sm opacity-85">
              {result.treatment_urgency || triage.description}
            </p>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-current/15 bg-background/60">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        {/* Red Flags Alert */}
        {result.red_flags.length > 0 && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <h3 className="text-sm font-semibold">
                Red Flag Symptoms Detected ({result.red_flags.length})
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {result.red_flags.map((flag, index) => (
                <Badge key={index} variant="destructive" className="text-xs">
                  <AlertTriangle className="h-3 w-3" />
                  {formatSymptomName(flag)}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Executive 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Primary + Differentials (2 cols) */}
          <div className="lg:col-span-2 space-y-5">
            {/* Primary Diagnosis */}
            <Card className="border-border/80 shadow-2xs">
              <CardHeader className="pb-3 border-b border-border/60 flex flex-row items-start justify-between gap-4 space-y-0">
                <div>
                  <CardDescription className="text-xs uppercase tracking-wider font-medium">
                    Primary Hypothesis
                  </CardDescription>
                  <CardTitle className="text-xl sm:text-2xl font-semibold mt-1">
                    {result.primary_diagnosis.condition}
                  </CardTitle>
                </div>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  Confidence {(result.confidence_score * 100).toFixed(0)}%
                </Badge>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">
                      Calibrated Probability
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {(result.primary_diagnosis.probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <Progress
                    value={result.primary_diagnosis.probability * 100}
                    className="h-2"
                  />
                </div>

                <div className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLearnMore}
                    disabled={isLoadingExplanation}
                    className="h-8 text-xs"
                  >
                    {isLoadingExplanation ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Loading reference...
                      </>
                    ) : (
                      <>
                        <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                        Open Clinical Reference
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Differential Diagnoses */}
            <Card className="border-border/80 shadow-2xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-muted-foreground" />
                  Differential Diagnoses
                </CardTitle>
                <CardDescription className="text-xs">
                  Top ranked candidate conditions by calibrated probability
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-3.5">
                {result.differential_diagnoses.map((dx, index) => (
                  <div key={index} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] text-muted-foreground w-4">
                          0{index + 1}
                        </span>
                        <span className="font-medium truncate">
                          {dx.condition}
                        </span>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground shrink-0">
                        {(dx.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={dx.probability * 100} className="h-1.5" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar: Specialist + Feature Contributions */}
          <div className="space-y-5">
            {result.recommended_specialist && (
              <Card className="border-border/80 shadow-2xs">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs uppercase tracking-wider font-medium">
                    Recommended Routing
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {result.recommended_specialist}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Suggested specialty consult
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {result.feature_contributions &&
              result.feature_contributions.length > 0 && (
                <Card className="border-border/80 shadow-2xs">
                  <CardHeader className="pb-3 border-b border-border/60">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                      Contributing Symptoms
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Normalized feature importance
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3">
                    {result.feature_contributions.slice(0, 6).map((item) => (
                      <div key={item.symptom} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-medium truncate">
                            {formatSymptomName(item.symptom)}
                          </span>
                          <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                            {(item.importance * 100).toFixed(0)}%
                          </span>
                        </div>
                        <Progress
                          value={item.importance * 100}
                          className="h-1.5"
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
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
              {explanation?.name || result.primary_diagnosis.condition}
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
