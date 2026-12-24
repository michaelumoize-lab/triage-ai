import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, Mail, MapPin, AlertCircle, Pill, HeartPulse } from "lucide-react";
import type { Patient } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

interface PatientInfoProps {
  patient: Patient;
}

export function PatientInfo({ patient }: PatientInfoProps) {
  const hasContactInfo = patient.phone || patient.email || patient.address;
  const chronicConditions = (patient.chronicConditions as string[]) || [];
  const medications = (patient.medications as string[]) || [];
  const hasMedicalInfo =
    Boolean(patient.allergies) ||
    chronicConditions.length > 0 ||
    medications.length > 0;

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardHeader className="pb-4 border-b border-border/60">
        <CardTitle className="text-base font-semibold">
          Clinical Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-6">
        {/* Contact Details */}
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Contact Details
          </p>
          {hasContactInfo ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {patient.phone && (
                <div className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-sm">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate font-mono text-xs">
                    {patient.phone}
                  </span>
                </div>
              )}
              {patient.email && (
                <div className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-sm">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate text-xs">{patient.email}</span>
                </div>
              )}
              {patient.address && (
                <div className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-sm sm:col-span-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-xs">{patient.address}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No contact details recorded.
            </p>
          )}
        </div>

        {/* Medical History */}
        <div className="space-y-4 pt-5 border-t border-border/60">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Medical Background
          </p>

          {hasMedicalInfo ? (
            <div className="space-y-4">
              {patient.allergies && (
                <div className="rounded-lg border border-destructive/25 bg-destructive/[0.05] p-3.5 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Known Allergies
                  </div>
                  <p className="text-sm text-foreground pl-5.5">
                    {patient.allergies}
                  </p>
                </div>
              )}

              {chronicConditions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <HeartPulse className="h-3.5 w-3.5" />
                    Chronic Conditions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {chronicConditions.map((condition, index) => (
                      <Badge key={index} variant="secondary">
                        {condition}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {medications.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Pill className="h-3.5 w-3.5" />
                    Current Medications
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {medications.map((medication, index) => (
                      <Badge key={index} variant="outline">
                        {medication}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No allergies, chronic conditions, or medications recorded.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
