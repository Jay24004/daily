"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TaskQuickCard } from "./TaskQuickCard";
import { QuickAddTaskModal } from "./QuickAddTaskModal";
import { PomodoroWidget } from "@/components/pomodoro/PomodoroWidget";
import { Button } from "@/components/ui/button";
import { Badge, PriorityBadge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton, CardSkeleton } from "@/components/ui/skeleton";
import { useTimer } from "@/components/layout/TimerContext";
import { offlineFetch } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";
import {
  CalendarCheck,
  Plus,
  AlertCircle,
  CheckCircle2,
  Clock,
  Target,
  Flame,
  Play,
  Pause,
  Square,
  Sparkles,
  ArrowRight,
  Pin,
  Calendar,
  Check,
} from "lucide-react";
import { cn, formatShortDate, formatDuration } from "@/lib/utils";

type ViewTab = "focus" | "all" | "overdue" | "done";

export function TodaysWorkView() {
  const {
    activeTimer,
    elapsedSeconds,
    startTimer,
    stopTimer,
    pomodoroTaskId,
    pomodoroIsRunning,
    startPomodoro,
    pausePomodoro,
    resumePomodoro,
  } = useTimer();
  const router = useRouter();

  const [tasks, setTasks] = useState<any[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    overdue: 0,
    activeFocus: 0,
    scheduled: 0,
    completed: 0,
  });
  const [stages, setStages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>("focus");

  const fetchTodaysWork = useCallback(async () => {
    try {
      setLoading(true);
      const res = await offlineFetch("/api/today");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
        setCounts(data.counts || {});
      }

      const projRes = await offlineFetch("/api/projects");
      if (projRes.ok) {
        const projData = await projRes.json();
        const allStages: any[] = [];
        projData.projects?.forEach((p: any) => {
          p.stages?.forEach((s: any) => {
            if (!allStages.some((st) => st.id === s.id)) {
              allStages.push(s);
            }
          });
        });
        setStages(allStages);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodaysWork();

    const handleSyncComplete = () => {
      fetchTodaysWork();
    };

    window.addEventListener("daily:sync_complete", handleSyncComplete);
    return () => window.removeEventListener("daily:sync_complete", handleSyncComplete);
  }, [fetchTodaysWork]);

  const overdueTasks = tasks.filter((t) => t.statusCategory === "overdue");
  const activeAndScheduledTasks = tasks.filter(
    (t) => t.statusCategory === "active_focus" || t.statusCategory === "scheduled"
  );
  const completedTasks = tasks.filter((t) => t.statusCategory === "completed");
  const incompleteTasks = tasks.filter((t) => !t.completedAt);

  // Identify the single Spotlight / Primary Focus task
  const activeTrackedId = activeTimer?.taskId || (pomodoroIsRunning ? pomodoroTaskId : null);
  const currentlyRunningTask = tasks.find((t) => t.id === activeTrackedId && !t.completedAt);
  const topPinnedTask = tasks.find((t) => t.isPinnedToday && !t.completedAt);
  const topUrgentOverdueTask = tasks.find(
    (t) => t.statusCategory === "overdue" && t.priority === "urgent" && !t.completedAt
  );
  const topActiveTask = tasks.find(
    (t) => t.statusCategory === "active_focus" && !t.completedAt
  );
  const firstIncomplete = tasks.find((t) => !t.completedAt);

  const spotlightTask =
    currentlyRunningTask ||
    topPinnedTask ||
    topUrgentOverdueTask ||
    topActiveTask ||
    firstIncomplete;

  // Remaining incomplete tasks for "Up Next" (excluding the spotlight task)
  const remainingIncomplete = incompleteTasks.filter(
    (t) => !spotlightTask || t.id !== spotlightTask.id
  );
  const upNextTasks = remainingIncomplete.slice(0, 3);

  // Subtask quick toggle inside Spotlight card
  const handleToggleSpotlightSubtask = async (subId: string, currentStatus: boolean) => {
    await offlineFetch("/api/subtasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: subId, isCompleted: !currentStatus }),
    });
    fetchTodaysWork();
  };

  // Change spotlight task stage
  const handleSpotlightStageChange = async (newStageId: string) => {
    if (!spotlightTask || !newStageId || newStageId === spotlightTask.stageId) return;
    await offlineFetch(`/api/tasks/${spotlightTask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stageId: newStageId }),
    });
    fetchTodaysWork();
  };

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const completionPercent =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  const isStopwatchRunningOnSpotlight = activeTimer?.taskId === spotlightTask?.id;
  const isPomodoroRunningOnSpotlight =
    pomodoroTaskId === spotlightTask?.id && pomodoroIsRunning;

  return (
    <div className="space-y-6">
      {/* Calm Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800/80 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">
            {todayFormatted}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            {incompleteTasks.length} to do &bull; {counts.completed} completed
            {counts.overdue > 0 ? ` \u2022 ${counts.overdue} overdue` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Focused View Tabs */}
          <div className="flex rounded-lg bg-zinc-900 p-1 border border-zinc-800 text-xs">
            <button
              onClick={() => setActiveTab("focus")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                activeTab === "focus"
                  ? "bg-zinc-800 text-zinc-100 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              Focus
            </button>
            <button
              onClick={() => setActiveTab("all")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                activeTab === "all"
                  ? "bg-zinc-800 text-zinc-100 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              All ({incompleteTasks.length})
            </button>
            {counts.overdue > 0 && (
              <button
                onClick={() => setActiveTab("overdue")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  activeTab === "overdue"
                    ? "bg-rose-950/60 text-rose-300 font-semibold shadow-sm"
                    : "text-rose-400/80 hover:text-rose-300"
                )}
              >
                Overdue ({counts.overdue})
              </button>
            )}
            {counts.completed > 0 && (
              <button
                onClick={() => setActiveTab("done")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  activeTab === "done"
                    ? "bg-zinc-800 text-zinc-100 font-semibold shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                Done ({counts.completed})
              </button>
            )}
          </div>

          <Button
            onClick={() => setIsAddModalOpen(true)}
            variant="primary"
            size="sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Focused Agenda (8 cols) */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {/* Loading Skeletons */}
          {loading && (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
              <div className="grid gap-3">
                {[1, 2].map((i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 p-12 text-center">
              <div className="rounded-lg bg-zinc-900 p-2.5 text-zinc-400 border border-zinc-800">
                <CalendarCheck className="h-5 w-5 text-zinc-400" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-zinc-200">No tasks for today</h3>
              <p className="mt-1 text-xs text-zinc-500 max-w-sm">
                Tasks scheduled for today, in progress, or overdue across any project will appear here.
              </p>
              <Button
                onClick={() => setIsAddModalOpen(true)}
                variant="secondary"
                size="sm"
                className="mt-4"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 1: FOCUS VIEW (Default: Spotlight + Top 3 Up Next)   */}
          {/* ======================================================== */}
          {!loading && activeTab === "focus" && (
            <div className="space-y-6">
              {/* Quiet Overdue Banner (if any) */}
              {counts.overdue > 0 && (
                <div className="flex items-center justify-between rounded-lg border border-rose-900/40 bg-rose-950/20 px-3.5 py-2.5 text-xs text-rose-300">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                    <span>
                      <strong>{counts.overdue} overdue task{counts.overdue > 1 ? "s" : ""}</strong> require attention.
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab("overdue")}
                    className="font-medium underline hover:text-rose-200 transition-colors"
                  >
                    Review Overdue &rarr;
                  </button>
                </div>
              )}

              {/* SPOTLIGHT HERO CARD: The #1 Thing to Focus On */}
              {spotlightTask && (
                <div
                  className={cn(
                    "rounded-xl border p-5 transition-all shadow-lg",
                    isStopwatchRunningOnSpotlight || isPomodoroRunningOnSpotlight
                      ? "border-emerald-500/60 bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-emerald-950/20"
                      : "border-zinc-700/80 bg-zinc-900/90 shadow-zinc-950/40"
                  )}
                >
                  {/* Spotlight Header Row */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400 border border-amber-400/20">
                        <Target className="h-3 w-3" />
                        {isStopwatchRunningOnSpotlight || isPomodoroRunningOnSpotlight
                          ? "Active Focus"
                          : "Primary Focus Today"}
                      </span>

                      {spotlightTask.projectId ? (
                        <Link
                          href={`/projects/${spotlightTask.projectId}`}
                          onMouseEnter={() => prefetchRouteAndApis(`/projects/${spotlightTask.projectId}`, router)}
                          className={cn(
                            "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border hover:underline transition-colors",
                            spotlightTask.project?.color === "amber"
                              ? "bg-amber-950/40 text-amber-300 border-amber-800/40"
                              : spotlightTask.project?.color === "emerald"
                              ? "bg-emerald-950/40 text-emerald-300 border-emerald-800/40"
                              : spotlightTask.project?.color === "rose"
                              ? "bg-rose-950/40 text-rose-300 border-rose-800/40"
                              : spotlightTask.project?.color === "violet"
                              ? "bg-violet-950/40 text-violet-300 border-violet-800/40"
                              : "bg-sky-950/40 text-sky-300 border-sky-800/40"
                          )}
                        >
                          {spotlightTask.project?.name || "Project"}
                        </Link>
                      ) : (
                        <span
                          className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border bg-zinc-800 text-zinc-300 border-zinc-700"
                        >
                          {spotlightTask.project?.name || "Project"}
                        </span>
                      )}

                      <PriorityBadge priority={spotlightTask.priority} />
                    </div>

                    {/* Stage Selector */}
                    <div className="shrink-0">
                      <Select
                        value={spotlightTask.stageId}
                        onValueChange={handleSpotlightStageChange}
                      >
                        <SelectTrigger className="h-7 w-[120px] bg-zinc-950 border-zinc-800 text-xs">
                          <SelectValue placeholder="Stage" />
                        </SelectTrigger>
                        <SelectContent>
                          {(stages.filter((st: any) => !st.projectId || st.projectId === spotlightTask.projectId).length > 0
                            ? stages.filter((st: any) => !st.projectId || st.projectId === spotlightTask.projectId)
                            : stages
                          ).map((st: any) => (
                            <SelectItem key={st.id} value={st.id}>
                              {st.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Spotlight Title & Description */}
                  <h3 className="text-base sm:text-lg font-bold text-zinc-100 mt-1">
                    {spotlightTask.title}
                  </h3>

                  {spotlightTask.description && (
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                      {spotlightTask.description}
                    </p>
                  )}

                  {/* Direct Checklist: Subtasks with 1-click toggles */}
                  {spotlightTask.subtasks && spotlightTask.subtasks.length > 0 && (
                    <div className="mt-4 rounded-lg bg-zinc-950/70 p-3 border border-zinc-800/80 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        <span>Checklist Steps</span>
                        <span>
                          {spotlightTask.subtasks.filter((s: any) => s.isCompleted).length} /{" "}
                          {spotlightTask.subtasks.length}
                        </span>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {spotlightTask.subtasks.map((sub: any) => (
                          <div
                            key={sub.id}
                            onClick={() => handleToggleSpotlightSubtask(sub.id, sub.isCompleted)}
                            className="flex items-center gap-2.5 text-xs cursor-pointer group/sub py-0.5"
                          >
                            <span
                              className={cn(
                                "h-4 w-4 rounded border flex items-center justify-center transition-colors",
                                sub.isCompleted
                                  ? "bg-emerald-500 border-emerald-500 text-zinc-950"
                                  : "border-zinc-700 bg-zinc-900 group-hover/sub:border-zinc-500"
                              )}
                            >
                              {sub.isCompleted && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={cn(
                                "transition-colors",
                                sub.isCompleted
                                  ? "line-through text-zinc-500"
                                  : "text-zinc-200 group-hover/sub:text-zinc-100"
                              )}
                            >
                              {sub.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Spotlight Action Row: 1-Click to Start */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/60 pt-3">
                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                      {(spotlightTask.startDate || spotlightTask.endDate) && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {spotlightTask.endDate ? formatShortDate(spotlightTask.endDate) : "Today"}
                        </span>
                      )}
                      {spotlightTask.totalSecondsToday > 0 && (
                        <span className="flex items-center gap-1 text-emerald-400 font-mono">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(spotlightTask.totalSecondsToday)} today
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Start Focus (Pomodoro) */}
                      <Button
                        variant={isPomodoroRunningOnSpotlight ? "secondary" : "amber"}
                        size="sm"
                        onClick={() => {
                          if (isPomodoroRunningOnSpotlight) {
                            pausePomodoro();
                          } else {
                            startPomodoro(spotlightTask.id, spotlightTask.title);
                            resumePomodoro();
                          }
                        }}
                        className="font-semibold"
                      >
                        {isPomodoroRunningOnSpotlight ? (
                          <>
                            <Pause className="h-3.5 w-3.5 mr-1" />
                            Pause Focus
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 mr-1 fill-current" />
                            Start Focus (25m)
                          </>
                        )}
                      </Button>

                      {/* Stopwatch Track */}
                      {isStopwatchRunningOnSpotlight ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => stopTimer()}
                        >
                          <Square className="h-3 w-3 mr-1 fill-current" />
                          <span>Stop ({formatDuration(elapsedSeconds)})</span>
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startTimer(spotlightTask.id)}
                          title="Track live stopwatch"
                        >
                          <Clock className="h-3.5 w-3.5 mr-1" />
                          Track Live
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* UP NEXT SECTION: Just the Top 2-3 Remaining Priority Items */}
              {upNextTasks.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Up Next ({upNextTasks.length})
                    </h4>
                    {remainingIncomplete.length > 3 && (
                      <button
                        onClick={() => setActiveTab("all")}
                        className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
                      >
                        Show all {remainingIncomplete.length} tasks &rarr;
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2.5">
                    {upNextTasks.map((task) => (
                      <TaskQuickCard
                        key={task.id}
                        task={task}
                        stages={stages}
                        onTaskUpdated={fetchTodaysWork}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* All Caught Up */}
              {!spotlightTask && (
                <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                  <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
                  All scheduled tasks for today are completed!
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: ALL TASKS VIEW (Browse all active items)          */}
          {/* ======================================================== */}
          {!loading && activeTab === "all" && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                All Active Tasks ({incompleteTasks.length})
              </h4>
              <div className="grid gap-2.5">
                {incompleteTasks.map((task) => (
                  <TaskQuickCard
                    key={task.id}
                    task={task}
                    stages={stages}
                    onTaskUpdated={fetchTodaysWork}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: OVERDUE VIEW                                      */}
          {/* ======================================================== */}
          {!loading && activeTab === "overdue" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                  Overdue Items Requiring Attention ({overdueTasks.length})
                </h4>
              </div>
              <div className="grid gap-2.5">
                {overdueTasks.map((task) => (
                  <TaskQuickCard
                    key={task.id}
                    task={task}
                    stages={stages}
                    onTaskUpdated={fetchTodaysWork}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: COMPLETED VIEW                                    */}
          {/* ======================================================== */}
          {!loading && activeTab === "done" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Completed Today ({completedTasks.length})
                </h4>
              </div>
              <div className="grid gap-2.5">
                {completedTasks.map((task) => (
                  <TaskQuickCard
                    key={task.id}
                    task={task}
                    stages={stages}
                    onTaskUpdated={fetchTodaysWork}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Focus Timer & Momentum (4 cols) */}
        <div className="space-y-4 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-4">
          {/* Focus Timer Widget */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-amber-400" />
              <span>Focus Timer (25m / 5m)</span>
            </h3>
            <PomodoroWidget />
          </div>

          {/* Daily Momentum Summary */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-emerald-400" />
                <span>Today's Completion</span>
              </span>
              <span className="font-mono text-zinc-400">{completionPercent}%</span>
            </div>

            <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-zinc-400">
              <div className="rounded-lg bg-zinc-900/60 p-2.5 border border-zinc-800/80">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">To Do Today</span>
                <span className="text-base font-bold text-zinc-100 font-mono">{incompleteTasks.length}</span>
              </div>
              <div className="rounded-lg bg-zinc-900/60 p-2.5 border border-zinc-800/80">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Done Today</span>
                <span className="text-base font-bold text-emerald-400 font-mono">{counts.completed}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Add Modal */}
      <QuickAddTaskModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={fetchTodaysWork}
      />
    </div>
  );
}
