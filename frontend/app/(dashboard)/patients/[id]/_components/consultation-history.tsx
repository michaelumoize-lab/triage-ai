import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Stethoscope,
  Calendar,
  Activity,
  AlertTriangle,
  ChevronRight,
  Plus,
} from "lucide-react";
import type { Consultation } from "@prisma/client";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { STATUS_META, type ConsultationStatus } from "@/lib/clinical";

interface ConsultationHistoryProps {
  consultations: Consultation[];
  patientId?: string;
}

export function ConsultationHistory({
  consultations,
  patientId,
}: ConsultationHistoryProps) {
  return (
    <Card className="border-border/80 shadow-2xs">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border/60">
        <div>
          <CardTitle className="text-base font-semibold">
            Consultation History
          </CardTitle>
          <CardDescription className="text-xs mt-0.5">
            {consultations.length}{" "}
            {consultations.length === 1 ? "record" : "records"} on file
          </CardDescription>
        </div>
        {patientId && (
          <Link href={`/diagnosis/new?patientId=${patientId}`}>
            <Button variant="outline" size="sm" className="h-8 text-xs">
              <Plus className="mr-1 h-3.5 w-3.5" />
              Diagnose
            </Button>
          </Link>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {consultations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground mb-3">
              <Stethoscope className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No consultations yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Start a new triage assessment to record symptoms and diagnoses.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {consultations.map((consultation) => {
              const statusKey =
                (consultation.status as ConsultationStatus) || "PENDING";
              const statusMeta = STATUS_META[statusKey] ?? STATUS_META.PENDING;

              return (
                <Link
                  key={consultation.id}
                  href={`/consultations/${consultation.id}`}
                  className="group flex items-center justify-between gap-4 px-5 py-4 hover:bg-muted/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-medium text-sm text-foreground truncate">
                        {consultation.predictedDisease || "Awaiting diagnosis"}
                      </span>
                      {consultation.isEmergency && (
                        <Badge
                          variant="destructive"
                          className="h-4.5 px-1.5 text-[10px]"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Emergency
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground pl-6">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {new Date(consultation.createdAt).toLocaleDateString()}
                      </span>
                      {consultation.confidence !== null && (
                        <span className="font-mono tabular-nums">
                          Confidence: {(consultation.confidence * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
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
                    <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
