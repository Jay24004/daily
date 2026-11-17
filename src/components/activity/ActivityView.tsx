"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton, TableRowSkeleton } from "@/components/ui/skeleton";
import {
  Flame,
  Clock,
  Plus,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Layers,
} from "lucide-react";
import { formatDuration, formatDateTime } from "@/lib/utils";
import { ManualTimeModal } from "./ManualTimeModal";
import { PomodoroWidget } from "@/components/pomodoro/PomodoroWidget";
import { offlineFetch } from "@/lib/offline/sync";

export function ActivityView() {
  const [logs, setLogs] = useState<any[]>([]);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [timeEntries, setTimeEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [actRes, timeRes] = await Promise.all([
        offlineFetch("/api/activity-logs"),
        offlineFetch("/api/time-entries"),
      ]);

      if (actRes.ok) {
        const actData = await actRes.json();
        setLogs(actData.logs || []);
        setHeatmap(actData.heatmap || []);
      }

      if (timeRes.ok) {
        const timeData = await timeRes.json();
        setTimeEntries(timeData.entries || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const handleSyncComplete = () => {
      fetchData();
    };

    window.addEventListener("daily:sync_complete", handleSyncComplete);
    return () => window.removeEventListener("daily:sync_complete", handleSyncComplete);
  }, [fetchData]);

  const totalTrackedSeconds = timeEntries.reduce(
    (sum, e) => sum + (e.durationSeconds || 0),
    0
  );

  const handleDeleteTimeEntry = async (id: string) => {
    await offlineFetch(`/api/time-entries?id=${id}`, { method: "DELETE" });
    fetchData();
  };

  const getHeatmapColor = (level: number) => {
    switch (level) {
      case 1:
        return "bg-emerald-950/60 border-emerald-900/50";
      case 2:
        return "bg-emerald-800/70 border-emerald-700/60";
      case 3:
        return "bg-emerald-600/80 border-emerald-500/70";
      case 4:
        return "bg-emerald-500 text-zinc-950 font-bold border-emerald-400";
      case 0:
      default:
        return "bg-zinc-900 border-zinc-800/80";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
            <Flame className="h-3.5 w-3.5" />
            <span>Activity</span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
            Activity & Time Logs
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Track focus sessions, visualize 60-day consistency, and review activity history.
          </p>
        </div>

        <Button
          onClick={() => setIsManualModalOpen(true)}
          variant="primary"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          <span>Manual Time Log</span>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {loading ? (
          <>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-7 w-24" />
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-7 w-20" />
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-7 w-16" />
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
                <span>Total Recorded Focus</span>
                <Clock className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-zinc-100 font-mono">
                {formatDuration(totalTrackedSeconds)}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
                <span>Tracked Sessions</span>
                <Calendar className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-zinc-100">
                {timeEntries.length} sessions
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
                <span>Logged Events</span>
                <Layers className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-zinc-100">
                {logs.length} events
              </div>
            </div>
          </>
        )}
      </div>

      {/* Pomodoro Focus Timer */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Focus Timer
        </h3>
        <PomodoroWidget />
      </div>

      {/* 60-Day Activity Heatmap */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            60-Day Activity
          </h3>
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded bg-zinc-900 border border-zinc-800"></span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-950 border border-emerald-900"></span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-800 border border-emerald-700"></span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-600 border border-emerald-500"></span>
            <span className="h-2.5 w-2.5 rounded bg-emerald-500"></span>
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          {loading ? (
            <div className="flex flex-wrap gap-1.5 min-w-[500px]">
              {Array.from({ length: 60 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-4 rounded-sm" />
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 min-w-[500px]">
              {heatmap.map((cell) => (
                <div
                  key={cell.date}
                  className={`h-4 w-4 rounded-sm border transition-transform hover:scale-125 cursor-pointer ${getHeatmapColor(
                    cell.level
                  )}`}
                  title={`${cell.date}: ${cell.count} actions, ${cell.minutes}m tracked`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Two Column Layout: Time Log & Activity Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Time Entries Table */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            Time Entries
          </h3>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 overflow-hidden">
            {loading ? (
              <div className="divide-y divide-zinc-800/60 p-1">
                {Array.from({ length: 4 }).map((_, i) => (
                  <TableRowSkeleton key={i} />
                ))}
              </div>
            ) : timeEntries.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No time entries logged yet. Start a timer or click Manual Time Log.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/60 max-h-96 overflow-y-auto">
                {timeEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 text-xs hover:bg-zinc-900/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-zinc-200">
                          {entry.taskTitle}
                        </span>
                        <span className="rounded bg-zinc-800 px-1.5 py-0.2 text-[10px] text-zinc-400">
                          {entry.projectName}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
                        <span>{formatDateTime(entry.startTime)}</span>
                        {entry.notes && (
                          <>
                            <span>•</span>
                            <span className="text-zinc-400 italic">"{entry.notes}"</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-emerald-400">
                        {formatDuration(entry.durationSeconds || 0)}
                      </span>
                      <button
                        onClick={() => handleDeleteTimeEntry(entry.id)}
                        className="text-zinc-600 hover:text-rose-400"
                        title="Delete log"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
            Activity Log
          </h3>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 max-h-96 overflow-y-auto">
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-3 w-3 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-2.5 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center p-6 text-xs text-zinc-500">
                No activity recorded yet.
              </div>
            ) : (
              <div className="relative border-l border-zinc-800 ml-2 space-y-4">
                {logs.map((log) => {
                  let actionText = log.action;
                  let icon = <CheckCircle2 className="h-3 w-3 text-emerald-400" />;

                  if (log.action === "create_task") {
                    actionText = `Created task "${log.taskTitle}"`;
                    icon = <Plus className="h-3 w-3 text-sky-400" />;
                  } else if (log.action === "move_stage") {
                    actionText = `Moved "${log.taskTitle}" to ${
                      (log.details as any)?.newStageName || "new stage"
                    }`;
                    icon = <ArrowRight className="h-3 w-3 text-amber-400" />;
                  } else if (log.action === "complete_task") {
                    actionText = `Completed task "${log.taskTitle}"`;
                    icon = <CheckCircle2 className="h-3 w-3 text-emerald-400" />;
                  } else if (log.action === "log_time") {
                    actionText = `Tracked ${
                      (log.details as any)?.durationMinutes || 0
                    }m on "${log.taskTitle}"`;
                    icon = <Clock className="h-3 w-3 text-emerald-400" />;
                  } else if (log.action === "create_project") {
                    actionText = `Created project "${(log.details as any)?.name}"`;
                    icon = <Layers className="h-3 w-3 text-violet-400" />;
                  }

                  return (
                    <div key={log.id} className="relative pl-5">
                      <span className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                        <span className="h-1 w-1 rounded-full bg-zinc-400"></span>
                      </span>

                      <div className="text-xs">
                        <span className="text-zinc-200 font-medium">{actionText}</span>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-zinc-500">
                          <span>{log.projectName}</span>
                          <span>•</span>
                          <span>{formatDateTime(log.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ManualTimeModal
        open={isManualModalOpen}
        onOpenChange={setIsManualModalOpen}
        onSuccess={fetchData}
      />
    </div>
  );
}
