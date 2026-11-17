"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TaskQuickCard } from "./TaskQuickCard";
import { QuickAddTaskModal } from "./QuickAddTaskModal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CalendarCheck,
  Plus,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Calendar,
  Layers,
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

      // Also fetch projects/stages to populate stage selectors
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
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>Today's Work Agenda</span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
            {todayFormatted}
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Aggregated tasks across all active projects matching today's timeline, pins, and deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsAddModalOpen(true)}
            variant="primary"
            size="sm"
            className="shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task for Today</span>
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-rose-900/40 bg-zinc-900/60 p-3.5">
          <div className="flex items-center justify-between text-xs text-rose-300 font-medium">
            <span>Overdue Attention</span>
            <AlertCircle className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-400">{counts.overdue}</div>
        </div>

        <div className="rounded-xl border border-amber-900/40 bg-zinc-900/60 p-3.5">
          <div className="flex items-center justify-between text-xs text-amber-300 font-medium">
            <span>Active Focus</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-400">{counts.activeFocus}</div>
        </div>

        <div className="rounded-xl border border-sky-900/40 bg-zinc-900/60 p-3.5">
          <div className="flex items-center justify-between text-xs text-sky-300 font-medium">
            <span>Scheduled Today</span>
            <CalendarCheck className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-400">{counts.scheduled}</div>
        </div>

        <div className="rounded-xl border border-emerald-900/40 bg-zinc-900/60 p-3.5">
          <div className="flex items-center justify-between text-xs text-emerald-300 font-medium">
            <span>Completed Today</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">{counts.completed}</div>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
          Loading today's agenda...
        </div>
      )}

      {/* Empty State */}
      {!loading && tasks.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
          <div className="rounded-full bg-zinc-900 p-3 text-zinc-400 border border-zinc-800">
            <CalendarCheck className="h-6 w-6 text-amber-400" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-zinc-200">No tasks for today</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            Everything is clear! Tasks scheduled for today, pinned tasks, or overdue items from any project will show up here.
          </p>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            variant="secondary"
            size="sm"
            className="mt-4"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Today's Task
          </Button>
        </div>
      )}

      {/* Content Groups */}
      {!loading && tasks.length > 0 && (
        <div className="space-y-6">
          {/* Overdue Section */}
          {overdueTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-rose-400">
                  Overdue Incomplete ({overdueTasks.length})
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
          {activeAndScheduledTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-400"></span>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-200">
                  Today's Active Focus & Scheduled ({activeAndScheduledTasks.length})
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
          {completedTasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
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
      )}

      {/* Quick Add Modal */}
      <QuickAddTaskModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={fetchTodaysWork}
      />
    </div>
  );
}
