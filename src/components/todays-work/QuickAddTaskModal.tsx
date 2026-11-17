"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Calendar, Flag } from "lucide-react";
import { offlineFetch } from "@/lib/offline/sync";
import { useToast } from "@/components/ui/toast";

interface QuickAddTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  defaultProjectId?: string;
}

export function QuickAddTaskModal({
  open,
  onOpenChange,
  onSuccess,
  defaultProjectId,
}: QuickAddTaskModalProps) {
  const { success, error: toastError } = useToast();
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [isPinnedToday, setIsPinnedToday] = useState(true);
  const [subtasksList, setSubtasksList] = useState<string[]>([]);
  const [newSubtask, setNewSubtask] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      offlineFetch("/api/projects")
        .then((res) => res.json())
        .then((data) => {
          if (data.projects) {
            setProjects(data.projects);
            if (!projectId && data.projects.length > 0) {
              setProjectId(data.projects[0].id);
            }
          }
        });
    }
  }, [open, projectId]);

  const handleAddSubtask = () => {
    if (!newSubtask.trim()) return;
    setSubtasksList([...subtasksList, newSubtask.trim()]);
    setNewSubtask("");
  };

  const handleRemoveSubtask = (index: number) => {
    setSubtasksList(subtasksList.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) {
      setError("Project and Title are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await offlineFetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          startDate: startDate ? new Date(startDate).toISOString() : undefined,
          endDate: endDate ? new Date(endDate).toISOString() : undefined,
          isPinnedToday,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create task");
      }

      const taskData = await res.json();
      const createdTaskId = taskData.task?.id;

      // Add subtasks if any
      if (subtasksList.length > 0 && createdTaskId) {
        for (const sub of subtasksList) {
          await offlineFetch("/api/subtasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              taskId: createdTaskId,
              title: sub,
            }),
          });
        }
      }

      const createdTitle = title.trim();
      // Reset form
      setTitle("");
      setDescription("");
      setSubtasksList([]);
      onOpenChange(false);
      success("Task created", `"${createdTitle}" is ready`);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error creating task";
      setError(msg);
      toastError("Failed to create task", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Add Task</DialogTitle>
          <DialogDescription>
            Add a task with dates, priority, and subtasks across your projects.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-rose-800/50 bg-rose-950/40 p-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-400">Target Project</label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="mt-1 h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200">
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Task Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement Docker healthcheck & verify static IP"
              className="mt-1"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Description (Optional)</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add key notes, links, or criteria..."
              className="mt-1"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Start Date
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> End Date
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400 flex items-center gap-1">
                <Flag className="h-3 w-3" /> Priority
              </label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="mt-1 h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinnedToday}
                  onChange={(e) => setIsPinnedToday(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500"
                />
                Pin to Today's Work
              </label>
            </div>
          </div>

          {/* Subtasks / Checklist Items */}
          <div>
            <label className="text-xs font-medium text-zinc-400">Subtasks / Checklist</label>
            <div className="mt-1 flex gap-2">
              <Input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add subtask step..."
                className="h-8 text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddSubtask}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>

            {subtasksList.length > 0 && (
              <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
                {subtasksList.map((sub, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300"
                  >
                    <span>{sub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(idx)}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Create Task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
