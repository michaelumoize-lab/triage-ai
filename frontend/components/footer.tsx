import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-muted/20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 border border-primary/20">
                <Logo className="h-3.5 w-3.5" />
              </div>
              <span className="font-semibold text-sm text-foreground">
                TriageAI
              </span>
            </Link>
            <p className="text-xs text-muted-foreground max-w-xs">
              AI-powered clinical triage and differential diagnosis support for
              healthcare professionals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
            <Link
              href="#features"
              className="hover:text-foreground transition-colors"
            >
              Capabilities
            </Link>
            <Link
              href="#how-it-works"
              className="hover:text-foreground transition-colors"
            >
              Workflow
            </Link>
            <Link
              href="#benefits"
              className="hover:text-foreground transition-colors"
            >
              Clinical Rigor
            </Link>
            <Link
              href="/sign-in"
              className="hover:text-foreground transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="hover:text-foreground transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} TriageAI. All rights reserved.</p>
          <p>
            Decision-support prototype. Not a substitute for professional
            medical judgment.
          </p>
        </div>
      </div>
    </footer>
  );
}
