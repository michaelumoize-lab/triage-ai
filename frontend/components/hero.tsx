"use client";

import Link from "next/link";
import {
  ArrowRight,
  Activity,
  AlertTriangle,
  Stethoscope,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-subtle-grid">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <Badge
              variant="outline"
              className="bg-card/90 border-border px-3 py-1 text-xs font-medium text-muted-foreground"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Clinical Triage & Differential Support
            </Badge>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-foreground leading-[1.08]">
              Structured clinical triage,{" "}
              <span className="text-primary">in seconds.</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl">
              TriageAI pairs calibrated machine learning with a deterministic
              5-level clinical triage engine—helping clinicians surface
              differentials, red flags, and specialist routing faster.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/sign-up">
                <Button size="lg" className="h-10 px-5 shadow-xs">
                  Launch Workspace
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="#how-it-works">
                <Button variant="outline" size="lg" className="h-10 px-5 bg-card">
                  Explore Workflow
                </Button>
              </Link>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-border/70 max-w-md">
              <div>
                <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                  41
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Conditions
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                  132
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Mapped Symptoms
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                  5-Level
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ESI Triage Engine
                </p>
              </div>
            </div>
          </div>

          {/* Right Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-border/90 bg-card shadow-lg overflow-hidden">
              {/* Mock Window Bar */}
              <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-border" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border" />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  assessment / triage-output
                </span>
                <Badge variant="success" className="text-[10px] h-4.5">
                  Live Model
                </Badge>
              </div>

              <div className="p-5 space-y-4">
                {/* Triage Acuity Strip */}
                <div className="rounded-xl border border-orange-500/30 bg-orange-500/[0.06] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px] border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300"
                      >
                        ESI-2
                      </Badge>
                      <span className="text-xs font-semibold text-foreground">
                        Emergency Evaluation
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      High-risk symptom cluster detected; prompt clinical workup
                      advised.
                    </p>
                  </div>
                  <Activity className="h-5 w-5 text-orange-500 shrink-0" />
                </div>

                {/* Red Flags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-destructive mr-1 inline-flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Red Flags:
                  </span>
                  <Badge variant="destructive" className="text-[11px]">
                    Chest Pain
                  </Badge>
                  <Badge variant="destructive" className="text-[11px]">
                    Breathlessness
                  </Badge>
                </div>

                {/* Differentials */}
                <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">
                      Differential Ranking
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Calibrated Prob.
                    </span>
                  </div>
                  {[
                    { name: "Pneumonia", pct: 74 },
                    { name: "Bronchial Asthma", pct: 16 },
                    { name: "Heart Attack", pct: 10 },
                  ].map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">
                          {item.name}
                        </span>
                        <span className="font-mono tabular-nums text-muted-foreground">
                          {item.pct}%
                        </span>
                      </div>
                      <Progress value={item.pct} className="h-1.5" />
                    </div>
                  ))}
                </div>

                {/* Routing Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Stethoscope className="h-3.5 w-3.5 text-primary" />
                    Routing:{" "}
                    <strong className="text-foreground font-medium">
                      Pulmonologist / ED
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Explainable
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
