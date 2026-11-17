"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TaskQuickCard } from "./TaskQuickCard";
import { QuickAddTaskModal } from "./QuickAddTaskModal";
import { PomodoroWidget } from "@/components/pomodoro/PomodoroWidget";
import { Button } from "@/components/ui/button";
import { Skeleton, CardSkeleton } from "@/components/ui/skeleton";
import {
  CalendarCheck,
  Plus,
  AlertCircle,
  CheckCircle2,
  Clock,
  Target,
  Flame,
} from "lucide-react";

export function TodaysWorkView() {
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

  const fetchTodaysWork = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/today");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
        setCounts(data.counts || {});
      }

      const projRes = await fetch("/api/projects");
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
  }, [fetchTodaysWork]);

  const overdueTasks = tasks.filter((t) => t.statusCategory === "overdue");
  const activeAndScheduledTasks = tasks.filter(
    (t) => t.statusCategory === "active_focus" || t.statusCategory === "scheduled"
  );
  const completedTasks = tasks.filter((t) => t.statusCategory === "completed");

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const completionPercent =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">
            {todayFormatted}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tasks scheduled for today, active items, and overdue work.
          </p>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Metrics Row */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-12" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span>Overdue</span>
              <AlertCircle className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-400 font-mono">{counts.overdue}</div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span>In Progress</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-400 font-mono">{counts.activeFocus}</div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span>Scheduled</span>
              <CalendarCheck className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-sky-400 font-mono">{counts.scheduled}</div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span>Completed</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-400 font-mono">{counts.completed}</div>
          </div>
        </div>
      )}

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Tasks Section (8 cols) */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {/* Loading Skeletons */}
          {loading && (
            <div className="space-y-4">
              <Skeleton className="h-4 w-32" />
              <div className="grid gap-3">
                {[1, 2, 3].map((i) => (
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

          {/* Overdue Section */}
          {!loading && overdueTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                  Overdue ({overdueTasks.length})
                </h3>
              </div>
              <div className="grid gap-3">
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

          {/* Active & Scheduled Section */}
          {!loading && activeAndScheduledTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Tasks ({activeAndScheduledTasks.length})
                </h3>
              </div>
              <div className="grid gap-3">
                {activeAndScheduledTasks.map((task) => (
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

          {/* Completed Today Section */}
          {!loading && completedTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Completed Today ({completedTasks.length})
                </h3>
              </div>
              <div className="grid gap-3">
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

        {/* Right Column: Focus Timer & Today's Summary (4 cols) */}
        <div className="space-y-4 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-4">
          {/* Focus Timer Widget */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-amber-400" />
              <span>Focus Timer (25m / 5m)</span>
            </h3>
            <PomodoroWidget />
          </div>

          {/* Daily Velocity Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-emerald-400" />
                <span>Today's Progress</span>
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
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Total Active</span>
                <span className="text-base font-bold text-zinc-100 font-mono">{counts.total}</span>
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
