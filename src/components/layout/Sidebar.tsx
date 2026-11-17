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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  onQuickAdd?: () => void;
}

export function Sidebar({ onQuickAdd }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Overview",
      href: "/overview",
      icon: LayoutDashboard,
      match: pathname === "/overview",
      accent: "text-amber-400",
    },
    {
      label: "Today's Work",
      href: "/",
      icon: CalendarCheck,
      match: pathname === "/",
      accent: "text-amber-400",
    },
    {
      label: "Projects",
      href: "/projects",
      icon: FolderKanban,
      match: pathname.startsWith("/projects"),
      accent: "text-sky-400",
    },
    {
      label: "Activity & Focus",
      href: "/activity",
      icon: Flame,
      match: pathname.startsWith("/activity"),
      accent: "text-emerald-400",
    },
    {
      label: "MCP & Chatbots",
      href: "/settings/mcp",
      icon: Bot,
      match: pathname.startsWith("/settings"),
      accent: "text-violet-400",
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
            <p className="text-[10px] text-zinc-500 font-medium">Personal & MCP Ready</p>
          </div>
        </Link>
      </div>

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
              <Icon className={cn("h-4 w-4", item.match ? item.accent : "text-zinc-400")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Info & Logout */}
      <div className="mt-auto border-t border-zinc-900 pt-3">
        <div className="mb-2 flex items-center justify-between px-2 text-xs text-zinc-500">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            Server: Online
          </span>
          <span className="font-mono text-[10px] text-zinc-600">v1.0.0</span>
        </div>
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
