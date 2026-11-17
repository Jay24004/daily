"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { PriorityBadge } from "@/components/ui/badge";
import { Skeleton, KanbanColumnSkeleton } from "@/components/ui/skeleton";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  ChevronLeft,
  Sparkles,
  ArrowDown,
  CheckCircle2,
  Calendar,
  Pin,
  GripVertical,
  WifiOff,
  RefreshCw,
  Check,
  AlertTriangle,
  Info,
  Clock,
  Layers,
  Sliders,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ShowcasePage() {
  const { toast, success, error, info, loading: toastLoading, dismiss } = useToast();

  // Button showcase state
  const [btnLoading, setBtnLoading] = useState(false);
  const [btnSize, setBtnSize] = useState<"sm" | "md" | "lg">("md");

  // Progress ring simulation state
  const [progressVal, setProgressVal] = useState(80);

  // Kanban Ghost Card Drag-and-Drop state
  const [boardCards, setBoardCards] = useState([
    {
      id: "card-1",
      column: "col-1",
      title: "Deliver high-fidelity PWA offline support",
      description: "Cache all HTML routes via Service Worker & all APIs via IndexedDB store.",
      priority: "critical",
      startDate: "2026-11-18",
      endDate: "2026-11-20",
      isPinned: true,
      subtasks: [
        { title: "Service Worker cache strategy", done: true },
        { title: "IndexedDB sync engine", done: true },
        { title: "Auto-reconnect replay", done: false },
      ],
    },
    {
      id: "card-2",
      column: "col-2",
      title: "Unify shadcn buttons & feedback toasts",
      description: "Consistent button variants with loading states and contextual feedback.",
      priority: "high",
      startDate: "2026-11-18",
      endDate: "2026-11-19",
      isPinned: false,
      subtasks: [
        { title: "Add loading prop to Button", done: true },
        { title: "Create ToastProvider system", done: true },
      ],
    },
  ]);

  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const draggedCard = boardCards.find((c) => c.id === draggedCardId);

  const handleCardDrop = (targetCol: string) => {
    if (!draggedCardId) return;
    const card = boardCards.find((c) => c.id === draggedCardId);
    setBoardCards((prev) =>
      prev.map((c) => (c.id === draggedCardId ? { ...c, column: targetCol } : c))
    );
    setDraggedCardId(null);
    setDragOverCol(null);
    success(
      `Moved "${card?.title.substring(0, 32)}..."`,
      `Now in ${targetCol === "col-1" ? "Planned (Backlog)" : "In Progress"}`
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="border-b border-zinc-800 pb-5">
        <div className="flex items-center gap-2 mb-2">
          <Link
            href="/"
            className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Back to Workspace
          </Link>
          <span className="text-zinc-700">&bull;</span>
          <span className="rounded-full bg-pink-950/40 border border-pink-800/40 px-2 py-0.5 text-[10px] font-mono text-pink-300">
            Internal Playground
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2.5">
              <Sparkles className="h-6 w-6 text-pink-400" />
              UI Showcase & Design System
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Interactive playground demonstrating shadcn button variants, loading states,
              contextual feedback toasts, Kanban drop ghost animations, and offline status popovers.
            </p>
          </div>

          {/* Global Showcase Toolbar */}
          <div className="flex items-center gap-2 bg-zinc-900/60 border border-zinc-800 p-1.5 rounded-xl shrink-0">
            <span className="text-xs text-zinc-400 px-2 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-zinc-500" />
              Size:
            </span>
            {(["sm", "md", "lg"] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => setBtnSize(sz)}
                className={cn(
                  "px-2.5 py-1 text-xs font-mono uppercase rounded-md transition-colors",
                  btnSize === sz
                    ? "bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {sz}
              </button>
            ))}
            <div className="h-4 w-px bg-zinc-800 mx-1" />
            <Button
              variant={btnLoading ? "amber" : "secondary"}
              size="sm"
              onClick={() => setBtnLoading(!btnLoading)}
            >
              Toggle Loading ({btnLoading ? "ON" : "OFF"})
            </Button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. SHADCN BUTTON VARIANTS & LOADING SPINNER              */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            1. Shadcn Button Variants & Loading Feedback
          </h2>
          <p className="text-xs text-zinc-400">
            Includes all styles, active tactile feedback (`active:scale-[0.98]`), and native spinner loading states.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Primary / Default */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Primary / Default</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="primary"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              High-contrast call to action for main task creations and saves.
            </p>
            <div className="space-y-2">
              <Button
                variant="primary"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => success("Primary Action", "Task created successfully")}
              >
                Create Task
              </Button>
            </div>
          </div>

          {/* Secondary */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Secondary</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="secondary"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Standard interactive buttons for modals, caches, and tools.
            </p>
            <div className="space-y-2">
              <Button
                variant="secondary"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => info("Secondary Action", "Cache prewarmed")}
              >
                Prewarm Cache
              </Button>
            </div>
          </div>

          {/* Outline */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Outline</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="outline"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Hairline bordered actions for settings, filters, and filters.
            </p>
            <div className="space-y-2">
              <Button
                variant="outline"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => info("Outline Action", "Opened workflow settings")}
              >
                Customize Stages
              </Button>
            </div>
          </div>

          {/* Destructive */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Destructive</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="destructive"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Critical confirmation triggers like task or project deletion.
            </p>
            <div className="space-y-2">
              <Button
                variant="destructive"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => error("Destructive Action", "Project deleted")}
              >
                Delete Record
              </Button>
            </div>
          </div>

          {/* Emerald / Success */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Emerald (Success)</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="emerald"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Positive state changes, active timer confirmations, and completions.
            </p>
            <div className="space-y-2">
              <Button
                variant="emerald"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => success("Sprint Finished", "25m Pomodoro logged")}
              >
                Complete Sprint
              </Button>
            </div>
          </div>

          {/* Amber / Warning */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Amber (Warning)</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="amber"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Attention states, offline queue notices, and sync warnings.
            </p>
            <div className="space-y-2">
              <Button
                variant="amber"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => info("Offline Warning", "Network unavailable; queued in outbox")}
              >
                Sync Outbox
              </Button>
            </div>
          </div>

          {/* Ghost */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Ghost</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="ghost"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Low visual weight actions like cancel buttons and row options.
            </p>
            <div className="space-y-2">
              <Button
                variant="ghost"
                size={btnSize}
                loading={btnLoading}
                className="w-full"
                onClick={() => info("Dismissed", "Cancelled dialog")}
              >
                Cancel Dialog
              </Button>
            </div>
          </div>

          {/* Link */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">Link</span>
              <code className="text-[10px] text-zinc-500 font-mono">variant="link"</code>
            </div>
            <p className="text-[11px] text-zinc-500">
              Inline text triggers with hover underline and zero button padding.
            </p>
            <div className="pt-2">
              <Button
                variant="link"
                size={btnSize}
                loading={btnLoading}
                onClick={() => info("Navigation Link", "Navigating to settings")}
              >
                View Documentation &rarr;
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. ACTION FEEDBACK & TOAST SYSTEM                        */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            2. Action Feedback & Toast Notifications
          </h2>
          <p className="text-xs text-zinc-400">
            Meaningful feedback across all user interactions, optimistic mutations, and offline sync.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Button
            variant="emerald"
            className="flex items-center justify-center gap-2"
            onClick={() =>
              success(
                "Task Created",
                "\"Implement Offline Mode\" added to Daily Tracker"
              )
            }
          >
            <CheckCircle2 className="h-4 w-4" />
            Trigger Success Toast
          </Button>

          <Button
            variant="destructive"
            className="flex items-center justify-center gap-2"
            onClick={() =>
              error(
                "Network Error",
                "Failed to contact remote API; changes queued offline"
              )
            }
          >
            <AlertTriangle className="h-4 w-4" />
            Trigger Error Toast
          </Button>

          <Button
            variant="outline"
            className="flex items-center justify-center gap-2"
            onClick={() =>
              info(
                "Subtask Reordered",
                "Subtask order updated in Kanban stage"
              )
            }
          >
            <Info className="h-4 w-4" />
            Trigger Info Toast
          </Button>

          <Button
            variant="secondary"
            className="flex items-center justify-center gap-2"
            onClick={() =>
              toastLoading(
                "Synchronizing Outbox...",
                "Replaying 3 offline mutations to database"
              )
            }
          >
            <RefreshCw className="h-4 w-4 animate-spin text-sky-400" />
            Trigger Loading Toast
          </Button>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. KANBAN GHOST CARD DROP ANIMATION DEMO                 */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            3. Kanban Drop Preview: Ghost Card Animation
          </h2>
          <p className="text-xs text-zinc-400">
            Instead of a blank "Drop here" box, users see an accurate, semi-transparent ghost preview
            of the actual card being dropped (title, priority, description, dates, subtasks) with luminous dashed borders.
          </p>
        </div>

        {/* Interactive Kanban Simulator */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
          {(["col-1", "col-2"] as const).map((colId) => {
            const isCol1 = colId === "col-1";
            const colTitle = isCol1 ? "Planned (Backlog)" : "In Progress";
            const colCards = boardCards.filter((c) => c.column === colId);
            const isTargetCol = dragOverCol === colId && !!draggedCard;

            return (
              <div
                key={colId}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverCol !== colId) setDragOverCol(colId);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverCol(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleCardDrop(colId);
                }}
                className={cn(
                  "flex flex-col rounded-xl border bg-zinc-900/40 p-3 min-h-[260px] transition-colors duration-150",
                  dragOverCol === colId
                    ? "border-sky-500/70 bg-sky-950/15 ring-2 ring-sky-500/20"
                    : "border-zinc-800/80"
                )}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800/60 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        isCol1 ? "bg-amber-400" : "bg-sky-400"
                      )}
                    />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                      {colTitle}
                    </h3>
                    <span className="rounded-full bg-zinc-800 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
                      {colCards.length}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-500">Drag card here</span>
                </div>

                {/* Cards List */}
                <div className="space-y-3 flex-1">
                  {colCards.length === 0 && !isTargetCol && (
                    <div className="rounded-lg border border-dashed border-zinc-800/80 p-8 text-center text-xs text-zinc-600">
                      Drag card into this column to test drop preview
                    </div>
                  )}

                  {colCards.map((card) => (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedCardId(card.id);
                        e.dataTransfer.setData("text/plain", card.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggedCardId(null);
                        setDragOverCol(null);
                      }}
                      className={cn(
                        "group rounded-lg border bg-zinc-900/90 p-3.5 transition-all duration-150 hover:border-zinc-700 cursor-grab active:cursor-grabbing select-none",
                        card.column === "col-2"
                          ? "border-emerald-500/40 bg-zinc-900"
                          : "border-zinc-800",
                        draggedCardId === card.id &&
                          "opacity-30 border-dashed border-sky-400 scale-[0.98]"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <PriorityBadge priority={card.priority} />
                        <div className="flex items-center gap-1.5">
                          {card.isPinned && (
                            <span title="Pinned to Today" className="text-amber-400">
                              <Pin className="h-3 w-3 fill-current" />
                            </span>
                          )}
                          <GripVertical className="h-3.5 w-3.5 text-zinc-600 opacity-60 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>

                      <h4 className="text-xs font-semibold text-zinc-200">
                        {card.title}
                      </h4>

                      <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
                        {card.description}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {card.startDate} - {card.endDate}
                        </span>
                        <span className="flex items-center gap-1 text-zinc-400">
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          {card.subtasks.filter((s) => s.done).length}/{card.subtasks.length}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* LIVE GHOST CARD INSERTION PREVIEW */}
                  {isTargetCol && draggedCard && (
                    <div
                      key="showcase-ghost-preview"
                      className="relative overflow-hidden rounded-lg border-2 border-dashed border-sky-400/90 bg-sky-950/30 p-3.5 shadow-xl ring-2 ring-sky-500/20 backdrop-blur-sm transition-all duration-200 animate-pulse select-none"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          <PriorityBadge priority={draggedCard.priority} />
                          <span className="inline-flex items-center gap-1 rounded bg-sky-500/20 border border-sky-400/30 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                            <ArrowDown className="h-2.5 w-2.5 animate-bounce text-sky-400" />
                            Drop Preview
                          </span>
                        </div>
                        {draggedCard.isPinned && (
                          <span title="Pinned to Today" className="text-amber-400/80">
                            <Pin className="h-3 w-3 fill-current" />
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-semibold text-zinc-100 line-clamp-1">
                        {draggedCard.title}
                      </h4>

                      <p className="mt-1 text-[11px] text-zinc-400/80 line-clamp-2">
                        {draggedCard.description}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {draggedCard.startDate} - {draggedCard.endDate}
                        </span>
                        <span className="flex items-center gap-1 text-sky-300">
                          <CheckCircle2 className="h-3 w-3 text-sky-400" />
                          {draggedCard.subtasks.filter((s) => s.done).length}/
                          {draggedCard.subtasks.length}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. OFFLINE PROGRESS RING & SHADCN POPOVER DEMO           */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            4. Offline Readiness Visuals & Shadcn Popover
          </h2>
          <p className="text-xs text-zinc-400">
            SVG circular progress ring with stroke-dashoffset transition and interactive Shadcn Popover.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Progress Ring Slider */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
              Dynamic SVG Progress Ring
            </h3>
            <div className="flex items-center gap-6">
              {/* SVG Ring */}
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg className="-rotate-90 h-16 w-16" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-zinc-800"
                    fill="none"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray={2 * Math.PI * 15}
                    strokeDashoffset={
                      2 * Math.PI * 15 - (progressVal / 100) * (2 * Math.PI * 15)
                    }
                    strokeLinecap="round"
                    className="text-sky-400 transition-all duration-300 ease-out"
                    fill="none"
                  />
                </svg>
                <span className="absolute font-mono text-xs font-bold text-zinc-200">
                  {progressVal}%
                </span>
              </div>

              <div className="space-y-2 flex-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Simulate Cache Fill:</span>
                  <span className="font-mono text-sky-400">{progressVal}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={progressVal}
                  onChange={(e) => setProgressVal(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Shadcn Popover Trigger Demo */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
              Shadcn Popover Live Trigger
            </h3>
            <p className="text-xs text-zinc-400">
              Click the button below to test the exact popup attached to the sidebar offline indicator.
            </p>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>Open Offline Engine Popover</span>
                  </div>
                  <span className="font-mono text-xs text-zinc-500">P:5/5 &bull; D:5/5</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent side="top" align="center" className="w-80">
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span className="font-semibold text-zinc-100">Offline Engine</span>
                    </div>
                    <span className="rounded-full bg-emerald-950/40 text-emerald-300 border border-emerald-800/40 px-2 py-0.5 text-[10px] font-mono">
                      100% Ready
                    </span>
                  </div>

                  {/* HTML Pages list */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>HTML Page Shells (SW)</span>
                      <span className="font-mono text-[10px] text-zinc-300">5 / 5</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1 rounded bg-zinc-900/60 p-2 border border-zinc-800/60 text-[11px]">
                      {["Today's Work (/)", "Overview (/overview)", "Projects (/projects)", "Activity (/activity)", "MCP Server (/settings/mcp)"].map((p) => (
                        <div key={p} className="flex items-center justify-between">
                          <span className="text-zinc-300">{p}</span>
                          <Check className="h-3 w-3 text-emerald-400" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => success("Offline cache prewarmed", "All 5 pages and 5 APIs ready")}
                    >
                      Re-cache All
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. SKELETON LOADERS                                      */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            5. Skeleton Pulse Loaders
          </h2>
          <p className="text-xs text-zinc-400">
            Clean hairline skeletons for zero-layout-shift data fetching.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <KanbanColumnSkeleton />
          <KanbanColumnSkeleton />
          <KanbanColumnSkeleton />
        </div>
      </section>
    </div>
  );
}
