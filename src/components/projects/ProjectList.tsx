"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreateProjectModal } from "./CreateProjectModal";
import { Button } from "@/components/ui/button";
import { CardSkeleton } from "@/components/ui/skeleton";
import { Plus, FolderKanban, ArrowRight, ListTodo } from "lucide-react";
import { cn } from "@/lib/utils";
import { offlineFetch } from "@/lib/offline/sync";
import { prefetchRouteAndApis } from "@/lib/offline/prefetch";

export function ProjectList() {
  const router = useRouter();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const res = await offlineFetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();

    const handleSyncComplete = () => {
      fetchProjects();
    };

    window.addEventListener("daily:sync_complete", handleSyncComplete);
    return () => window.removeEventListener("daily:sync_complete", handleSyncComplete);
  }, [fetchProjects]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
            <FolderKanban className="h-3.5 w-3.5" />
            <span>Projects</span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
            Projects
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Project boards, workflow stages, and task tracking.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          variant="primary"
          size="sm"
          className="shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </Button>
      </div>

      {/* Loading Skeleton Grid */}
      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && projects.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 p-12 text-center">
          <div className="rounded-full bg-zinc-900 p-3 text-zinc-400 border border-zinc-800">
            <FolderKanban className="h-6 w-6 text-sky-400" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-zinc-200">No projects yet</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            Create a project to organize tasks, track time, and visualize progress.
          </p>
          <Button
            onClick={() => setIsCreateOpen(true)}
            variant="secondary"
            size="sm"
            className="mt-4"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Project
          </Button>
        </div>
      )}

      {/* Projects Grid */}
      {!loading && projects.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const completionPercent =
              p.taskCount > 0 ? Math.round((p.completedCount / p.taskCount) * 100) : 0;

            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                onMouseEnter={() => prefetchRouteAndApis(`/projects/${p.id}`, router)}
                className="group relative flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-5 transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900/90 hover:shadow-lg hover:shadow-zinc-950/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex h-2.5 w-2.5 rounded-full",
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
                    <ArrowRight className="h-4 w-4 text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-zinc-300" />
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-zinc-100 group-hover:text-sky-300 transition-colors">
                    {p.name}
                  </h3>

                  {p.description && (
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                      {p.description}
                    </p>
                  )}

                  {/* Stages Pills */}
                  {p.stages && p.stages.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {p.stages.map((s: any) => (
                        <span
                          key={s.id}
                          className="rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Progress Footer */}
                <div className="mt-6 border-t border-zinc-800/60 pt-3">
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1.5">
                    <span className="flex items-center gap-1">
                      <ListTodo className="h-3.5 w-3.5 text-zinc-500" />
                      {p.taskCount} tasks ({p.completedCount} done)
                    </span>
                    <span className="font-semibold text-zinc-200">
                      {completionPercent}%
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${completionPercent}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSuccess={fetchProjects}
      />
    </div>
  );
}
