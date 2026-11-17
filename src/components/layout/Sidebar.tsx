"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  WifiOff,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useOfflineSync } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onQuickAdd?: () => void;
  onOpenCommandPalette?: () => void;
}

// Clean SVG for 100% Offline Ready status
function OfflineReadySvg({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <polyline points="9 13 11 15 15 11" strokeWidth="2.5" />
    </svg>
  );
}

// SVG Circular Progress Ring showing readiness percentage arc
function OfflineProgressRingSvg({
  percentage,
  className = "h-3.5 w-3.5",
}: {
  percentage: number;
  className?: string;
}) {
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <svg className={cn("-rotate-90", className)} viewBox="0 0 24 24">
      <circle
        cx="12"
        cy="12"
        r={radius}
        stroke="currentColor"
        strokeWidth="2.5"
        className="text-zinc-800"
        fill="none"
      />
      <circle
        cx="12"
        cy="12"
        r={radius}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="text-sky-400 transition-all duration-500 ease-out"
        fill="none"
      />
    </svg>
  );
}

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onQuickAdd,
  onOpenCommandPalette,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isOnline,
    pendingCount,
    isSyncing,
    triggerSync,
    readiness,
    warmCache,
  } = useOfflineSync();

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
    <aside
      className={cn(
        "fixed left-0 top-0 z-30 flex h-screen flex-col border-r border-zinc-800/80 bg-zinc-950/95 backdrop-blur-md transition-all duration-300 ease-in-out select-none",
        collapsed ? "w-16 px-2 py-3 items-center" : "w-64 p-4"
      )}
    >
      {/* ======================================================== */}
      {/* 1. BRAND HEADER & COLLAPSE TOGGLE                        */}
      {/* ======================================================== */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-1.5 w-full mb-3">
          <Link
            href="/"
            title="Daily Tracker (Personal Workspace)"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 shadow-inner hover:border-zinc-700 transition-colors"
          >
            <Layers className="h-4 w-4 text-amber-400" />
          </Link>
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Expand sidebar (Ctrl + B)"
              className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="mb-5 flex items-center justify-between px-1">
          <Link
            href="/"
            title="Daily Tracker - Personal Workspace"
            className="flex items-center gap-2.5 rounded-lg group min-w-0"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700/60 text-zinc-100 shadow-inner group-hover:border-zinc-500 transition-colors">
              <Layers className="h-4 w-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100 truncate">
                Daily Tracker
              </h1>
              <p className="text-[10px] text-zinc-500 font-medium truncate">
                Personal Workspace
              </p>
            </div>
          </Link>

          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Collapse sidebar (Ctrl + B)"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. COMMAND PALETTE & QUICK ACTIONS                       */}
      {/* ======================================================== */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-1.5 w-full mb-3">
          {onOpenCommandPalette && (
            <button
              onClick={onOpenCommandPalette}
              title="Search commands, projects, tasks (Ctrl + K)"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}
          {onQuickAdd && (
            <button
              onClick={onQuickAdd}
              title="Quick Add Task (N)"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-amber-400 hover:border-zinc-700 transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <>
          {onOpenCommandPalette && (
            <div className="w-full mb-2">
              <button
                onClick={onOpenCommandPalette}
                className="flex w-full items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:bg-zinc-900/90 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 text-zinc-500" />
                  <span>Search...</span>
                </span>
                <kbd className="rounded border border-zinc-700/60 bg-zinc-800 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
                  Ctrl K
                </kbd>
              </button>
            </div>
          )}

          {onQuickAdd && (
            <div className="w-full mb-4">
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
        </>
      )}

      {/* ======================================================== */}
      {/* 3. PRIMARY NAVIGATION                                    */}
      {/* ======================================================== */}
      <nav
        className={cn(
          "flex-1 w-full",
          collapsed
            ? "flex flex-col items-center space-y-1.5"
            : "space-y-1"
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              onMouseEnter={() => prefetchRouteAndApis(item.href, router)}
              className={cn(
                "flex items-center rounded-lg transition-colors",
                collapsed
                  ? "h-9 w-9 justify-center"
                  : "gap-3 px-3 py-2 text-sm font-medium",
                item.match
                  ? "bg-zinc-800 text-zinc-100 border border-zinc-700/60 shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  item.match ? "text-zinc-100" : "text-zinc-500"
                )}
              />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* ======================================================== */}
      {/* 4. FOOTER & MINIMAL OFFLINE MODE READINESS STATUS        */}
      {/* ======================================================== */}
      <div className="mt-auto w-full border-t border-zinc-900 pt-2.5 space-y-1.5">
        {/* Expanded: Minimal Single-Line Status */}
        {!collapsed && (
          <div className="space-y-1">
            {!isOnline ? (
              <div
                title={
                  pendingCount > 0
                    ? `${pendingCount} changes will sync on reconnect`
                    : `Running offline: ${readiness.cachedPagesCount}/${readiness.totalPages} pages, ${readiness.cachedCount}/${readiness.total} data views cached`
                }
                className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-amber-400 bg-amber-950/20 border border-amber-900/30"
              >
                <div className="flex items-center gap-1.5">
                  <WifiOff className="h-3 w-3 text-amber-400 shrink-0" />
                  <span className="font-medium">Offline</span>
                </div>
                <span className="font-mono text-[10px] text-amber-300">
                  {pendingCount > 0 ? `${pendingCount} queued` : "Pages & Data ready"}
                </span>
              </div>
            ) : isSyncing ? (
              <div className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-sky-400 bg-sky-950/20 border border-sky-900/30">
                <div className="flex items-center gap-1.5">
                  <RefreshCw className="h-3 w-3 animate-spin shrink-0" />
                  <span>Syncing...</span>
                </div>
                {pendingCount > 0 && (
                  <span className="font-mono text-[10px]">{pendingCount}</span>
                )}
              </div>
            ) : readiness.isReady ? (
              <div
                title={`Offline Ready: ${readiness.cachedPagesCount}/${readiness.totalPages} HTML pages in Service Worker, ${readiness.cachedCount}/${readiness.total} API endpoints in IndexedDB`}
                className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-300 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <OfflineReadySvg className="h-3 w-3 text-emerald-400 shrink-0" />
                  <span className="text-zinc-300">Offline ready</span>
                </div>
                <span className="font-mono text-[10px] text-zinc-500">
                  Pages {readiness.cachedPagesCount}/{readiness.totalPages} &bull; Data {readiness.cachedCount}/{readiness.total}
                </span>
              </div>
            ) : (
              <button
                onClick={warmCache}
                disabled={readiness.isWarming}
                title="Click to cache all pages and data for offline use"
                className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <OfflineProgressRingSvg
                    percentage={readiness.percentage}
                    className="h-3 w-3 text-sky-400 shrink-0"
                  />
                  <span>
                    {readiness.isWarming ? "Caching offline..." : "Caching offline"}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-sky-400">
                  {readiness.percentage}% (P:{readiness.cachedPagesCount}/5 D:{readiness.cachedCount}/5)
                </span>
              </button>
            )}

            {/* Offline sync button if reconnecting with pending items */}
            {isOnline && pendingCount > 0 && !isSyncing && (
              <button
                onClick={triggerSync}
                className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[10px] text-sky-300 bg-sky-950/40 border border-sky-900/40 hover:bg-sky-900/40 transition-colors cursor-pointer"
              >
                <span>{pendingCount} offline changes</span>
                <span className="underline font-medium">Sync now</span>
              </button>
            )}
          </div>
        )}

        {/* Collapsed: Minimal Icon Status */}
        {collapsed && (
          <div className="flex justify-center w-full">
            <button
              onClick={warmCache}
              title={
                !isOnline
                  ? `Offline Mode: Pages ${readiness.cachedPagesCount}/${readiness.totalPages} • Data ${readiness.cachedCount}/${readiness.total}${
                      pendingCount > 0 ? ` • ${pendingCount} pending` : ""
                    }`
                  : isSyncing
                  ? "Syncing offline changes..."
                  : readiness.isReady
                  ? `Offline ready: ${readiness.cachedPagesCount}/${readiness.totalPages} pages in Service Worker, ${readiness.cachedCount}/${readiness.total} data views in IndexedDB`
                  : `Caching offline: Pages ${readiness.cachedPagesCount}/${readiness.totalPages} • Data ${readiness.cachedCount}/${readiness.total} (${readiness.percentage}%)`
              }
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer",
                !isOnline && "text-amber-400",
                isSyncing && "text-sky-400",
                readiness.isReady && "text-emerald-400"
              )}
            >
              {!isOnline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  {pendingCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-amber-500 text-[8px] font-bold text-zinc-950">
                      {pendingCount}
                    </span>
                  )}
                </>
              ) : isSyncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : readiness.isReady ? (
                <>
                  <OfflineReadySvg className="h-3.5 w-3.5" />
                  <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </>
              ) : (
                <OfflineProgressRingSvg
                  percentage={readiness.percentage}
                  className="h-3.5 w-3.5 text-sky-400"
                />
              )}
            </button>
          </div>
        )}

        {/* Sign Out Button */}
        <div className="w-full pt-1">
          {collapsed ? (
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="flex h-8 w-8 mx-auto items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-xs text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
