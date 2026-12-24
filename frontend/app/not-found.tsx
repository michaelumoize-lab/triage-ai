import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Stethoscope } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background bg-subtle-grid px-4">
      <div className="max-w-md w-full rounded-2xl border border-border/80 bg-card p-8 text-center shadow-sm space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <Stethoscope className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Error 404
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Page not found
          </h1>
          <p className="text-sm text-muted-foreground">
            The clinical view or record you&apos;re looking for doesn&apos;t
            exist or may have been moved.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <Link href="/dashboard">
            <Button size="sm">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="sm">
              Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
