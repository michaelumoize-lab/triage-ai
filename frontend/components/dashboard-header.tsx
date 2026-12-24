"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/stores/ui-store";
import { CommandPalette } from "./command-palette";
import {
  Menu,
  Search,
  Plus,
  Sun,
  Moon,
  ChevronRight,
  Stethoscope,
} from "lucide-react";

function getBreadcrumbs(pathname: string): { label: string; href?: string }[] {
  if (pathname === "/dashboard") {
    return [{ label: "Overview" }];
  }
  if (pathname === "/patients") {
    return [{ label: "Patients" }];
  }
  if (pathname.startsWith("/patients/") && pathname.endsWith("/edit")) {
    const id = pathname.split("/")[2];
    return [
      { label: "Patients", href: "/patients" },
      { label: "Patient Record", href: `/patients/${id}` },
      { label: "Edit" },
    ];
  }
  if (pathname.startsWith("/patients/")) {
    return [
      { label: "Patients", href: "/patients" },
      { label: "Patient Record" },
    ];
  }
  if (pathname === "/diagnosis/new") {
    return [{ label: "Diagnosis", href: "/diagnosis/history" }, { label: "New Assessment" }];
  }
  if (pathname === "/diagnosis/history") {
    return [{ label: "Diagnosis History" }];
  }
  if (pathname.startsWith("/consultations/") && pathname.endsWith("/feedback")) {
    const id = pathname.split("/")[2];
    return [
      { label: "History", href: "/diagnosis/history" },
      { label: "Consultation", href: `/consultations/${id}` },
      { label: "Feedback" },
    ];
  }
  if (pathname.startsWith("/consultations/")) {
    return [
      { label: "History", href: "/diagnosis/history" },
      { label: "Consultation Details" },
    ];
  }
  if (pathname === "/settings") {
    return [{ label: "Settings" }];
  }
  return [{ label: "Workspace" }];
}

export function DashboardHeader() {
  const pathname = usePathname();
  const { toggleMobileSidebar } = useUIStore();
  const { resolvedTheme, setTheme } = useTheme();
  const [commandOpen, setCommandOpen] = useState(false);

  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border/80 bg-background/85 px-4 sm:px-6 backdrop-blur-md">
        {/* Left: Mobile drawer button + Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden shrink-0"
            onClick={toggleMobileSidebar}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>

          <Link
            href="/dashboard"
            className="md:hidden flex items-center gap-1.5 font-semibold text-sm"
          >
            <Stethoscope className="h-4 w-4 text-primary" />
            <span>TriageAI</span>
          </Link>

          <nav
            aria-label="Breadcrumb"
            className="hidden md:flex items-center gap-1.5 text-sm min-w-0"
          >
            <span className="text-muted-foreground/70">Clinical</span>
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <span key={crumb.label} className="flex items-center gap-1.5 min-w-0">
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="text-muted-foreground hover:text-foreground transition-colors truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground truncate">
                      {crumb.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        {/* Right: Quick Search (⌘K), New Diagnosis, Theme */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden sm:inline-flex items-center gap-2.5 h-8 rounded-lg border border-border bg-card px-2.5 text-xs text-muted-foreground shadow-2xs hover:bg-accent hover:text-foreground transition-colors"
            aria-label="Open command menu"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Quick jump...</span>
            <kbd className="ml-2 rounded border border-border/80 bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
              ⌘K
            </kbd>
          </button>

          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:hidden"
            onClick={() => setCommandOpen(true)}
            aria-label="Quick search"
          >
            <Search className="h-4 w-4" />
          </Button>

          {pathname !== "/diagnosis/new" && (
            <Link href="/diagnosis/new">
              <Button size="sm" className="h-8 gap-1.5 text-xs font-medium shadow-2xs">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New Diagnosis</span>
              </Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            aria-label="Toggle color theme"
            className="text-muted-foreground hover:text-foreground"
          >
            <Sun className="h-4 w-4 hidden dark:block" />
            <Moon className="h-4 w-4 block dark:hidden" />
          </Button>
        </div>
      </header>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
