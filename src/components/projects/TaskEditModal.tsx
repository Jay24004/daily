"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import {
  Trash2,
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  Pin,
} from "lucide-react";
import { offlineFetch } from "@/lib/offline/sync";
import { useToast } from "@/components/ui/toast";

interface TaskEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: any;
  stages: any[];
  onSuccess: () => void;
}

export function TaskEditModal({
  open,
  onOpenChange,
  task,
  stages,
  onSuccess,
}: TaskEditModalProps) {
  const { success, info } = useToast();
  const [title, setTitle] = useState(task.title || "");
  const [description, setDescription] = useState(task.description || "");
  const [stageId, setStageId] = useState(task.stageId || stages[0]?.id || "");
  const [priority, setPriority] = useState(task.priority || "medium");
  const [startDate, setStartDate] = useState(
    task.startDate ? new Date(task.startDate).toISOString().split("T")[0] : ""
  );
  const [endDate, setEndDate] = useState(
    task.endDate ? new Date(task.endDate).toISOString().split("T")[0] : ""
  );
  const [isPinnedToday, setIsPinnedToday] = useState(!!task.isPinnedToday);
  const [subtasks, setSubtasks] = useState<any[]>(task.subtasks || []);
  const [newSubtask, setNewSubtask] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      await offlineFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          stageId,
          priority,
          startDate: startDate ? new Date(startDate).toISOString() : null,
          endDate: endDate ? new Date(endDate).toISOString() : null,
          isPinnedToday,
        }),
      });

      onOpenChange(false);
      success("Task updated", `"${title.trim()}" saved`);
      onSuccess();
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    await offlineFetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    onOpenChange(false);
    success("Task deleted", `"${task.title}" was removed`);
    onSuccess();
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;

    const res = await offlineFetch("/api/subtasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, title: newSubtask.trim() }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.subtask) {
        setSubtasks([...subtasks, data.subtask]);
      }
      success("Subtask added", newSubtask.trim());
      setNewSubtask("");
      onSuccess();
    }
  };

  const handleToggleSubtask = async (subId: string, currentStatus: boolean) => {
    const res = await offlineFetch("/api/subtasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: subId, isCompleted: !currentStatus }),
    });

    if (res.ok) {
      setSubtasks(
        subtasks.map((s) => (s.id === subId ? { ...s, isCompleted: !currentStatus } : s))
      );
      info("Subtask updated", !currentStatus ? "Marked completed" : "Marked incomplete");
      onSuccess();
    }
  };

  const handleDeleteSubtask = async (subId: string) => {
    await offlineFetch(`/api/subtasks?id=${subId}`, { method: "DELETE" });
    setSubtasks(subtasks.filter((s) => s.id !== subId));
    info("Subtask removed");
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-8">
            <span>Edit Task</span>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDeleteTask}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-400">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 font-medium"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-400">Stage</label>
              <Select value={stageId} onValueChange={setStageId}>
                <SelectTrigger className="mt-1 h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200">
                  <SelectValue placeholder="Stage" />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-400">Priority</label>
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
                className="mt-1 text-xs"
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
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinnedToday}
                onChange={(e) => setIsPinnedToday(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-900 text-amber-500"
              />
              <Pin className="h-3.5 w-3.5 text-amber-400" />
              Pin to Today's Work view
            </label>
          </div>

          {/* Subtasks checklist */}
          <div className="border-t border-zinc-800 pt-3">
            <label className="text-xs font-semibold text-zinc-300">Subtasks & Checklist</label>
            <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto">
              {subtasks.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded bg-zinc-900 px-2.5 py-1.5 text-xs"
                >
                  <div
                    onClick={() => handleToggleSubtask(s.id, s.isCompleted)}
                    className="flex items-center gap-2 cursor-pointer select-none"
                  >
                    {s.isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-zinc-500" />
                    )}
                    <span className={s.isCompleted ? "line-through text-zinc-500" : "text-zinc-200"}>
                      {s.title}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteSubtask(s.id)}
                    className="text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-2 flex gap-2">
              <Input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add checklist item..."
                className="h-8 text-xs flex-1"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSubtask(e);
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddSubtask}
                className="h-8"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
