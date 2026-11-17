"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTimer } from "@/components/layout/TimerContext";
import { PriorityBadge } from "@/components/ui/badge";
import {
  Search,
  Plus,
  Play,
  Pause,
  CalendarCheck,
  LayoutDashboard,
  FolderKanban,
  Flame,
  Bot,
  ArrowRight,
  Clock,
  Pin,
  CheckCircle2,
  X,
  CornerDownLeft,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { offlineFetch } from "@/lib/offline/sync";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenQuickAdd: () => void;
}

interface CommandItem {
  id: string;
  group: "action" | "project" | "task";
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: string;
  priority?: string;
  color?: string;
  shortcut?: string;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onOpenQuickAdd,
}: CommandPaletteProps) {
  const router = useRouter();
  const {
    activeTimer,
    pomodoroIsRunning,
    startPomodoro,
    pausePomodoro,
    resumePomodoro,
    stopTimer,
  } = useTimer();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  // Load projects and tasks when palette opens
  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);

      Promise.all([offlineFetch("/api/projects"), offlineFetch("/api/tasks")])
        .then(async ([projRes, tasksRes]) => {
          if (projRes.ok) {
            const pData = await projRes.json();
            setProjects(pData.projects || []);
          }
          if (tasksRes.ok) {
            const tData = await tasksRes.json();
            setTasks(tData.tasks || []);
          }
        })
        .catch(() => {});
    }
  }, [open]);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const closePalette = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  // Build items list
  const items: CommandItem[] = [];

  // Actions
  const baseActions: CommandItem[] = [
    {
      id: "act-new-task",
      group: "action",
      title: "Add New Task",
      subtitle: "Quick create task across projects",
      icon: <Plus className="h-4 w-4 text-amber-400" />,
      shortcut: "N",
      onSelect: () => {
        closePalette();
        onOpenQuickAdd();
      },
    },
    {
      id: "act-pomodoro",
      group: "action",
      title: pomodoroIsRunning ? "Pause Pomodoro Sprint" : "Start Pomodoro Sprint (25m)",
      subtitle: "Focus sprint countdown with auto-log",
      icon: pomodoroIsRunning ? (
        <Pause className="h-4 w-4 text-amber-400" />
      ) : (
        <Play className="h-4 w-4 text-emerald-400 fill-current" />
      ),
      shortcut: "P",
      onSelect: () => {
        closePalette();
        if (pomodoroIsRunning) {
          pausePomodoro();
        } else {
          resumePomodoro();
        }
      },
    },
    {
      id: "act-today",
      group: "action",
      title: "Go to Today's Work",
      subtitle: "Daily focus agenda & top priority tasks",
      icon: <CalendarCheck className="h-4 w-4 text-sky-400" />,
      shortcut: "G T",
      onSelect: () => {
        closePalette();
        router.push("/");
      },
    },
    {
      id: "act-overview",
      group: "action",
      title: "Go to Overview Dashboard",
      subtitle: "KPIs, focus snapshot, and project progress",
      icon: <LayoutDashboard className="h-4 w-4 text-emerald-400" />,
      shortcut: "G O",
      onSelect: () => {
        closePalette();
        router.push("/overview");
      },
    },
    {
      id: "act-projects",
      group: "action",
      title: "Go to Projects",
      subtitle: "Manage Kanban boards and stages",
      icon: <FolderKanban className="h-4 w-4 text-violet-400" />,
      shortcut: "G P",
      onSelect: () => {
        closePalette();
        router.push("/projects");
      },
    },
    {
      id: "act-activity",
      group: "action",
      title: "Go to Activity & Time Tracker",
      subtitle: "60-day heatmap & productivity audit",
      icon: <Flame className="h-4 w-4 text-amber-400" />,
      shortcut: "G A",
      onSelect: () => {
        closePalette();
        router.push("/activity");
      },
    },
    {
      id: "act-mcp",
      group: "action",
      title: "Go to MCP Server Settings",
      subtitle: "OpenID discovery & assistant integrations",
      icon: <Bot className="h-4 w-4 text-rose-400" />,
      shortcut: "G M",
      onSelect: () => {
        closePalette();
        router.push("/settings/mcp");
      },
    },
    {
      id: "act-showcase",
      group: "action",
      title: "UI Showcase & Design System (Hidden)",
      subtitle: "Preview all buttons, ghost card animations & feedback toasts",
      icon: <Sparkles className="h-4 w-4 text-pink-400" />,
      shortcut: "G S",
      onSelect: () => {
        closePalette();
        router.push("/showcase");
      },
    },
  ];

  // Filter actions
  const filteredActions = baseActions.filter(
    (a) =>
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      (a.subtitle && a.subtitle.toLowerCase().includes(query.toLowerCase()))
  );
  items.push(...filteredActions);

  // Projects
  const filteredProjects: CommandItem[] = projects
    .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 5)
    .map((p) => ({
      id: `proj-${p.id}`,
      group: "project",
      title: p.name,
      subtitle: `${p.taskCount || 0} tasks`,
      color: p.color,
      icon: (
        <span
          className={cn(
            "h-2.5 w-2.5 rounded-full shrink-0",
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
      ),
      onSelect: () => {
        closePalette();
        router.push(`/projects/${p.id}`);
      },
    }));
  items.push(...filteredProjects);

  // Tasks
  const filteredTasks: CommandItem[] = tasks
    .filter(
      (t) =>
        t.title.toLowerCase().includes(query.toLowerCase()) ||
        (t.description && t.description.toLowerCase().includes(query.toLowerCase()))
    )
    .slice(0, 7)
    .map((t) => ({
      id: `task-${t.id}`,
      group: "task",
      title: t.title,
      subtitle: t.projectName,
      priority: t.priority,
      icon: t.completedAt ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
      ) : t.isPinnedToday ? (
        <Pin className="h-3.5 w-3.5 text-amber-400 shrink-0 fill-current" />
      ) : (
        <Clock className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
      ),
      onSelect: () => {
        closePalette();
        router.push(`/projects/${t.projectId}`);
      },
    }));
  items.push(...filteredTasks);

  // Keep selected index within bounds
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Handle keyboard navigation inside palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        items.length > 0 ? (prev - 1 + items.length) % items.length : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items[selectedIndex]) {
        items[selectedIndex].onSelect();
      }
    } else if (e.key === "Escape") {
      closePalette();
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        {/* Backdrop */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />

        {/* Palette Modal */}
        <DialogPrimitive.Content
          onKeyDown={handleKeyDown}
          className="fixed left-[50%] top-[10%] sm:top-[20%] z-50 w-[calc(100%-1.5rem)] sm:w-full max-w-xl translate-x-[-50%] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          {/* Search Header */}
          <div className="flex items-center gap-3 border-b border-zinc-800/80 px-4 py-3">
            <Search className="h-4 w-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks, projects, or actions..."
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            <kbd className="hidden sm:inline-block rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
              ESC
            </kbd>
          </div>

          {/* Results List */}
          <div
            ref={listRef}
            className="max-h-[380px] overflow-y-auto p-2 divide-y divide-zinc-900"
          >
            {items.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                No commands, projects, or tasks matching "{query}"
              </div>
            ) : (
              <>
                {/* Actions Group */}
                {filteredActions.length > 0 && (
                  <div className="py-1">
                    <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Actions
                    </div>
                    {filteredActions.map((action) => {
                      const idx = items.findIndex((it) => it.id === action.id);
                      const isSelected = selectedIndex === idx;

                      return (
                        <div
                          key={action.id}
                          onClick={action.onSelect}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors",
                            isSelected
                              ? "bg-zinc-800/90 text-zinc-100"
                              : "text-zinc-300 hover:bg-zinc-900"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {action.icon}
                            <div className="truncate">
                              <span className="font-medium">{action.title}</span>
                              {action.subtitle && (
                                <span className="ml-2 text-[11px] text-zinc-500">
                                  {action.subtitle}
                                </span>
                              )}
                            </div>
                          </div>
                          {action.shortcut && (
                            <kbd className="rounded border border-zinc-700/60 bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
                              {action.shortcut}
                            </kbd>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Projects Group */}
                {filteredProjects.length > 0 && (
                  <div className="py-1">
                    <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Projects
                    </div>
                    {filteredProjects.map((proj) => {
                      const idx = items.findIndex((it) => it.id === proj.id);
                      const isSelected = selectedIndex === idx;

                      return (
                        <div
                          key={proj.id}
                          onClick={proj.onSelect}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors",
                            isSelected
                              ? "bg-zinc-800/90 text-zinc-100"
                              : "text-zinc-300 hover:bg-zinc-900"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {proj.icon}
                            <span className="font-medium truncate">{proj.title}</span>
                          </div>
                          <span className="text-[11px] text-zinc-500">
                            {proj.subtitle}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Tasks Group */}
                {filteredTasks.length > 0 && (
                  <div className="py-1">
                    <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      Tasks
                    </div>
                    {filteredTasks.map((t) => {
                      const idx = items.findIndex((it) => it.id === t.id);
                      const isSelected = selectedIndex === idx;

                      return (
                        <div
                          key={t.id}
                          onClick={t.onSelect}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors",
                            isSelected
                              ? "bg-zinc-800/90 text-zinc-100"
                              : "text-zinc-300 hover:bg-zinc-900"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                            {t.icon}
                            <span className="truncate font-medium">{t.title}</span>
                            {t.subtitle && (
                              <span className="rounded bg-zinc-900 px-1.5 py-0.2 text-[10px] text-zinc-500 truncate">
                                {t.subtitle}
                              </span>
                            )}
                          </div>
                          {t.priority && <PriorityBadge priority={t.priority} />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Palette Footer Shortcuts */}
          <div className="flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950 px-3.5 py-2 text-[11px] text-zinc-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-zinc-800 bg-zinc-900 px-1 text-[10px]">↑</kbd>
                <kbd className="rounded border border-zinc-800 bg-zinc-900 px-1 text-[10px]">↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-zinc-800 bg-zinc-900 px-1 text-[10px]">↵</kbd>
                Select
              </span>
            </div>
            <span className="font-mono text-[10px]">Ctrl + K</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
