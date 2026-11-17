"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QuickAddTaskModal } from "@/components/todays-work/QuickAddTaskModal";
import { TaskEditModal } from "./TaskEditModal";
import { StageSettingsModal } from "./StageSettingsModal";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/ui/badge";
import { Skeleton, KanbanColumnSkeleton } from "@/components/ui/skeleton";
import { useTimer } from "@/components/layout/TimerContext";
import { useToast } from "@/components/ui/toast";
import {
  ChevronLeft,
  Plus,
  Settings2,
  Calendar,
  CheckCircle2,
  Play,
  Square,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Pin,
  GripVertical,
  ArrowDown,
} from "lucide-react";
import { cn, formatShortDate, formatDuration } from "@/lib/utils";
import { offlineFetch } from "@/lib/offline/sync";

interface ProjectKanbanBoardProps {
  projectId: string;
}

export function ProjectKanbanBoard({ projectId }: ProjectKanbanBoardProps) {
  const router = useRouter();
  const { activeTimer, elapsedSeconds, startTimer, stopTimer } = useTimer();
  const { success, error: toastError } = useToast();

  const [project, setProject] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Drag and drop states
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isStageSettingsOpen, setIsStageSettingsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any | null>(null);

  const fetchProjectData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await offlineFetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data.project);
        setStages(data.stages || []);
        setTasks(data.tasks || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProjectData();

    // Listen to background sync completion to refresh board
    const handleSyncComplete = () => {
      fetchProjectData();
    };

    window.addEventListener("daily:sync_complete", handleSyncComplete);
    return () => window.removeEventListener("daily:sync_complete", handleSyncComplete);
  }, [fetchProjectData]);

  // Move task to a new stage (with optimistic UI update & offline sync)
  const handleMoveStage = async (taskId: string, newStageId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    const targetStage = stages.find((s) => s.id === newStageId);
    if (!task || task.stageId === newStageId) return;

    // Optimistic local state update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, stageId: newStageId } : t))
    );
    success(`Moved "${task.title}"`, `Now in ${targetStage?.name || "new stage"}`);

    try {
      await offlineFetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId: newStageId }),
      });
      fetchProjectData();
    } catch {
      fetchProjectData();
    }
  };

  // Move task to adjacent stage (left or right)
  const handleAdjacentMove = (task: any, direction: "prev" | "next") => {
    const currentIdx = stages.findIndex((s) => s.id === task.stageId);
    if (currentIdx === -1) return;

    const nextIdx = direction === "next" ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= 0 && nextIdx < stages.length) {
      handleMoveStage(task.id, stages[nextIdx].id);
    }
  };

  const handleDeleteProject = async () => {
    if (!confirm(`Delete project "${project?.name}"?`)) return;
    try {
      await offlineFetch(`/api/projects/${projectId}`, { method: "DELETE" });
      success("Project deleted", `"${project?.name}" was removed`);
      router.push("/projects");
    } catch {
      toastError("Failed to delete project");
    }
  };

  if (loading && !project) {
    return (
      <div className="flex flex-col h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-6rem)] space-y-4">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-3 pb-4 border-b border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between shrink-0">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3 w-72" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>

        {/* Columns Skeleton */}
        <div className="flex-1 overflow-x-auto pt-4 pb-2">
          <div className="flex gap-4 h-full min-w-max items-start">
            {Array.from({ length: 4 }).map((_, i) => (
              <KanbanColumnSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center p-12">
        <p className="text-sm text-zinc-400">Project not found</p>
        <Link href="/projects" className="mt-2 inline-block text-xs text-sky-400 hover:underline">
          Return to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-6rem)]">
      {/* Top Header */}
      <div className="flex flex-col gap-3 pb-4 border-b border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/projects"
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Back to Projects
            </Link>
          </div>
          <div className="mt-1 flex items-center gap-2.5">
            <span
              className={cn(
                "h-3.5 w-3.5 rounded-full",
                project.color === "amber"
                  ? "bg-amber-400"
                  : project.color === "emerald"
                  ? "bg-emerald-400"
                  : project.color === "rose"
                  ? "bg-rose-400"
                  : project.color === "violet"
                  ? "bg-violet-400"
                  : "bg-sky-400"
              )}
            />
            <h2 className="text-xl font-bold tracking-tight text-zinc-100">
              {project.name}
            </h2>
            <span className="text-xs text-zinc-500 font-mono">
              ({tasks.length} tasks)
            </span>
          </div>
          {project.description && (
            <p className="text-xs text-zinc-400 mt-0.5">{project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsStageSettingsOpen(true)}
            variant="outline"
            size="sm"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize Stages</span>
            <span className="sm:hidden">Stages</span>
          </Button>

          <Button
            onClick={() => setIsAddModalOpen(true)}
            variant="primary"
            size="sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </Button>

          <Button
            onClick={handleDeleteProject}
            variant="destructive"
            size="icon"
            title="Delete Project"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Kanban Board Columns Container */}
      <div className="flex-1 overflow-x-auto pt-4 pb-2 snap-x snap-mandatory">
        <div className="flex gap-3 sm:gap-4 h-full min-w-max items-start">
          {stages.map((stage, sIdx) => {
            const stageTasks = tasks.filter((t) => t.stageId === stage.id);

            const isTargetStage = dragOverStageId === stage.id && !!draggedTaskId;
            const targetIdx = dragOverIndex !== null ? dragOverIndex : stageTasks.length;
            const draggedTask = tasks.find((t) => t.id === draggedTaskId);

            const previewGhostCard = draggedTask ? (
              <div
                key="preview-ghost-card"
                className="relative overflow-hidden rounded-lg border-2 border-dashed border-sky-400/90 bg-sky-950/30 p-3.5 shadow-xl ring-2 ring-sky-500/20 backdrop-blur-sm transition-all duration-200 animate-pulse select-none"
              >
                {/* Ghost header with priority and drop badge */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={draggedTask.priority || "medium"} />
                    <span className="inline-flex items-center gap-1 rounded bg-sky-500/20 border border-sky-400/30 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                      <ArrowDown className="h-2.5 w-2.5 animate-bounce text-sky-400" />
                      Drop Preview
                    </span>
                  </div>
                  {draggedTask.isPinnedToday && (
                    <span title="Pinned to Today" className="text-amber-400/80">
                      <Pin className="h-3 w-3 fill-current" />
                    </span>
                  )}
                </div>

                {/* Title */}
                <h4 className="text-xs font-semibold text-zinc-100 line-clamp-1">
                  {draggedTask.title}
                </h4>

                {/* Description Preview */}
                {draggedTask.description && (
                  <p className="mt-1 text-[11px] text-zinc-400/80 line-clamp-2">
                    {draggedTask.description}
                  </p>
                )}

                {/* Dates & Subtasks indicator */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between text-[11px] text-zinc-400">
                  {(draggedTask.startDate || draggedTask.endDate) && (
                    <span className="flex items-center gap-1 text-zinc-400">
                      <Calendar className="h-3 w-3" />
                      {draggedTask.startDate ? formatShortDate(draggedTask.startDate) : ""}
                      {draggedTask.startDate && draggedTask.endDate ? " - " : ""}
                      {draggedTask.endDate ? formatShortDate(draggedTask.endDate) : ""}
                    </span>
                  )}

                  {(draggedTask.subtasks || []).length > 0 && (
                    <span className="flex items-center gap-1 text-sky-300">
                      <CheckCircle2 className="h-3 w-3 text-sky-400" />
                      {(draggedTask.subtasks || []).filter((s: any) => s.isCompleted).length}/
                      {(draggedTask.subtasks || []).length}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div
                key="preview-ghost-fallback"
                className="h-20 w-full rounded-lg border-2 border-dashed border-sky-400/80 bg-sky-950/25 p-3 flex flex-col items-center justify-center text-xs text-sky-400 font-medium transition-all duration-200 animate-pulse shadow-inner"
              >
                <div className="flex items-center gap-1.5">
                  <ArrowDown className="h-4 w-4 animate-bounce text-sky-400" />
                  <span>Drop task here</span>
                </div>
              </div>
            );

            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverStageId !== stage.id) setDragOverStageId(stage.id);
                  if (stageTasks.length === 0) setDragOverIndex(0);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStageId(null);
                    setDragOverIndex(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
                  setDraggedTaskId(null);
                  setDragOverStageId(null);
                  setDragOverIndex(null);
                  if (taskId) {
                    handleMoveStage(taskId, stage.id);
                  }
                }}
                className={cn(
                  "flex flex-col w-[85vw] max-w-xs sm:w-80 shrink-0 snap-start rounded-xl border bg-zinc-950/60 p-3 h-full max-h-full transition-colors duration-150",
                  dragOverStageId === stage.id
                    ? "border-sky-500/70 bg-sky-950/15 ring-2 ring-sky-500/20"
                    : "border-zinc-800/80"
                )}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800/60 shrink-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        stage.colorAccent === "emerald"
                          ? "bg-emerald-400"
                          : stage.colorAccent === "amber"
                          ? "bg-amber-400"
                          : stage.colorAccent === "rose"
                          ? "bg-rose-400"
                          : stage.colorAccent === "violet"
                          ? "bg-violet-400"
                          : stage.colorAccent === "sky"
                          ? "bg-sky-400"
                          : "bg-zinc-500"
                      )}
                    />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                      {stage.name}
                    </h3>
                    <span className="rounded-full bg-zinc-800 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
                      {stageTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="p-1 rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
                    title="Add task to this stage"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Task Cards in Column with Preview Placeholder */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pt-3 pr-1">
                  {stageTasks.length === 0 && (!draggedTaskId || dragOverStageId !== stage.id) && (
                    <div className="rounded-lg border border-dashed border-zinc-800/80 p-6 text-center text-xs text-zinc-600">
                      No tasks in {stage.name}
                    </div>
                  )}

                  {(() => {
                    const elements: React.ReactNode[] = [];

                    stageTasks.forEach((t, idx) => {
                      if (isTargetStage && targetIdx === idx) {
                        elements.push(previewGhostCard);
                      }

                      const isTimerRunning = activeTimer?.taskId === t.id;
                      const subtasks = t.subtasks || [];
                      const completedSubs = subtasks.filter((s: any) => s.isCompleted).length;

                      elements.push(
                        <div
                          key={t.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(t.id);
                            e.dataTransfer.setData("text/plain", t.id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverStageId(null);
                            setDragOverIndex(null);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const midY = rect.top + rect.height / 2;
                            const newIdx = e.clientY < midY ? idx : idx + 1;
                            if (dragOverStageId !== stage.id) setDragOverStageId(stage.id);
                            if (dragOverIndex !== newIdx) setDragOverIndex(newIdx);
                          }}
                          className={cn(
                            "group rounded-lg border bg-zinc-900/80 p-3.5 transition-all duration-150 hover:border-zinc-700 cursor-grab active:cursor-grabbing select-none",
                            isTimerRunning
                              ? "border-emerald-500/60 bg-zinc-900"
                              : stage.isDoneStage
                              ? "border-zinc-800/40 opacity-75"
                              : "border-zinc-800",
                            draggedTaskId === t.id && "opacity-30 border-dashed border-sky-400 scale-[0.98]"
                          )}
                        >
                          {/* Priority, Pin, and Drag handle */}
                          <div className="flex items-center justify-between mb-1.5">
                            <PriorityBadge priority={t.priority} />
                            <div className="flex items-center gap-1.5">
                              {t.isPinnedToday && (
                                <span title="Pinned to Today" className="text-amber-400">
                                  <Pin className="h-3 w-3 fill-current" />
                                </span>
                              )}
                              <GripVertical className="h-3.5 w-3.5 text-zinc-600 opacity-60 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>

                          {/* Task Title */}
                          <h4
                            onClick={() => setEditingTask(t)}
                            className={cn(
                              "text-xs font-semibold text-zinc-200 cursor-pointer hover:text-sky-300 transition-colors",
                              stage.isDoneStage && "line-through text-zinc-500"
                            )}
                          >
                            {t.title}
                          </h4>

                          {/* Description Preview */}
                          {t.description && (
                            <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
                              {t.description}
                            </p>
                          )}

                          {/* Dates & Subtasks indicator */}
                          <div className="mt-2.5 flex flex-wrap items-center justify-between text-[11px] text-zinc-500">
                            {(t.startDate || t.endDate) && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {t.startDate ? formatShortDate(t.startDate) : ""}
                                {t.startDate && t.endDate ? " - " : ""}
                                {t.endDate ? formatShortDate(t.endDate) : ""}
                              </span>
                            )}

                            {subtasks.length > 0 && (
                              <span className="flex items-center gap-1 text-zinc-400">
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                {completedSubs}/{subtasks.length}
                              </span>
                            )}
                          </div>

                          {/* Card Action Row: Timer & Column Shifters */}
                          <div className="mt-3 flex items-center justify-between border-t border-zinc-800/60 pt-2 text-xs">
                            {/* Column Shifters */}
                            <div className="flex items-center gap-1.5 sm:gap-1">
                              <button
                                disabled={sIdx === 0}
                                onClick={() => handleAdjacentMove(t, "prev")}
                                className="p-1.5 sm:p-1 rounded bg-zinc-800/60 sm:bg-transparent text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                                title="Move to previous stage"
                              >
                                <ArrowLeft className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                              </button>
                              <button
                                disabled={sIdx === stages.length - 1}
                                onClick={() => handleAdjacentMove(t, "next")}
                                className="p-1.5 sm:p-1 rounded bg-zinc-800/60 sm:bg-transparent text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                                title="Move to next stage"
                              >
                                <ArrowRight className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                              </button>
                            </div>

                            {/* Stopwatch Button */}
                            {isTimerRunning ? (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  stopTimer();
                                  success("Timer stopped", `Logged time for "${t.title}"`);
                                }}
                                className="h-6 px-2 text-[10px]"
                              >
                                <Square className="h-2.5 w-2.5 fill-current" />
                                <span>{formatDuration(elapsedSeconds)}</span>
                              </Button>
                            ) : (
                              <button
                                onClick={() => {
                                  startTimer(t.id);
                                  success("Timer started", `Tracking "${t.title}"`);
                                }}
                                className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-zinc-800 hover:text-emerald-400 transition-colors"
                              >
                                <Play className="h-2.5 w-2.5 fill-current" />
                                Track
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    });

                    if (isTargetStage && targetIdx >= stageTasks.length) {
                      elements.push(previewGhostCard);
                    }

                    return elements;
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Task Modal */}
      <QuickAddTaskModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={fetchProjectData}
        defaultProjectId={projectId}
      />

      {/* Stage Settings Modal */}
      <StageSettingsModal
        open={isStageSettingsOpen}
        onOpenChange={setIsStageSettingsOpen}
        projectId={projectId}
        stages={stages}
        onSuccess={fetchProjectData}
      />

      {/* Edit Task Modal */}
      {editingTask && (
        <TaskEditModal
          open={!!editingTask}
          onOpenChange={(open) => !open && setEditingTask(null)}
          task={editingTask}
          stages={stages}
          onSuccess={fetchProjectData}
        />
      )}
    </div>
  );
}
