"use client";

import { Button } from "@/components/ui/button";
import { Save, RotateCcw, Loader2 } from "lucide-react";

interface DiagnosisActionsProps {
  onSave: () => void;
  onRetry: () => void;
  isSaving: boolean;
}

export function DiagnosisActions({
  onSave,
  onRetry,
  isSaving,
}: DiagnosisActionsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-5 py-4 shadow-2xs">
      <p className="text-xs text-muted-foreground">
        Save this assessment to attach it to the patient&apos;s consultation
        history.
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isSaving}
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Start Over
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={isSaving}
          className="min-w-[150px]"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save Consultation
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
