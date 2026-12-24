import { Clock, BarChart3, ShieldAlert, GitBranch } from "lucide-react";

const benefits = [
  {
    icon: Clock,
    metric: "< 2s",
    title: "Real-Time Inference",
    description:
      "FastAPI-backed model serving delivers calibrated differentials and triage level without workflow lag.",
  },
  {
    icon: BarChart3,
    metric: "41 × 132",
    title: "Structured Symptom Matrix",
    description:
      "Trained on deduplicated clinical symptom profiles spanning major medical specialties.",
  },
  {
    icon: ShieldAlert,
    metric: "ESI 1–5",
    title: "Red-Flag Escalation",
    description:
      "Deterministic safety layer flags critical symptoms and elevates triage acuity automatically.",
  },
  {
    icon: GitBranch,
    metric: "Closed Loop",
    title: "Clinician-Guided Retraining",
    description:
      "Verified corrections are stored in PostgreSQL and exported cleanly into retraining pipelines.",
  },
];

export function Benefits() {
  return (
    <section id="benefits" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Clinical Rigor
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Transparent by design.
          </h2>
          <p className="text-base text-muted-foreground">
            Decision-support tooling engineered for auditability, speed, and
            responsible clinical use.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-semibold text-primary">
                    {item.metric}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
