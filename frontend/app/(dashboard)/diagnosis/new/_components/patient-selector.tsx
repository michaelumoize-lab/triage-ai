"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, User, Check, X, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBloodType, formatGender, getInitials } from "@/lib/clinical";
import type { Patient } from "@prisma/client";

interface PatientSelectorProps {
  patients: Patient[];
  onSelect: (patientId: string) => void;
  preselectedId?: string | null;
}

export function PatientSelector({
  patients,
  onSelect,
  preselectedId,
}: PatientSelectorProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    preselectedId || null,
  );

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(search.toLowerCase()) ||
      patient.email?.toLowerCase().includes(search.toLowerCase()) ||
      patient.phone?.includes(search),
  );

  const handleSelect = (patientId: string) => {
    setSelectedId(patientId);
    onSelect(patientId);
  };

  if (patients.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-12 px-6 text-center space-y-3">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
          <User className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">No patients found</p>
          <p className="text-xs text-muted-foreground">
            Create a patient record first to begin an AI triage assessment.
          </p>
        </div>
        <Link href="/patients">
          <Button size="sm" variant="outline">
            Go to Patients
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search patients by name, email, or phone..."
          className="pl-9 pr-8 h-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear patient search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
        {filteredPatients.map((patient) => {
          const isSelected = selectedId === patient.id;
          return (
            <button
              key={patient.id}
              type="button"
              onClick={() => handleSelect(patient.id)}
              className={cn(
                "group flex items-center gap-3 p-3.5 text-left rounded-xl border transition-all",
                isSelected
                  ? "border-primary bg-primary/[0.06] shadow-2xs"
                  : "border-border/70 bg-background hover:border-primary/40 hover:bg-muted/35",
              )}
            >
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  isSelected
                    ? "border-primary/30 bg-primary/15 text-primary"
                    : "border-border bg-muted/60 text-foreground",
                )}
              >
                {getInitials(patient.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">
                  {patient.name}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {patient.age !== null && patient.age !== undefined
                    ? `${patient.age}y`
                    : "Age —"}
                  {" · "}
                  {formatGender(patient.gender)}
                  {patient.bloodType && patient.bloodType !== "UNKNOWN"
                    ? ` · ${formatBloodType(patient.bloodType)}`
                    : ""}
                </p>
              </div>
              {isSelected ? (
                <Check className="h-4 w-4 text-primary shrink-0" />
              ) : (
                <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {filteredPatients.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          No patients match &ldquo;{search}&rdquo;.
        </p>
      )}
    </div>
  );
}
