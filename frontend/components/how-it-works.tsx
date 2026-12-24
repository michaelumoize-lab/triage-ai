import { Users, Stethoscope, Brain, CheckCircle2 } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: Users,
    title: "Select Patient",
    description:
      "Choose an existing patient record so age, gender, and medical background automatically enrich triage context.",
  },
  {
    step: "02",
    icon: Stethoscope,
    title: "Document Symptoms",
    description:
      "Filter and select presenting symptoms across clinical body systems with a pinned active symptom tray.",
  },
  {
    step: "03",
    icon: Brain,
    title: "Review Triage & Differentials",
    description:
      "Inspect ESI triage acuity, red-flag alerts, calibrated differential probabilities, and feature contributions.",
  },
  {
    step: "04",
    icon: CheckCircle2,
    title: "Record Notes & Feedback",
    description:
      "Save the consultation, log clinical impressions, and submit accuracy feedback to improve future retraining.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-y border-border/60 bg-muted/25"
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Workflow
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            From intake to clinical decision in four steps.
          </h2>
          <p className="text-base text-muted-foreground">
            A streamlined, auditable flow designed for busy clinical teams.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted/60 text-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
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
