"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  MoreHorizontal,
  Search,
  Eye,
  Stethoscope,
  Archive,
  ArchiveRestore,
  Users,
  X,
  Calendar,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { archivePatient, unarchivePatient } from "@/actions/patients";
import { toast } from "sonner";
import Link from "next/link";
import type { Patient } from "@prisma/client";
import { AddPatientButton } from "./add-patient-button";
import { formatBloodType, formatGender, getInitials } from "@/lib/clinical";

type PatientWithLastVisit = Patient & {
  consultations: { createdAt: Date }[];
};

interface PatientsTableProps {
  patients: PatientWithLastVisit[];
  total: number;
  totalPages: number;
  currentPage: number;
  search: string;
  showArchived: boolean;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

export function PatientsTable({
  patients,
  total,
  totalPages,
  currentPage,
  search: initialSearch,
  showArchived,
}: PatientsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(initialSearch);

  const debouncedSearch = useDebounce(searchValue, 300);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    } else {
      params.delete("search");
    }
    params.set("page", "1");

    if (debouncedSearch !== initialSearch) {
      startTransition(() => {
        router.push(`/patients?${params.toString()}`);
      });
    }
  }, [debouncedSearch, initialSearch, router, searchParams]);

  const toggleShowArchived = () => {
    const params = new URLSearchParams(searchParams);
    if (showArchived) {
      params.delete("showArchived");
    } else {
      params.set("showArchived", "true");
    }
    params.set("page", "1");
    router.push(`/patients?${params.toString()}`);
  };

  const handleArchive = (patientId: string) => {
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

  const handleUnarchive = (patientId: string) => {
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

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams);
    if (searchValue) params.set("search", searchValue);
    params.set("page", String(page));
    router.push(`/patients?${params.toString()}`);
  };

  const clearSearch = () => {
    setSearchValue("");
    const params = new URLSearchParams(searchParams);
    params.delete("search");
    params.set("page", "1");
    router.push(`/patients?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or phone..."
              className="pl-9 pr-8 h-9 bg-card"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              aria-label="Search patients"
            />
            {searchValue && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Button
            type="button"
            variant={showArchived ? "secondary" : "outline"}
            size="sm"
            onClick={toggleShowArchived}
            className={cn(
              "h-9 gap-1.5 text-xs",
              showArchived && "border-primary/30 text-primary bg-primary/10 hover:bg-primary/15",
            )}
          >
            <Archive className="h-3.5 w-3.5" />
            {showArchived ? "Including Archived" : "Show Archived"}
          </Button>

          {isPending && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        <p className="text-xs text-muted-foreground font-mono tabular-nums">
          {patients.length} of {total} shown
        </p>
      </div>

      {/* Empty State */}
      {patients.length === 0 ? (
        <Card className="border-border/80 shadow-2xs">
          <CardContent className="py-16 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
              <Users className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold">No patients found</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {searchValue
                  ? `No patient records match "${searchValue}". Try adjusting your search.`
                  : "Add your first patient record to start running AI-assisted triage."}
              </p>
            </div>
            <div className="pt-1 flex items-center justify-center gap-2">
              {searchValue ? (
                <Button variant="outline" size="sm" onClick={clearSearch}>
                  Clear Search
                </Button>
              ) : (
                <AddPatientButton />
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/35 hover:bg-muted/35">
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Patient
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Demographics
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Blood Type
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Last Visit
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="text-right font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((patient) => (
                  <TableRow
                    key={patient.id}
                    onClick={() => router.push(`/patients/${patient.id}`)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-xs font-semibold text-foreground">
                          {getInitials(patient.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {patient.name}
                          </p>
                          {(patient.email || patient.phone) && (
                            <p className="text-xs text-muted-foreground truncate">
                              {patient.email || patient.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <span className="tabular-nums">
                        {patient.age !== null && patient.age !== undefined
                          ? `${patient.age}y`
                          : "—"}
                      </span>
                      <span className="mx-1.5 text-border">·</span>
                      <span>{formatGender(patient.gender)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatBloodType(patient.bloodType)}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground font-mono tabular-nums">
                      {patient.consultations[0]
                        ? new Date(
                            patient.consultations[0].createdAt,
                          ).toLocaleDateString()
                        : "Never"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={patient.isArchived ? "secondary" : "success"}
                      >
                        {patient.isArchived ? "Archived" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "icon-sm" }),
                            "cursor-pointer text-muted-foreground hover:text-foreground",
                          )}
                          aria-label={`Actions for ${patient.name}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem>
                            <Link
                              href={`/patients/${patient.id}`}
                              className="flex w-full items-center"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Record
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Link
                              href={`/diagnosis/new?patientId=${patient.id}`}
                              className="flex w-full items-center"
                            >
                              <Stethoscope className="mr-2 h-4 w-4" />
                              New Diagnosis
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {!patient.isArchived ? (
                            <DropdownMenuItem
                              onClick={() => handleArchive(patient.id)}
                              disabled={isPending}
                              className="flex w-full items-center text-muted-foreground"
                            >
                              <Archive className="mr-2 h-4 w-4" />
                              Archive
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => handleUnarchive(patient.id)}
                              disabled={isPending}
                              className="flex w-full items-center"
                            >
                              <ArchiveRestore className="mr-2 h-4 w-4" />
                              Restore
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {patients.map((patient) => (
              <Link
                key={patient.id}
                href={`/patients/${patient.id}`}
                className="block rounded-xl border border-border/80 bg-card p-4 shadow-2xs hover:border-border transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-xs font-semibold">
                      {getInitials(patient.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">
                        {patient.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {patient.age ? `${patient.age}y` : "Age —"} ·{" "}
                        {formatGender(patient.gender)} ·{" "}
                        {formatBloodType(patient.bloodType)}
                      </p>
                    </div>
                  </div>
                  <Badge variant={patient.isArchived ? "secondary" : "success"}>
                    {patient.isArchived ? "Archived" : "Active"}
                  </Badge>
                </div>
                <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="h-3 w-3" />
                    Last visit:{" "}
                    {patient.consultations[0]
                      ? new Date(
                          patient.consultations[0].createdAt,
                        ).toLocaleDateString()
                      : "Never"}
                  </span>
                  <span className="text-primary font-medium">View →</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
          <span className="text-xs text-muted-foreground font-mono tabular-nums">
            Page {currentPage} of {totalPages}
          </span>
          <Pagination className="w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => currentPage > 1 && goToPage(currentPage - 1)}
                  className={cn(
                    "cursor-pointer",
                    currentPage <= 1 && "pointer-events-none opacity-40",
                  )}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      isActive={page === currentPage}
                      onClick={() => goToPage(page)}
                      className="cursor-pointer"
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  onClick={() =>
                    currentPage < totalPages && goToPage(currentPage + 1)
                  }
                  className={cn(
                    "cursor-pointer",
                    currentPage >= totalPages &&
                      "pointer-events-none opacity-40",
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
