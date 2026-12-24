"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  History,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/logo";
import { getInitials } from "@/lib/clinical";

interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

const primaryNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/diagnosis/new", label: "New Diagnosis", icon: Stethoscope },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/diagnosis/history", label: "History", icon: History },
];

const secondaryNav = [
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SidebarContentProps {
  user: User | null;
  pathname: string;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  handleSignOut: () => void;
  onItemClick?: () => void;
}

function SidebarContent({
  user,
  pathname,
  sidebarCollapsed,
  toggleSidebar,
  handleSignOut,
  onItemClick,
}: SidebarContentProps) {
  const isRouteActive = (href: string) => {
    if (href === "/diagnosis/history") {
      return (
        pathname === href ||
        pathname.startsWith(href + "/") ||
        pathname.startsWith("/consultations/")
      );
    }
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground select-none">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-sidebar-border px-3",
          sidebarCollapsed ? "justify-center" : "justify-between",
        )}
      >
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 min-w-0 group"
          onClick={onItemClick}
          title="TriageAI"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
            <Logo className="h-5 w-5" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[15px] tracking-tight text-foreground truncate">
                TriageAI
              </span>
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                Clinical
              </span>
            </div>
          )}
        </Link>

        {!sidebarCollapsed && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex text-muted-foreground hover:text-foreground h-7 w-7"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
        <div className="space-y-1">
          {!sidebarCollapsed && (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Clinical
            </p>
          )}
          <nav className="space-y-0.5" aria-label="Clinical navigation">
            {primaryNav.map((item) => {
              const active = isRouteActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onItemClick}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    sidebarCollapsed && "justify-center px-2",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary"
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground",
                    )}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1">
          {!sidebarCollapsed && (
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Workspace
            </p>
          )}
          <nav className="space-y-0.5" aria-label="Workspace navigation">
            {secondaryNav.map((item) => {
              const active = isRouteActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onItemClick}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    sidebarCollapsed && "justify-center px-2",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary"
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground",
                    )}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer: Expand toggle (when collapsed) + User Profile & Sign Out */}
      <div className="border-t border-sidebar-border p-2.5 space-y-2">
        {sidebarCollapsed && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:flex w-full text-muted-foreground hover:text-foreground"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        )}

        {user && (
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg p-1.5",
              sidebarCollapsed && "justify-center",
            )}
          >
            <Avatar className="h-8 w-8 shrink-0 border border-border">
              {user.image ? (
                <Image
                  src={user.image}
                  alt={user.name}
                  width={32}
                  height={32}
                  className="h-full w-full object-cover rounded-full"
                  unoptimized
                />
              ) : (
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {getInitials(user.name)}
                </AvatarFallback>
              )}
            </Avatar>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  Dr. {user.name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>
            )}
            {!sidebarCollapsed && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleSignOut}
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}

        {sidebarCollapsed && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  user: User | null;
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    sidebarCollapsed,
    toggleSidebar,
    isMobileSidebarOpen,
    setMobileSidebarOpen,
  } = useUIStore();

  const handleSignOut = async () => {
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success("Signed out successfully");
            router.push("/sign-in");
            router.refresh();
          },
          onError: (error) => {
            toast.error("Failed to sign out");
            console.error("Sign out error:", error);
          },
        },
      });
    } catch {
      toast.error("An error occurred during sign out");
    }
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex md:flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out sticky top-0 h-screen shrink-0",
          sidebarCollapsed ? "w-[60px]" : "w-60",
        )}
      >
        <SidebarContent
          user={user}
          pathname={pathname}
          sidebarCollapsed={sidebarCollapsed}
          toggleSidebar={toggleSidebar}
          handleSignOut={handleSignOut}
        />
      </aside>

      {/* Mobile Sidebar (Sheet) */}
      <Sheet open={isMobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="w-[264px] p-0 border-r border-sidebar-border">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent
            user={user}
            pathname={pathname}
            sidebarCollapsed={false}
            toggleSidebar={toggleSidebar}
            handleSignOut={handleSignOut}
            onItemClick={() => setMobileSidebarOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
