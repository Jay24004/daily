"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { QuickAddTaskModal } from "@/components/todays-work/QuickAddTaskModal";
import { ToastProvider } from "@/components/ui/toast";
import { useOfflineSync } from "@/lib/offline/sync";
import {
  Menu,
  Search,
  Plus,
  CalendarCheck,
  LayoutDashboard,
  FolderKanban,
  Flame,
  Layers,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function ClientAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { isOnline, readiness } = useOfflineSync();

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Initialize and persist collapse state + Ctrl+B shortcut (shadcn convention)
  useEffect(() => {
    // Register Service Worker for offline page loading
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.warn("[PWA] Service worker registration failed:", err);
        });
    }

    try {
      const saved = localStorage.getItem("daily_sidebar_collapsed");
      if (saved === "true") {
        setIsCollapsed(true);
      }
    } catch {
      // ignore
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setIsCollapsed((prev) => {
          const next = !prev;
          try {
            localStorage.setItem("daily_sidebar_collapsed", String(next));
          } catch {}
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("daily_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  // If on login page, render bare layout
  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-zinc-950">
        {/* Mobile Backdrop Overlay */}
        {isMobileMenuOpen && (
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs md:hidden animate-in fade-in-0 duration-200 cursor-pointer"
            aria-hidden="true"
          />
        )}

        {/* Sidebar Component (Desktop persistent sidebar or Mobile slide-out drawer) */}
        <Sidebar
          collapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          onQuickAdd={() => setIsQuickAddOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          mobileOpen={isMobileMenuOpen}
          onMobileClose={() => setIsMobileMenuOpen(false)}
        />

        {/* Main Content Area */}
        <div
          className={cn(
            "min-h-screen flex flex-col transition-all duration-300 ease-in-out",
            "pl-0", // On phones: NO left sidebar padding! 100% width!
            isCollapsed ? "md:pl-16" : "md:pl-64" // On desktop: offset by sidebar
          )}
        >
          {/* Mobile Top Header (Phones only) */}
          <header className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800/80 bg-zinc-950/95 px-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-colors cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-amber-400 shadow-sm">
                  <Layers className="h-4 w-4" />
                </div>
                <span className="font-bold text-sm text-zinc-100 tracking-tight">Daily</span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {/* Compact Offline Indicator on Mobile */}
              {!isOnline ? (
                <div className="flex items-center gap-1 rounded-full bg-amber-950/50 border border-amber-800/50 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                  <WifiOff className="h-2.5 w-2.5" />
                  <span>Offline</span>
                </div>
              ) : readiness.isReady ? (
                <div className="flex items-center gap-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>Ready</span>
                </div>
              ) : null}

              {/* Search Shortcut */}
              <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>

              {/* Quick Add Button */}
              <button
                onClick={() => setIsQuickAddOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-950 hover:bg-white transition-colors shadow-sm cursor-pointer"
                aria-label="Quick Add Task"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
          </header>

          {/* Page Children Content */}
          <div className="flex-1 w-full">{children}</div>
        </div>

        {/* Mobile Bottom Navigation Bar (Thumb-accessible for phones) */}
        <nav
          aria-label="Mobile Bottom Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex h-14 items-center justify-around border-t border-zinc-800/80 bg-zinc-950/95 px-1 backdrop-blur-md select-none"
        >
          {/* Today */}
          <Link
            href="/"
            className={cn(
              "flex flex-col items-center justify-center w-14 py-1 text-[10px] font-medium transition-colors",
              pathname === "/" ? "text-amber-400 font-semibold" : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <CalendarCheck className={cn("h-4 w-4 mb-0.5", pathname === "/" && "text-amber-400")} />
            <span>Today</span>
          </Link>

          {/* Overview */}
          <Link
            href="/overview"
            className={cn(
              "flex flex-col items-center justify-center w-14 py-1 text-[10px] font-medium transition-colors",
              pathname === "/overview" ? "text-amber-400 font-semibold" : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <LayoutDashboard className={cn("h-4 w-4 mb-0.5", pathname === "/overview" && "text-amber-400")} />
            <span>Overview</span>
          </Link>

          {/* Quick Add Floating Center Button */}
          <button
            onClick={() => setIsQuickAddOpen(true)}
            title="Quick Add Task"
            className="flex -mt-4 h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-lg shadow-black/60 border-2 border-zinc-950 active:scale-95 transition-transform cursor-pointer"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </button>

          {/* Projects */}
          <Link
            href="/projects"
            className={cn(
              "flex flex-col items-center justify-center w-14 py-1 text-[10px] font-medium transition-colors",
              pathname.startsWith("/projects") ? "text-amber-400 font-semibold" : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <FolderKanban className={cn("h-4 w-4 mb-0.5", pathname.startsWith("/projects") && "text-amber-400")} />
            <span>Projects</span>
          </Link>

          {/* Activity */}
          <Link
            href="/activity"
            className={cn(
              "flex flex-col items-center justify-center w-14 py-1 text-[10px] font-medium transition-colors",
              pathname.startsWith("/activity") ? "text-amber-400 font-semibold" : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Flame className={cn("h-4 w-4 mb-0.5", pathname.startsWith("/activity") && "text-amber-400")} />
            <span>Activity</span>
          </Link>
        </nav>

        {/* Global Modals */}
        <CommandPalette
          open={isCommandPaletteOpen}
          onOpenChange={setIsCommandPaletteOpen}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
        />

        <QuickAddTaskModal
          open={isQuickAddOpen}
          onOpenChange={setIsQuickAddOpen}
          onSuccess={() => {
            window.location.reload();
          }}
        />
      </div>
    </ToastProvider>
  );
}
