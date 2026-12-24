import {
  Zap,
  Shield,
  Activity,
  Users,
  GitFork,
  BookOpen,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Calibrated Differential Diagnosis",
    description:
      "Sigmoid-calibrated Random Forest predictions across 41 conditions and 132 symptoms with ranked top-3 differentials.",
  },
  {
    icon: Activity,
    title: "Deterministic 5-Level Triage",
    description:
      "Immediate, Emergency, Urgent, Semi-Urgent, and Non-Urgent classification combining red flags and patient context.",
  },
  {
    icon: Shield,
    title: "Explainable Feature Contributions",
    description:
      "Inspect normalized per-symptom importance scores on every prediction so clinicians can audit why a condition ranked first.",
  },
  {
    icon: Users,
    title: "Unified Patient Records",
    description:
      "Track demographics, allergies, chronic conditions, active medications, and full consultation timelines in one workspace.",
  },
  {
    icon: GitFork,
    title: "Specialist Routing & Feedback",
    description:
      "Surface recommended specialty referrals and capture clinician corrections that feed back into audited model retraining.",
  },
  {
    icon: BookOpen,
    title: "Cached AI Clinical Reference",
    description:
      "Pull structured condition summaries, typical presentations, and management overviews on demand with database caching.",
  },
];

export function Features() {
  return (
    <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Capabilities
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Built for clinical clarity, not noise.
          </h2>
          <p className="text-base text-muted-foreground">
            Every surface is structured to surface urgency, differentials, and
            supporting evidence without burying clinicians in walls of text.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-xl border border-border/80 bg-card p-6 shadow-2xs hover:border-border transition-colors"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary mb-4">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
