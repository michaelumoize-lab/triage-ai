"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";

export function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
              <Logo className="h-4 w-4" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-foreground">
              TriageAI
            </span>
          </Link>

          {/* Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm"
          >
            <Link
              href="#features"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Capabilities
            </Link>
            <Link
              href="#how-it-works"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Workflow
            </Link>
            <Link
              href="#benefits"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Clinical Rigor
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="text-muted-foreground hover:text-foreground"
            >
              <Sun className="h-4 w-4 hidden dark:block" />
              <Moon className="h-4 w-4 block dark:hidden" />
            </Button>

            <Link href="/sign-in">
              <Button variant="ghost" size="sm" className="h-8 text-xs">
                Sign In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" className="h-8 text-xs shadow-2xs">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
