"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  FolderKanban,
  Flame,
  Bot,
  Plus,
  LogOut,
  Layers,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  onQuickAdd?: () => void;
  onOpenCommandPalette?: () => void;
}

export function Sidebar({ onQuickAdd, onOpenCommandPalette }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Overview",
      href: "/overview",
      icon: LayoutDashboard,
      match: pathname === "/overview",
    },
    {
      label: "Today's Work",
      href: "/",
      icon: CalendarCheck,
      match: pathname === "/",
    },
    {
      label: "Projects",
      href: "/projects",
      icon: FolderKanban,
      match: pathname.startsWith("/projects"),
    },
    {
      label: "Activity",
      href: "/activity",
      icon: Flame,
      match: pathname.startsWith("/activity"),
    },
    {
      label: "MCP Server",
      href: "/settings/mcp",
      icon: Bot,
      match: pathname.startsWith("/settings"),
    },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-zinc-800/80 bg-zinc-950/95 p-4 backdrop-blur-md">
      {/* Brand Header */}
      <div className="mb-6 flex items-center justify-between px-2">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 border border-zinc-700/60 text-zinc-100 shadow-inner">
            <Layers className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">Daily Tracker</h1>
            <p className="text-[10px] text-zinc-500 font-medium">Personal Workspace</p>
          </div>
        </Link>
      </div>

      {/* Command Palette Trigger */}
      {onOpenCommandPalette && (
        <button
          onClick={onOpenCommandPalette}
          className="mb-2.5 flex w-full items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:bg-zinc-900/90 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-zinc-500" />
            <span>Search...</span>
          </span>
          <kbd className="rounded border border-zinc-700/60 bg-zinc-800 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
            Ctrl K
          </kbd>
        </button>
      )}

      {/* Quick Action Button */}
      {onQuickAdd && (
        <div className="mb-4">
          <Button
            onClick={onQuickAdd}
            variant="primary"
            className="w-full justify-center shadow-md text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            Quick Add Task
          </Button>
        </div>
      )}

      {/* Primary Nav */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                item.match
                  ? "bg-zinc-800/90 text-zinc-100 border border-zinc-700/50 shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              )}
            >
              <Icon className={cn("h-4 w-4", item.match ? "text-zinc-100" : "text-zinc-500")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer & Logout */}
      <div className="mt-auto border-t border-zinc-900 pt-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
