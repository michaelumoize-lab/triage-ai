"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, X, Check, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  SYMPTOM_CATEGORIES,
  categorizeSymptom,
  formatSymptomName,
  type SymptomCategory,
} from "@/lib/clinical";
import type { Symptom } from "@prisma/client";

interface SymptomSelectorProps {
  symptoms: Symptom[];
  selectedSymptoms: string[];
  onToggle: (symptomName: string) => void;
  onClearAll?: () => void;
  onSubmit: () => void;
  isLoading: boolean;
  selectedCount: number;
  submitLabel?: string;
}

export function SymptomSelector({
  symptoms,
  selectedSymptoms,
  onToggle,
  onClearAll,
  onSubmit,
  isLoading,
  selectedCount,
  submitLabel = "Analyze Symptoms",
}: SymptomSelectorProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<SymptomCategory>("All");

  const categorized = useMemo(
    () =>
      symptoms.map((symptom) => ({
        ...symptom,
        displayName: formatSymptomName(symptom.name),
        category: categorizeSymptom(symptom.name),
      })),
    [symptoms],
  );

  const filteredSymptoms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categorized.filter((symptom) => {
      if (activeCategory !== "All" && symptom.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        symptom.displayName.toLowerCase().includes(q) ||
        symptom.name.toLowerCase().includes(q)
      );
    });
  }, [categorized, activeCategory, search]);

  const handleClearAll = () => {
    if (onClearAll) {
      onClearAll();
    } else {
      selectedSymptoms.forEach((s) => onToggle(s));
    }
  };

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardContent className="p-5 sm:p-6 space-y-5">
        {/* Selected Symptoms Tray */}
        {selectedSymptoms.length > 0 && (
          <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Selected Symptoms ({selectedSymptoms.length})
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedSymptoms.map((symptomName) => (
                <Badge
                  key={symptomName}
                  variant="default"
                  className="pl-2.5 pr-1.5 py-0.5 h-6 gap-1 text-xs font-medium"
                >
                  <span>{formatSymptomName(symptomName)}</span>
                  <button
                    type="button"
                    onClick={() => onToggle(symptomName)}
                    className="rounded-full p-0.5 hover:bg-primary-foreground/20 transition-colors"
                    aria-label={`Remove ${formatSymptomName(symptomName)}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Search & Category Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search 132 clinical symptoms (e.g. chest pain, fever, rash)..."
              className="pl-9 pr-8 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear symptom search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SYMPTOM_CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors border",
                    isActive
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Count Bar */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            Showing {filteredSymptoms.length} of {symptoms.length} symptoms
          </span>
          <span className="font-mono tabular-nums">
            {selectedCount} selected
          </span>
        </div>

        {/* Symptoms Chip Grid */}
        <div className="flex flex-wrap gap-2 max-h-80 overflow-y-auto rounded-xl border border-border/60 bg-muted/20 p-3">
          {filteredSymptoms.map((symptom) => {
            const isSelected = selectedSymptoms.includes(symptom.name);
            return (
              <button
                key={symptom.id}
                type="button"
                onClick={() => onToggle(symptom.name)}
                aria-pressed={isSelected}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                    : "border-border/70 bg-card text-foreground/90 hover:border-primary/40 hover:bg-accent/60",
                )}
              >
                {isSelected && <Check className="h-3 w-3 shrink-0" />}
                <span>{symptom.displayName}</span>
              </button>
            );
          })}

          {filteredSymptoms.length === 0 && (
            <div className="w-full py-10 text-center space-y-1">
              <p className="text-sm font-medium text-foreground">
                No matching symptoms
              </p>
              <p className="text-xs text-muted-foreground">
                Try switching to &ldquo;All&rdquo; categories or clearing your
                search.
              </p>
            </div>
          )}
        </div>

        {/* Submit Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/60">
          <p className="text-xs text-muted-foreground">
            Select all relevant symptoms for higher calibration accuracy.
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              disabled={selectedCount === 0 || isLoading}
            >
              Clear
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onSubmit}
              disabled={selectedCount === 0 || isLoading}
              className="min-w-[160px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {submitLabel}
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
