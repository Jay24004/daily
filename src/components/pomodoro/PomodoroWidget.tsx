"use client";

import React, { useState, useEffect } from "react";
import { useTimer, PomodoroPhase } from "@/components/layout/TimerContext";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Pause, RotateCcw, SkipForward, Coffee, Clock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { offlineFetch } from "@/lib/offline/sync";

interface PomodoroWidgetProps {
  className?: string;
  onTaskChange?: (taskId: string) => void;
}

export function PomodoroWidget({ className }: PomodoroWidgetProps) {
  const {
    pomodoroPhase,
    pomodoroTimeLeft,
    pomodoroDuration,
    pomodoroIsRunning,
    pomodoroCycle,
    pomodoroTaskId,
    pomodoroTaskTitle,
    startPomodoro,
    pausePomodoro,
    resumePomodoro,
    resetPomodoro,
    switchPomodoroPhase,
  } = useTimer();

  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    offlineFetch("/api/tasks")
      .then((res) => res.json())
      .then((data) => {
        if (data.tasks) {
          setTasks(data.tasks.filter((t: any) => !t.completedAt));
        }
      })
      .catch(() => {});
  }, []);

  const minutes = Math.floor(pomodoroTimeLeft / 60);
  const seconds = pomodoroTimeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const progressPercent = Math.round(((pomodoroDuration - pomodoroTimeLeft) / pomodoroDuration) * 100);

  const phaseConfig: Record<
    PomodoroPhase,
    { label: string; icon: any; color: string; ringColor: string; bgBadge: string }
  > = {
    focus: {
      label: "Focus (25m)",
      icon: Clock,
      color: "text-amber-400",
      ringColor: "#f59e0b",
      bgBadge: "bg-amber-950/50 border-amber-800/40 text-amber-300",
    },
    short_break: {
      label: "Short Break (5m)",
      icon: Coffee,
      color: "text-emerald-400",
      ringColor: "#10b981",
      bgBadge: "bg-emerald-950/50 border-emerald-800/40 text-emerald-300",
    },
    long_break: {
      label: "Long Break (15m)",
      icon: Coffee,
      color: "text-sky-400",
      ringColor: "#0ea5e9",
      bgBadge: "bg-sky-950/50 border-sky-800/40 text-sky-300",
    },
  };

  const currentConfig = phaseConfig[pomodoroPhase];

  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-800 bg-zinc-950 p-5",
        className
      )}
    >
      {/* Header Phase Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-zinc-900 p-1 border border-zinc-800">
          {(["focus", "short_break", "long_break"] as PomodoroPhase[]).map((phase) => (
            <button
              key={phase}
              onClick={() => switchPomodoroPhase(phase)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                pomodoroPhase === phase
                  ? "bg-zinc-800 text-zinc-100 shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {phase === "focus"
                ? "25m Focus"
                : phase === "short_break"
                ? "5m Rest"
                : "15m Break"}
            </button>
          ))}
        </div>

        {/* Cycle Dots */}
        <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
          <span>Cycle:</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4].map((i) => {
              const completed = pomodoroCycle % 4 >= i || (pomodoroCycle > 0 && pomodoroCycle % 4 === 0);
              return (
                <span
                  key={i}
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors",
                    completed ? "bg-amber-400" : "bg-zinc-800"
                  )}
                  title={`Session ${i} of 4`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Dial / Countdown Area */}
      <div className="my-6 flex flex-col items-center justify-center text-center">
        <div className="relative flex items-center justify-center">
          {/* Circular SVG Ring */}
          <svg className="h-44 w-44 -rotate-90 transform" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r="70"
              className="stroke-zinc-900"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke={currentConfig.ringColor}
              strokeWidth="6"
              strokeDasharray={440}
              strokeDashoffset={440 - (440 * progressPercent) / 100}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-linear"
              fill="transparent"
            />
          </svg>

          {/* Time text centered inside dial */}
          <div className="absolute flex flex-col items-center">
            <span className="font-mono text-4xl font-bold tracking-tight text-zinc-100">
              {timeFormatted}
            </span>
            <span
              className={cn(
                "mt-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                currentConfig.bgBadge
              )}
            >
              {pomodoroPhase === "focus"
                ? "Focus"
                : pomodoroPhase === "short_break"
                ? "Short Break"
                : "Long Break"}
            </span>
          </div>
        </div>
      </div>

      {/* Linked Task Selector */}
      <div className="mb-4">
        <label className="text-[11px] font-medium text-zinc-400 flex items-center justify-between mb-1">
          <span>Target Task:</span>
          {pomodoroTaskId && (
            <span className="text-zinc-500 text-[10px]">Auto-logs 25m on finish</span>
          )}
        </label>
        <Select
          value={pomodoroTaskId || "none"}
          onValueChange={(val) => {
            const tId = val === "none" ? undefined : val;
            const t = tasks.find((item) => item.id === tId);
            startPomodoro(tId, t?.title);
            if (!pomodoroIsRunning) pausePomodoro();
          }}
        >
          <SelectTrigger className="h-8 w-full bg-zinc-900 border-zinc-800 text-xs">
            <SelectValue placeholder="General Focus (No specific task)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">General Focus (No specific task)</SelectItem>
            {tasks.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={resetPomodoro}
          title="Reset timer"
          className="h-9 px-3"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        {pomodoroIsRunning ? (
          <Button
            variant="secondary"
            size="md"
            onClick={pausePomodoro}
            className="h-10 px-6 font-semibold"
          >
            <Pause className="h-4 w-4 fill-current mr-1.5" />
            Pause
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={resumePomodoro}
            className="h-10 px-6 font-semibold"
          >
            <Play className="h-4 w-4 fill-current mr-1.5" />
            {pomodoroTimeLeft === pomodoroDuration ? "Start Focus" : "Resume"}
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (pomodoroPhase === "focus") {
              switchPomodoroPhase("short_break");
            } else {
              switchPomodoroPhase("focus");
            }
          }}
          title="Skip to next phase"
          className="h-9 px-3"
        >
          <SkipForward className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
