"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { QuickAddTaskModal } from "@/components/todays-work/QuickAddTaskModal";
import { ToastProvider } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export function ClientAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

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
        <Sidebar
          collapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          onQuickAdd={() => setIsQuickAddOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        />
        <div
          className={cn(
            "min-h-screen flex flex-col transition-all duration-300 ease-in-out",
            isCollapsed ? "pl-16" : "pl-64"
          )}
        >
          {children}
        </div>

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
