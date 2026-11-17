"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { QuickAddTaskModal } from "@/components/todays-work/QuickAddTaskModal";

export function ClientAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // If on login page, render bare layout
  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <Sidebar
        onQuickAdd={() => setIsQuickAddOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />
      <div className="pl-64 min-h-screen flex flex-col">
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
          // Trigger page reload / refresh if needed
          window.location.reload();
        }}
      />
    </div>
  );
}
