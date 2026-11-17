"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { offlineFetch } from "@/lib/offline/sync";
import { useToast } from "@/components/ui/toast";

interface StageSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  stages: any[];
  onSuccess: () => void;
}

export function StageSettingsModal({
  open,
  onOpenChange,
  projectId,
  stages,
  onSuccess,
}: StageSettingsModalProps) {
  const { success, error: toastError } = useToast();
  const [newStageName, setNewStageName] = useState("");
  const [newStageAccent, setNewStageAccent] = useState("slate");
  const [isDoneStage, setIsDoneStage] = useState(false);
  const [loading, setLoading] = useState(false);

  const accents = ["slate", "sky", "amber", "violet", "emerald", "rose"];

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;

    setLoading(true);
    try {
      await offlineFetch("/api/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: newStageName.trim(),
          colorAccent: newStageAccent,
          isDoneStage,
          order: stages.length,
        }),
      });

      const addedName = newStageName.trim();
      setNewStageName("");
      setIsDoneStage(false);
      success("Stage created", `"${addedName}" column added`);
      onSuccess();
    } catch {
      toastError("Failed to add stage");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStage = async (stageId: string) => {
    if (stages.length <= 1) {
      alert("A project must have at least one stage.");
      return;
    }
    if (!confirm("Are you sure? Tasks in this stage will be deleted.")) return;

    try {
      await offlineFetch(`/api/stages?id=${stageId}`, { method: "DELETE" });
      success("Stage deleted", "Workflow updated");
      onSuccess();
    } catch {
      toastError("Failed to delete stage");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Customize Workflow Stages</DialogTitle>
          <DialogDescription>
            Configure the Kanban columns for this project.
          </DialogDescription>
        </DialogHeader>

        {/* Existing Stages List */}
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {stages.map((stage) => (
            <div
              key={stage.id}
              className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5 text-xs text-zinc-200"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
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
                  }`}
                />
                <span className="font-semibold">{stage.name}</span>
                {stage.isDoneStage && (
                  <span className="rounded bg-emerald-950/60 px-1.5 py-0.2 text-[10px] text-emerald-400 border border-emerald-800/40">
                    Done / Closed
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDeleteStage(stage.id)}
                className="text-zinc-500 hover:text-rose-400 transition-colors"
                title="Delete stage"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Add Stage Form */}
        <form onSubmit={handleAddStage} className="mt-4 border-t border-zinc-800 pt-3 space-y-3">
          <h4 className="text-xs font-semibold text-zinc-300">Add New Column</h4>
          <div className="flex gap-2">
            <Input
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              placeholder="e.g. In QA / Testing"
              className="h-8 text-xs flex-1"
            />
            <Select value={newStageAccent} onValueChange={setNewStageAccent}>
              <SelectTrigger className="h-8 w-28 rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-300">
                <SelectValue placeholder="Accent" />
              </SelectTrigger>
              <SelectContent>
                {accents.map((acc) => (
                  <SelectItem key={acc} value={acc}>
                    {acc.charAt(0).toUpperCase() + acc.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              checked={isDoneStage}
              onChange={(e) => setIsDoneStage(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900 text-emerald-500"
            />
            Mark as completion stage (tasks here count as Done)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              disabled={!newStageName.trim()}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Stage
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
