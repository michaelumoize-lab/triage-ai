import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Droplets, User } from "lucide-react";
import { formatBloodType, formatGender, getInitials } from "@/lib/clinical";
import type { Patient } from "@prisma/client";

interface PatientHeaderProps {
  patient: Patient & {
    consultations: { createdAt: Date }[];
  };
}

export function PatientHeader({ patient }: PatientHeaderProps) {
  const lastVisit = patient.consultations[0]?.createdAt;

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary text-sm font-semibold">
              {getInitials(patient.name)}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight truncate">
                  {patient.name}
                </h1>
                <Badge variant={patient.isArchived ? "secondary" : "success"}>
                  {patient.isArchived ? "Archived" : "Active"}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  {patient.age !== null && patient.age !== undefined
                    ? `${patient.age} yrs`
                    : "Age unknown"}
                  <span aria-hidden="true">·</span>
                  {formatGender(patient.gender)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5" />
                  Blood:{" "}
                  <span className="font-mono font-medium text-foreground">
                    {formatBloodType(patient.bloodType)}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-muted-foreground/80">
                  #{patient.id.slice(-8)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-row sm:flex-col gap-4 sm:gap-1.5 sm:text-right text-xs text-muted-foreground border-t sm:border-t-0 pt-3 sm:pt-0 border-border/60">
            <div className="inline-flex sm:justify-end items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Added</span>
              <span className="font-mono tabular-nums text-foreground">
                {new Date(patient.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="inline-flex sm:justify-end items-center gap-1.5">
              <span>Last visit</span>
              <span className="font-mono tabular-nums text-foreground">
                {lastVisit ? new Date(lastVisit).toLocaleDateString() : "Never"}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
