"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, PriorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTimer } from "@/components/layout/TimerContext";
import { offlineFetch } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";
import {
  Play,
  Square,
  CheckCircle2,
  Circle,
  Calendar,
  ChevronDown,
  ChevronRight,
  Pin,
  Plus,
  Clock,
} from "lucide-react";
import { cn, formatShortDate, formatDuration } from "@/lib/utils";

interface TaskQuickCardProps {
  task: any;
  stages: any[];
  onTaskUpdated: () => void;
  onEditTask?: (task: any) => void;
}

export function TaskQuickCard({
  task,
  stages,
  onTaskUpdated,
  onEditTask,
}: TaskQuickCardProps) {
  const router = useRouter();
  const { activeTimer, elapsedSeconds, startTimer, stopTimer } = useTimer();
  const [expanded, setExpanded] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [submittingSubtask, setSubmittingSubtask] = useState(false);

  const isTimerRunningOnThisTask = activeTimer?.taskId === task.id;
  const isCompleted = !!task.completedAt;
  const isOverdue = task.isOverdue;

  // Handle stage change directly from card
  const handleStageChange = async (newStageId: string) => {
    if (!newStageId || newStageId === task.stageId) return;
    await offlineFetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stageId: newStageId }),
    });
    onTaskUpdated();
  };

  // Toggle subtask completion
  const handleToggleSubtask = async (subtaskId: string, currentStatus: boolean) => {
    await offlineFetch("/api/subtasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: subtaskId, isCompleted: !currentStatus }),
    });
    onTaskUpdated();
  };

  // Add new subtask directly
  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;

    setSubmittingSubtask(true);
    await offlineFetch("/api/subtasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, title: newSubtaskTitle.trim() }),
    });
    setNewSubtaskTitle("");
    setSubmittingSubtask(false);
    onTaskUpdated();
  };

  // Toggle pinned for today
  const handleTogglePin = async () => {
    await offlineFetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinnedToday: !task.isPinnedToday }),
    });
    onTaskUpdated();
  };

  const subtasks = task.subtasks || [];
  const completedSubsCount = subtasks.filter((s: any) => s.isCompleted).length;

  return (
    <div
      className={cn(
        "group relative rounded-xl border bg-zinc-900/60 p-4 transition-colors hover:border-zinc-700/80 hover:bg-zinc-900/90",
        isTimerRunningOnThisTask
          ? "border-emerald-600/60 bg-zinc-900/90"
          : isOverdue
          ? "border-rose-900/40 bg-rose-950/10"
          : isCompleted
          ? "border-zinc-800/40 bg-zinc-950/40 opacity-75"
          : "border-zinc-800/80"
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-3.5 sm:p-4">
        {/* Left Section: Details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            {/* Project Tag with Hover Prefetch */}
            {task.projectId ? (
              <Link
                href={`/projects/${task.projectId}`}
                onMouseEnter={() => prefetchRouteAndApis(`/projects/${task.projectId}`, router)}
                className={cn(
                  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border hover:underline transition-colors",
                  task.project?.color === "amber"
                    ? "bg-amber-950/40 text-amber-300 border-amber-800/40"
                    : task.project?.color === "emerald"
                    ? "bg-emerald-950/40 text-emerald-300 border-emerald-800/40"
                    : task.project?.color === "rose"
                    ? "bg-rose-950/40 text-rose-300 border-rose-800/40"
                    : task.project?.color === "violet"
                    ? "bg-violet-950/40 text-violet-300 border-violet-800/40"
                    : "bg-sky-950/40 text-sky-300 border-sky-800/40"
                )}
              >
                {task.project?.name || "Project"}
              </Link>
            ) : (
              <span
                className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border bg-zinc-800 text-zinc-400 border-zinc-700"
              >
                {task.project?.name || "Project"}
              </span>
            )}

            {/* Overdue Badge */}
            {isOverdue && <Badge variant="rose">Overdue</Badge>}

            {/* Priority Badge */}
            <PriorityBadge priority={task.priority} />

            {/* Pin indicator */}
            <button
              onClick={handleTogglePin}
              title={task.isPinnedToday ? "Pinned to Today" : "Pin to Today"}
              className={cn(
                "p-1 rounded hover:bg-zinc-800 text-xs transition-colors",
                task.isPinnedToday ? "text-amber-400" : "text-zinc-600 hover:text-zinc-400"
              )}
            >
              <Pin className="h-3.5 w-3.5 fill-current" />
            </button>
          </div>

          {/* Title */}
          <h4
            onClick={() => onEditTask && onEditTask(task)}
            className={cn(
              "text-sm font-semibold text-zinc-100 cursor-pointer hover:text-amber-300 transition-colors",
              isCompleted && "line-through text-zinc-500"
            )}
          >
            {task.title}
          </h4>

          {/* Description */}
          {task.description && (
            <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
              {task.description}
            </p>
          )}

          {/* Metadata Row: Dates & Subtasks toggle */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
            {/* Dates */}
            {(task.startDate || task.endDate) && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-zinc-400" />
                <span>
                  {task.startDate ? formatShortDate(task.startDate) : "Start"}
                  {" → "}
                  {task.endDate ? formatShortDate(task.endDate) : "End"}
                </span>
              </span>
            )}

            {/* Time tracked today */}
            {task.totalSecondsToday > 0 && (
              <span className="flex items-center gap-1 text-emerald-400 font-mono">
                <Clock className="h-3 w-3" />
                {formatDuration(task.totalSecondsToday)}
              </span>
            )}

            {/* Subtasks Count Button */}
            {subtasks.length > 0 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-1 rounded bg-zinc-800/80 px-2 py-0.5 text-zinc-300 hover:bg-zinc-700/80 transition-colors"
              >
                {expanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
                <span>
                  {completedSubsCount}/{subtasks.length} subtasks
                </span>
              </button>
            )}

            {subtasks.length === 0 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-zinc-600 hover:text-zinc-400 transition-colors text-[11px]"
              >
                + Add subtask
              </button>
            )}
          </div>
        </div>

        {/* Right Section: Stage Selector & Stopwatch Actions */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 pt-2.5 sm:pt-0 border-t border-zinc-800/60 sm:border-t-0 shrink-0">
          {/* Stage Dropdown Selector */}
          <Select
            value={task.stageId}
            onValueChange={handleStageChange}
          >
            <SelectTrigger className="h-7 w-[124px] bg-zinc-950 border-zinc-800 text-xs">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              {(stages.filter((st: any) => !st.projectId || st.projectId === task.projectId).length > 0
                ? stages.filter((st: any) => !st.projectId || st.projectId === task.projectId)
                : stages
              ).map((st: any) => (
                <SelectItem key={st.id} value={st.id}>
                  {st.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Stopwatch Button */}
          {isTimerRunningOnThisTask ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => stopTimer()}
              className="h-7 text-xs font-semibold"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>{formatDuration(elapsedSeconds)}</span>
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => startTimer(task.id)}
              className="h-7 text-xs hover:border-emerald-600/50 hover:text-emerald-400 transition-colors"
              title="Start Timer"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Track</span>
            </Button>
          )}
        </div>
      </div>

      {/* Expanded Subtasks Checklist Section */}
      {expanded && (
        <div className="mt-3.5 border-t border-zinc-800/60 pt-3">
          <div className="space-y-1.5">
            {subtasks.map((sub: any) => (
              <div
                key={sub.id}
                onClick={() => handleToggleSubtask(sub.id, sub.isCompleted)}
                className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-zinc-800/60 cursor-pointer select-none"
              >
                {sub.isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                )}
                <span
                  className={cn(
                    "text-zinc-300",
                    sub.isCompleted && "line-through text-zinc-500"
                  )}
                >
                  {sub.title}
                </span>
              </div>
            ))}
          </div>

          {/* Quick add subtask form */}
          <form onSubmit={handleAddSubtask} className="mt-2 flex gap-2">
            <input
              type="text"
              placeholder="Add step/subtask..."
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              className="h-7 flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600"
            />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={submittingSubtask}
              className="h-7 px-2"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
