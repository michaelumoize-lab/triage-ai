"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Stethoscope,
  Archive,
  ArchiveRestore,
  Pencil,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { archivePatient, unarchivePatient } from "@/actions/patients";
import Link from "next/link";

interface PatientActionsProps {
  patientId: string;
  isArchived: boolean;
}

export function PatientActions({ patientId, isArchived }: PatientActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleArchive = () => {
    startTransition(async () => {
      try {
        await archivePatient(patientId);
        toast.success("Patient archived");
        router.refresh();
      } catch {
        toast.error("Failed to archive patient");
      }
    });
  };

  const handleUnarchive = () => {
    startTransition(async () => {
      try {
        await unarchivePatient(patientId);
        toast.success("Patient restored from archive");
        router.refresh();
      } catch {
        toast.error("Failed to restore patient");
      }
    });
  };

  return (
    <Card className="border-border/80 shadow-2xs">
      <CardHeader className="pb-3 border-b border-border/60">
        <CardTitle className="text-base font-semibold">Actions</CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-2.5">
        <Link
          href={`/diagnosis/new?patientId=${patientId}`}
          className="block w-full"
        >
          <Button className="w-full justify-start h-9">
            <Stethoscope className="mr-2 h-4 w-4" />
            New Diagnosis
          </Button>
        </Link>

        <Link href={`/patients/${patientId}/edit`} className="block w-full">
          <Button variant="outline" className="w-full justify-start h-9">
            <Pencil className="mr-2 h-4 w-4" />
            Edit Record
          </Button>
        </Link>

        <div className="pt-2 border-t border-border/60">
          {!isArchived ? (
            <Button
              variant="ghost"
              className="w-full justify-start h-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={handleArchive}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Archive className="mr-2 h-4 w-4" />
              )}
              {isPending ? "Archiving..." : "Archive Patient"}
            </Button>
          ) : (
            <Button
              variant="outline"
              className="w-full justify-start h-9"
              onClick={handleUnarchive}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArchiveRestore className="mr-2 h-4 w-4" />
              )}
              {isPending ? "Restoring..." : "Restore Patient"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
