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
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";
import { useOfflineSync } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onQuickAdd?: () => void;
  onOpenCommandPalette?: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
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

function OfflineDetailsPopoverContent({
  readiness,
  isOnline,
  pendingCount,
  isSyncing,
  onWarmCache,
  onTriggerSync,
}: {
  readiness: any;
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onWarmCache: () => Promise<void>;
  onTriggerSync: () => Promise<void>;
}) {
  const corePages = [
    { label: "Today's Work", path: "/" },
    { label: "Overview Analytics", path: "/overview" },
    { label: "Projects & Kanban", path: "/projects" },
    { label: "Activity Heatmap", path: "/activity" },
    { label: "MCP Settings", path: "/settings/mcp" },
  ];

  const coreApis = [
    { label: "Today Agenda", path: "/api/today" },
    { label: "Projects & Stages", path: "/api/projects" },
    { label: "Tasks & Subtasks", path: "/api/tasks" },
    { label: "Activity Logs", path: "/api/activity-logs" },
    { label: "Time Entries", path: "/api/time-entries" },
  ];

  return (
    <div className="space-y-3 text-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              !isOnline
                ? "bg-amber-400 animate-pulse"
                : readiness.isReady
                ? "bg-emerald-400"
                : "bg-sky-400"
            )}
          />
          <span className="font-semibold text-zinc-100">Offline Engine</span>
        </div>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-mono font-medium",
            !isOnline
              ? "bg-amber-950/40 text-amber-300 border border-amber-800/40"
              : readiness.isReady
              ? "bg-emerald-950/40 text-emerald-300 border border-emerald-800/40"
              : "bg-sky-950/40 text-sky-300 border border-sky-800/40"
          )}
        >
          {!isOnline
            ? "Offline Mode"
            : readiness.isReady
            ? "100% Ready"
            : `${readiness.percentage}% Ready`}
        </span>
      </div>

      {/* HTML Pages / Service Worker Shells */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="text-zinc-200">HTML Page Shells</span>
            <span className="text-[10px] text-zinc-500">(Service Worker)</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-300">
            {readiness.cachedPagesCount} / {readiness.totalPages}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1 rounded-lg bg-zinc-900/60 p-2 border border-zinc-800/60">
          {corePages.map((page) => {
            const isCached = !readiness.missingPages?.includes(page.path);
            return (
              <div
                key={page.path}
                className="flex items-center justify-between text-[11px]"
              >
                <span className="text-zinc-300">{page.label}</span>
                <span className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span className="text-zinc-500">{page.path}</span>
                  {isCached ? (
                    <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-700 shrink-0" />
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* IndexedDB API Caches */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="text-zinc-200">Data Endpoints</span>
            <span className="text-[10px] text-zinc-500">(IndexedDB)</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-300">
            {readiness.cachedCount} / {readiness.total}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1 rounded-lg bg-zinc-900/60 p-2 border border-zinc-800/60">
          {coreApis.map((api) => {
            const isCached = !readiness.missingEndpoints?.includes(api.path);
            return (
              <div
                key={api.path}
                className="flex items-center justify-between text-[11px]"
              >
                <span className="text-zinc-300">{api.label}</span>
                <span className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span className="text-zinc-500">{api.path}</span>
                  {isCached ? (
                    <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-700 shrink-0" />
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Outbox Status */}
      <div className="rounded-lg bg-zinc-900/40 p-2 border border-zinc-800/50 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5">
          <RefreshCw
            className={cn(
              "h-3 w-3 text-zinc-400",
              isSyncing && "animate-spin text-sky-400"
            )}
          />
          <span className="text-zinc-400">Sync Outbox</span>
        </div>
        <span
          className={cn(
            "font-mono text-[10px]",
            pendingCount > 0 ? "text-amber-400 font-semibold" : "text-zinc-500"
          )}
        >
          {pendingCount > 0 ? `${pendingCount} queued` : "Clean (0 pending)"}
        </span>
      </div>

      {/* Footer Buttons */}
      <div className="flex gap-2 pt-1">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 text-xs"
          loading={readiness.isWarming}
          onClick={onWarmCache}
        >
          Re-cache All
        </Button>
        {isOnline && pendingCount > 0 && (
          <Button
            variant="primary"
            size="sm"
            className="flex-1 text-xs"
            loading={isSyncing}
            onClick={onTriggerSync}
          >
            Sync Now
          </Button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onQuickAdd,
  onOpenCommandPalette,
  mobileOpen = false,
  onMobileClose,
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
  const { success } = useToast();
  const isEffectivelyCollapsed = collapsed && !mobileOpen;

  const handleWarmCache = async () => {
    await warmCache();
    success("Offline cache refreshed", "All page shells and IndexedDB endpoints prewarmed");
  };

  const handleTriggerSync = async () => {
    await triggerSync();
    success("Sync complete", "All offline changes pushed to server");
  };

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
        "fixed left-0 top-0 z-50 md:z-30 flex h-screen flex-col border-r border-zinc-800/80 bg-zinc-950/95 backdrop-blur-md transition-all duration-300 ease-in-out select-none",
        // Mobile off-canvas drawer vs Desktop persistent sidebar
        mobileOpen
          ? "translate-x-0 w-72 p-4 shadow-2xl"
          : "-translate-x-full md:translate-x-0",
        // Desktop collapse width
        collapsed ? "md:w-16 md:px-2 md:py-3 md:items-center" : "md:w-64 md:p-4",
        // Mobile base width & padding when open
        !mobileOpen && "w-72 p-4"
      )}
    >
      {/* ======================================================== */}
      {/* 1. BRAND HEADER & COLLAPSE TOGGLE                        */}
      {/* ======================================================== */}
      {/* Desktop Collapsed Header */}
      {collapsed && (
        <div className="hidden md:flex flex-col items-center gap-1.5 w-full mb-3">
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
      )}

      {/* Desktop Expanded & Mobile Drawer Header */}
      <div className={cn("mb-5 flex items-center justify-between px-1", collapsed && "md:hidden")}>
        <Link
          href="/"
          onClick={() => onMobileClose?.()}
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

        <div className="flex items-center gap-1">
          {/* Mobile close button (X) */}
          {onMobileClose && (
            <button
              onClick={onMobileClose}
              title="Close menu"
              className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* Desktop collapse toggle */}
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title="Collapse sidebar (Ctrl + B)"
              className="hidden md:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. COMMAND PALETTE & QUICK ACTIONS                       */}
      {/* ======================================================== */}
      {isEffectivelyCollapsed ? (
        <div className="flex flex-col items-center gap-1.5 w-full mb-3">
          {onOpenCommandPalette && (
            <button
              onClick={() => {
                onOpenCommandPalette();
                onMobileClose?.();
              }}
              title="Search commands, projects, tasks (Ctrl + K)"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}
          {onQuickAdd && (
            <button
              onClick={() => {
                onQuickAdd();
                onMobileClose?.();
              }}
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
                onClick={() => {
                  onOpenCommandPalette();
                  onMobileClose?.();
                }}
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
                onClick={() => {
                  onQuickAdd();
                  onMobileClose?.();
                }}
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
          isEffectivelyCollapsed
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
              title={isEffectivelyCollapsed ? item.label : undefined}
              onClick={() => onMobileClose?.()}
              onMouseEnter={() => prefetchRouteAndApis(item.href, router)}
              className={cn(
                "flex items-center rounded-lg transition-colors",
                isEffectivelyCollapsed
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
              {!isEffectivelyCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* ======================================================== */}
      {/* 4. FOOTER & SHADCN POPOVER OFFLINE ENGINE STATUS         */}
      {/* ======================================================== */}
      <div className="mt-auto w-full border-t border-zinc-900 pt-2.5 space-y-1.5">
        {/* Expanded: Minimal Single-Line Status with Popover */}
        {!isEffectivelyCollapsed && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                className="w-full text-left cursor-pointer rounded-lg hover:bg-zinc-900/50 p-1 transition-colors"
                title="Click to view detailed offline engine status and cache state"
              >
                {!isOnline ? (
                  <div className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-amber-400 bg-amber-950/20 border border-amber-900/30">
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
                  <div className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors">
                    <div className="flex items-center gap-1.5">
                      <OfflineReadySvg className="h-3 w-3 text-emerald-400 shrink-0" />
                      <span className="text-zinc-300">Offline ready</span>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-500">
                      P:{readiness.cachedPagesCount}/5 &bull; D:{readiness.cachedCount}/5
                    </span>
                  </div>
                ) : (
                  <div className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors">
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
                  </div>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent side="top" align="start" className="w-80">
              <OfflineDetailsPopoverContent
                readiness={readiness}
                isOnline={isOnline}
                pendingCount={pendingCount}
                isSyncing={isSyncing}
                onWarmCache={handleWarmCache}
                onTriggerSync={handleTriggerSync}
              />
            </PopoverContent>
          </Popover>
        )}

        {/* Collapsed: Minimal Icon Status with Popover */}
        {isEffectivelyCollapsed && (
          <div className="flex justify-center w-full">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  title={
                    !isOnline
                      ? `Offline Mode: Pages ${readiness.cachedPagesCount}/${readiness.totalPages} • Data ${readiness.cachedCount}/${readiness.total}`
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
              </PopoverTrigger>
              <PopoverContent side="right" align="end" className="w-80">
                <OfflineDetailsPopoverContent
                  readiness={readiness}
                  isOnline={isOnline}
                  pendingCount={pendingCount}
                  isSyncing={isSyncing}
                  onWarmCache={handleWarmCache}
                  onTriggerSync={handleTriggerSync}
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Sign Out Button */}
        <div className="w-full pt-1">
          {isEffectivelyCollapsed ? (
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
