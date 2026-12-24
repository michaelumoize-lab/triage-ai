"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MoreHorizontal,
  Search,
  Eye,
  Calendar,
  Activity,
  AlertTriangle,
  X,
  Plus,
  ArrowUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STATUS_META,
  getInitials,
  type ConsultationStatus,
} from "@/lib/clinical";
import Link from "next/link";
import type { Consultation, Patient } from "@prisma/client";

type ConsultationWithPatient = Consultation & {
  patient: Pick<Patient, "id" | "name" | "gender" | "age"> | null;
};

interface ConsultationsTableProps {
  consultations: ConsultationWithPatient[];
}

type SortKey = "newest" | "oldest" | "confidence";

export function ConsultationsTable({ consultations }: ConsultationsTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ConsultationStatus | "ALL">(
    "ALL",
  );
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = consultations.filter((consultation) => {
      if (statusFilter !== "ALL" && consultation.status !== statusFilter) {
        return false;
      }
      if (emergencyOnly && !consultation.isEmergency) {
        return false;
      }
      if (q) {
        const patientName = consultation.patient?.name?.toLowerCase() || "";
        const disease = consultation.predictedDisease?.toLowerCase() || "";
        return patientName.includes(q) || disease.includes(q);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "confidence") {
        return (b.confidence ?? 0) - (a.confidence ?? 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [consultations, search, statusFilter, emergencyOnly, sortBy]);

  if (consultations.length === 0) {
    return (
      <Card className="border-border/80 shadow-2xs">
        <CardContent className="py-16 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground">
            <Activity className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold">No diagnoses yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Start a new clinical assessment to build your consultation history.
            </p>
          </div>
          <Link href="/diagnosis/new">
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              New Diagnosis
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patient or condition..."
              className="pl-9 pr-8 h-9 bg-card"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) =>
              setStatusFilter(val as ConsultationStatus | "ALL")
            }
          >
            <SelectTrigger className="w-[150px] h-9 bg-card text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(val) => setSortBy(val as SortKey)}
          >
            <SelectTrigger className="w-[165px] h-9 bg-card text-xs">
              <ArrowUpDown className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="confidence">Highest confidence</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant={emergencyOnly ? "destructive" : "outline"}
            size="sm"
            onClick={() => setEmergencyOnly((prev) => !prev)}
            className="h-9 gap-1.5 text-xs"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Emergency Only
          </Button>
        </div>

        <span className="text-xs text-muted-foreground font-mono tabular-nums">
          {filtered.length} of {consultations.length} shown
        </span>
      </div>

      {/* Desktop Table */}
      {filtered.length > 0 ? (
        <>
          <div className="hidden md:block rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/35 hover:bg-muted/35">
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Patient
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Predicted Diagnosis
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Confidence
                  </TableHead>
                  <TableHead className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
                    Date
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
                {filtered.map((consultation) => {
                  const statusKey =
                    (consultation.status as ConsultationStatus) || "PENDING";
                  const statusMeta =
                    STATUS_META[statusKey] ?? STATUS_META.PENDING;
                  const patientName =
                    consultation.patient?.name || "Unknown Patient";

                  return (
                    <TableRow
                      key={consultation.id}
                      onClick={() =>
                        router.push(`/consultations/${consultation.id}`)
                      }
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-xs font-semibold">
                            {getInitials(patientName)}
                          </div>
                          <span className="font-medium text-sm text-foreground">
                            {patientName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {consultation.predictedDisease || (
                              <span className="text-muted-foreground italic font-normal">
                                Pending
                              </span>
                            )}
                          </span>
                          {consultation.isEmergency && (
                            <Badge
                              variant="destructive"
                              className="h-4.5 px-1.5 text-[10px]"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Urgent
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {consultation.confidence !== null ? (
                          <span className="font-mono text-xs tabular-nums text-foreground">
                            {(consultation.confidence * 100).toFixed(0)}%
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(consultation.createdAt).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell>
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
                            aria-label="Consultation actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Link
                                href={`/consultations/${consultation.id}`}
                                className="flex w-full items-center"
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((consultation) => {
              const statusKey =
                (consultation.status as ConsultationStatus) || "PENDING";
              const statusMeta = STATUS_META[statusKey] ?? STATUS_META.PENDING;
              const patientName =
                consultation.patient?.name || "Unknown Patient";

              return (
                <Link
                  key={consultation.id}
                  href={`/consultations/${consultation.id}`}
                  className="block rounded-xl border border-border/80 bg-card p-4 shadow-2xs hover:border-border transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">
                        {patientName}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {consultation.predictedDisease || "Pending"}
                        {consultation.confidence !== null &&
                          ` · ${(consultation.confidence * 100).toFixed(0)}%`}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn("font-medium shrink-0", statusMeta.badgeClass)}
                    >
                      {statusMeta.label}
                    </Badge>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono tabular-nums">
                      {new Date(consultation.createdAt).toLocaleDateString()}
                    </span>
                    {consultation.isEmergency ? (
                      <Badge
                        variant="destructive"
                        className="h-4.5 px-1.5 text-[10px]"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Emergency
                      </Badge>
                    ) : (
                      <span className="text-primary font-medium">Review →</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <Card className="border-border/80 shadow-2xs">
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-sm font-medium">No matching consultations</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search query or filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setEmergencyOnly(false);
              }}
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
