import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="rounded-2xl border border-border/90 bg-card p-8 sm:p-12 text-center shadow-sm space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Ready to streamline clinical triage?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Create your clinician account to manage patient records, run
            calibrated differential assessments, and track consultation history.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/sign-up">
              <Button size="lg" className="h-10 px-6">
                Create Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg" className="h-10 px-6">
                Sign In
              </Button>
            </Link>
          </div>

          <p className="text-xs text-muted-foreground pt-2">
            Educational and clinical decision-support prototype — not a
            certified medical device.
          </p>
        </div>
      </div>
    </section>
  );
}
