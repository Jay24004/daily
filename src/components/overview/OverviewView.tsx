"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PomodoroWidget } from "@/components/pomodoro/PomodoroWidget";
import { Button } from "@/components/ui/button";
import { Badge, PriorityBadge } from "@/components/ui/badge";
import { Skeleton, CardSkeleton, TableRowSkeleton } from "@/components/ui/skeleton";
import {
  FolderKanban,
  CalendarCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Calendar,
  Flame,
} from "lucide-react";
import { cn, formatShortDate, formatDuration } from "@/lib/utils";
import { offlineFetch } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";

export function OverviewView() {
  const router = useRouter();
  const [projects, setProjects] = useState<any[]>([]);
  const [todaysTasks, setTodaysTasks] = useState<any[]>([]);
  const [todayCounts, setTodayCounts] = useState({
    total: 0,
    overdue: 0,
    activeFocus: 0,
    scheduled: 0,
    completed: 0,
  });
  const [upcomingTasks, setUpcomingTasks] = useState<any[]>([]);
  const [totalTrackedSeconds, setTotalTrackedSeconds] = useState(0);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const [projRes, todayRes, timeRes, actRes] = await Promise.all([
        offlineFetch("/api/projects"),
        offlineFetch("/api/today"),
        offlineFetch("/api/time-entries"),
        offlineFetch("/api/activity-logs"),
      ]);

      if (projRes.ok) {
        const pData = await projRes.json();
        setProjects(pData.projects || []);
      }

      if (todayRes.ok) {
        const tData = await todayRes.json();
        setTodaysTasks(tData.tasks || []);
        setTodayCounts(tData.counts || {});
      }

      if (timeRes.ok) {
        const tmData = await timeRes.json();
        const entries = tmData.entries || [];
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

        const todayEntries = entries.filter(
          (e: any) => new Date(e.startTime) >= todayStart
        );
        const totalSecs = todayEntries.reduce(
          (acc: number, e: any) => acc + (e.durationSeconds || 0),
          0
        );
        setTotalTrackedSeconds(totalSecs);
      }

      if (actRes.ok) {
        const aData = await actRes.json();
        setRecentLogs((aData.logs || []).slice(0, 5));
      }

      const tasksRes = await offlineFetch("/api/tasks");
      if (tasksRes.ok) {
        const allTasksData = await tasksRes.json();
        const all = allTasksData.tasks || [];
        const now = new Date();
        const nextWeek = new Date(now.getTime() + 7 * 24 * 3600 * 1000);

        const upcoming = all
          .filter((t: any) => {
            if (t.completedAt) return false;
            if (!t.endDate) return false;
            const due = new Date(t.endDate);
            return due >= now && due <= nextWeek;
          })
          .sort(
            (a: any, b: any) =>
              new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
          )
          .slice(0, 5);

        setUpcomingTasks(upcoming);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();

    const handleSyncComplete = () => {
      loadOverview();
    };

    window.addEventListener("daily:sync_complete", handleSyncComplete);
    return () => window.removeEventListener("daily:sync_complete", handleSyncComplete);
  }, [loadOverview]);

  const totalTasksCount = projects.reduce((sum, p) => sum + (p.taskCount || 0), 0);
  const totalCompletedCount = projects.reduce((sum, p) => sum + (p.completedCount || 0), 0);
  const overallRate = totalTasksCount > 0 ? Math.round((totalCompletedCount / totalTasksCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">
            Overview
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Project progress, daily agenda, and focus tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            onMouseEnter={() => prefetchRouteAndApis("/", router)}
          >
            <Button variant="outline" size="sm">
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>Today's Work</span>
            </Button>
          </Link>
          <Link
            href="/projects"
            onMouseEnter={() => prefetchRouteAndApis("/projects", router)}
          >
            <Button variant="primary" size="sm">
              <FolderKanban className="h-3.5 w-3.5" />
              <span>All Projects</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Row */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-14" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Active Projects</span>
              <FolderKanban className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-zinc-100 font-mono">{projects.length}</div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Overall Progress</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-400 font-mono">
              {overallRate}%
            </div>
            <div className="mt-1 text-[10px] text-zinc-500">
              {totalCompletedCount} of {totalTasksCount} done
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Focus Today</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-zinc-100 font-mono">
              {formatDuration(totalTrackedSeconds)}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Today's Tasks</span>
              <CalendarCheck className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-400 font-mono">
              {todayCounts.activeFocus + todayCounts.scheduled}
            </div>
            <div className="mt-1 text-[10px] text-zinc-500">
              {todayCounts.completed} completed today
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Overdue</span>
              <AlertCircle className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-400 font-mono">
              {todayCounts.overdue}
            </div>
            <div className="mt-1 text-[10px] text-zinc-500">Needs attention</div>
          </div>
        </div>
      )}

      {/* Main Two-Column Section: Pomodoro Sprint & Today's Top Work */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Focus Timer (5 cols) */}
        <div className="lg:col-span-5 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Focus Timer
          </h3>
          <PomodoroWidget />
        </div>

        {/* Right Column: Today's Work Snapshot (7 cols) */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Today's Agenda ({todaysTasks.length})
            </h3>
            <Link
              href="/"
              onMouseEnter={() => prefetchRouteAndApis("/", router)}
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <TableRowSkeleton key={i} />
                ))}
              </div>
            ) : todaysTasks.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No tasks scheduled for today. Pin tasks or set due dates to see them here.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60 max-h-80 overflow-y-auto">
                {todaysTasks.slice(0, 5).map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400">
                          {t.project?.name || "Project"}
                        </span>
                        {t.isOverdue && <Badge variant="rose">Overdue</Badge>}
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <h4
                        className={cn(
                          "text-xs font-semibold text-zinc-200 truncate",
                          t.completedAt && "line-through text-zinc-500"
                        )}
                      >
                        {t.title}
                      </h4>
                    </div>

                    <span className="rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400 font-medium">
                      {t.stage?.name || "Stage"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Project Status Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Projects ({projects.length})
          </h3>
          <Link
            href="/projects"
            onMouseEnter={() => prefetchRouteAndApis("/projects", router)}
            className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
          >
            Manage <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const pct = p.taskCount > 0 ? Math.round((p.completedCount / p.taskCount) * 100) : 0;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  onMouseEnter={() => prefetchRouteAndApis(`/projects/${p.id}`, router)}
                  className="group rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-4 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          p.color === "amber"
                            ? "bg-amber-400"
                            : p.color === "emerald"
                            ? "bg-emerald-400"
                            : p.color === "rose"
                            ? "bg-rose-400"
                            : p.color === "violet"
                            ? "bg-violet-400"
                            : "bg-sky-400"
                        )}
                      />
                      <h4 className="text-sm font-semibold text-zinc-100 group-hover:text-zinc-300 transition-colors">
                        {p.name}
                      </h4>
                    </div>
                    <span className="text-xs font-mono font-semibold text-zinc-300">{pct}%</span>
                  </div>

                  {p.description && (
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-1">{p.description}</p>
                  )}

                  <div className="mt-3 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{p.taskCount} tasks</span>
                    <span>{p.completedCount} done</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Grid: Upcoming Deadlines & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming 7 Days */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Upcoming (Next 7 Days)
          </h3>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <TableRowSkeleton key={i} />
                ))}
              </div>
            ) : upcomingTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                No upcoming deadlines in the next 7 days.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60">
                {upcomingTasks.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-200">{t.title}</h4>
                      <span className="text-[10px] text-zinc-500">
                        Due {formatShortDate(t.endDate)}
                      </span>
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Audit Feed */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" /> Recent Activity
          </h3>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <TableRowSkeleton key={i} />
                ))}
              </div>
            ) : recentLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                No recent activity recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {recentLogs.map((l) => (
                  <div key={l.id} className="text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-zinc-500"></span>
                      <span className="text-zinc-200">
                        {l.action === "create_task"
                          ? `Created task "${l.taskTitle}"`
                          : l.action === "move_stage"
                          ? `Moved "${l.taskTitle}"`
                          : l.action === "complete_task"
                          ? `Completed "${l.taskTitle}"`
                          : l.action}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500">{l.projectName}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
