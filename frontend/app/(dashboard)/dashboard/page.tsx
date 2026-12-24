import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import type { Consultation, Patient } from "@prisma/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  STATUS_META,
  getInitials,
  type ConsultationStatus,
} from "@/lib/clinical";
import {
  Users,
  Stethoscope,
  AlertTriangle,
  ClipboardList,
  Plus,
  ArrowUpRight,
  ChevronRight,
  History,
  ShieldCheck,
  Activity,
} from "lucide-react";

export const dynamic = "force-dynamic";

type ConsultationWithPatient = Consultation & {
  patient: Pick<Patient, "name"> | null;
};

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { stats, recentConsultations } = await db.getDashboardSummary(
    session.user.id,
  );

  const consultations = recentConsultations as ConsultationWithPatient[];

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {todayFormatted}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Welcome back, Dr. {session.user.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Clinical triage overview and recent diagnostic activity.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/patients">
            <Button variant="outline" size="sm" className="h-9">
              <Users className="mr-1.5 h-4 w-4" />
              Patients
            </Button>
          </Link>
          <Link href="/diagnosis/new">
            <Button size="sm" className="h-9 shadow-2xs">
              <Plus className="mr-1.5 h-4 w-4" />
              New Diagnosis
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={stats.totalPatients}
          subtitle="Active records"
          icon={<Users className="h-4 w-4" />}
          accent="neutral"
        />
        <StatCard
          title="Today's Consultations"
          value={stats.todayConsultations}
          subtitle="Completed & pending"
          icon={<Stethoscope className="h-4 w-4" />}
          accent="primary"
        />
        <StatCard
          title="Urgent Cases"
          value={stats.urgentCases}
          subtitle="Flagged emergencies"
          icon={<AlertTriangle className="h-4 w-4" />}
          accent={stats.urgentCases > 0 ? "danger" : "neutral"}
        />
        <StatCard
          title="Total Consultations"
          value={stats.totalConsultations}
          subtitle="All-time assessments"
          icon={<ClipboardList className="h-4 w-4" />}
          accent="success"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Consultations (2 cols) */}
        <Card className="lg:col-span-2 border-border/80 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border/60">
            <div>
              <CardTitle className="text-base font-semibold">
                Recent Consultations
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Latest AI-assisted triage evaluations
              </CardDescription>
            </div>
            <Link
              href="/diagnosis/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            {consultations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground mb-3">
                  <Activity className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  No consultations yet
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  Run your first symptom-based assessment to see differential
                  diagnoses and triage levels here.
                </p>
                <Link href="/diagnosis/new" className="mt-4">
                  <Button size="sm">
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Start First Diagnosis
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {consultations.map((consultation) => {
                  const statusKey = (consultation.status as ConsultationStatus) || "PENDING";
                  const statusMeta = STATUS_META[statusKey] ?? STATUS_META.PENDING;
                  const patientName =
                    consultation.patient?.name || "Unknown Patient";

                  return (
                    <Link
                      key={consultation.id}
                      href={`/consultations/${consultation.id}`}
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-xs font-semibold text-foreground">
                          {getInitials(patientName)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground truncate">
                              {patientName}
                            </p>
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
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span className="truncate">
                              {consultation.predictedDisease || "Pending analysis"}
                            </span>
                            {consultation.confidence !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-[11px]">
                                  {(consultation.confidence * 100).toFixed(0)}%
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right hidden sm:block">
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
                          <p className="mt-1 text-[11px] font-mono tabular-nums text-muted-foreground">
                            {new Date(consultation.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Quick Workflows & Clinical Note */}
        <div className="space-y-6">
          <Card className="border-border/80 shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Quick Workflows
              </CardTitle>
              <CardDescription className="text-xs">
                Common clinical actions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <QuickActionRow
                title="New Triage Assessment"
                description="Analyze symptoms & get differentials"
                href="/diagnosis/new"
                icon={<Stethoscope className="h-4 w-4" />}
                primary
              />
              <QuickActionRow
                title="Patient Directory"
                description="Search, add, or update records"
                href="/patients"
                icon={<Users className="h-4 w-4" />}
              />
              <QuickActionRow
                title="Consultation History"
                description="Review past cases and feedback"
                href="/diagnosis/history"
                icon={<History className="h-4 w-4" />}
              />
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-muted/30 shadow-none">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Decision-Support Reminder
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  TriageAI provides calibrated probability estimates and red-flag
                  screening to assist—not replace—independent clinical judgment.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  accent: "neutral" | "primary" | "danger" | "success";
}) {
  const iconStyles: Record<typeof accent, string> = {
    neutral: "bg-muted text-foreground/80 border-border/60",
    primary: "bg-primary/10 text-primary border-primary/20",
    danger: "bg-destructive/10 text-destructive border-destructive/20",
    success:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  };

  return (
    <Card className="border-border/80 shadow-2xs hover:border-border transition-colors">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <div
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border",
              iconStyles[accent],
            )}
          >
            {icon}
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {value}
          </p>
          <span className="text-[11px] text-muted-foreground">{subtitle}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickActionRow({
  title,
  description,
  href,
  icon,
  primary,
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-3 rounded-lg border p-3 transition-all",
        primary
          ? "border-primary/25 bg-primary/[0.04] hover:border-primary/45 hover:bg-primary/[0.07]"
          : "border-border/70 bg-card hover:border-border hover:bg-muted/40",
      )}
    >
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
          primary
            ? "border-primary/25 bg-primary/10 text-primary"
            : "border-border/80 bg-muted/60 text-muted-foreground group-hover:text-foreground",
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground leading-tight">
          {title}
        </p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {description}
        </p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
    </Link>
  );
}
