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
import { Input, Textarea } from "@/components/ui/input";
import { offlineFetch } from "@/lib/offline/sync";
import { useToast } from "@/components/ui/toast";

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CreateProjectModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateProjectModalProps) {
  const { success, error: toastError } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("sky");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const colors = [
    { id: "sky", label: "Sky Blue", bg: "bg-sky-500" },
    { id: "amber", label: "Amber Yellow", bg: "bg-amber-500" },
    { id: "emerald", label: "Emerald Green", bg: "bg-emerald-500" },
    { id: "violet", label: "Violet Purple", bg: "bg-violet-500" },
    { id: "rose", label: "Rose Crimson", bg: "bg-rose-500" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await offlineFetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          color,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create project");
      }

      const createdName = name.trim();
      setName("");
      setDescription("");
      onOpenChange(false);
      success("Project created", `"${createdName}" is ready`);
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error creating project";
      setError(msg);
      toastError("Failed to create project", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
          <DialogDescription>
            Organize tasks into customizable stages with date tracking.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-rose-800/50 bg-rose-950/40 p-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-400">Project Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Infrastructure Modernization"
              className="mt-1"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief objective or scope..."
              className="mt-1"
              rows={2}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400">Accent Color</label>
            <div className="mt-2 flex gap-3">
              {colors.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setColor(c.id)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${c.bg} ${
                    color === c.id ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-950 scale-110" : "opacity-70 hover:opacity-100"
                  }`}
                  title={c.label}
                />
              ))}
            </div>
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
              Create Project
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
