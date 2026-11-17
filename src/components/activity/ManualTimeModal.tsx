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
import { Clock } from "lucide-react";
import { offlineFetch } from "@/lib/offline/sync";
import { useToast } from "@/components/ui/toast";

interface ManualTimeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function ManualTimeModal({
  open,
  onOpenChange,
  onSuccess,
}: ManualTimeModalProps) {
  const { success, error: toastError } = useToast();
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskId, setTaskId] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      offlineFetch("/api/tasks")
        .then((res) => res.json())
        .then((data) => {
          if (data.tasks) {
            setTasks(data.tasks);
            if (data.tasks.length > 0 && !taskId) {
              setTaskId(data.tasks[0].id);
            }
          }
        });
    }
  }, [open, taskId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskId || !durationMinutes) return;

    setLoading(true);
    setError("");

    try {
      const res = await offlineFetch("/api/time-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "manual",
          taskId,
          durationMinutes: Number(durationMinutes),
          notes: notes.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to log time");
      }

      setNotes("");
      onOpenChange(false);
      success("Time logged", `${durationMinutes}m added successfully`);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error logging time";
      setError(msg);
      toastError("Failed to log time", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manual Time Log</DialogTitle>
          <DialogDescription>
            Record work performed offline or duration retroactively.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-rose-800/50 bg-rose-950/40 p-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-400">Select Task</label>
            <Select value={taskId} onValueChange={setTaskId}>
              <SelectTrigger className="mt-1 h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-200">
                <SelectValue placeholder="Select a task" />
              </SelectTrigger>
              <SelectContent>
                {tasks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Duration (in minutes)
            </label>
            <Input
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="mt-1"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Notes (Optional)</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you focus on?"
              className="mt-1"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={loading} disabled={!taskId}>
              Save Time Log
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
