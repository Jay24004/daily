"use client";

import React, { useState } from "react";
import { useTimer } from "./TimerContext";
import { formatDuration } from "@/lib/utils";
import { Square, Play, Pause, Sparkles, Coffee, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ActiveTimerBar() {
  const {
    timerMode,
    setTimerMode,
    activeTimer,
    elapsedSeconds,
    stopTimer,
    pomodoroPhase,
    pomodoroTimeLeft,
    pomodoroIsRunning,
    pomodoroTaskTitle,
    pausePomodoro,
    resumePomodoro,
    resetPomodoro,
  } = useTimer();

  const [stopping, setStopping] = useState(false);
  const [notes, setNotes] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);

  const isStopwatchActive = !!activeTimer;
  const isPomodoroActive = pomodoroIsRunning || (timerMode === "pomodoro" && pomodoroTimeLeft < 25 * 60);

  if (!isStopwatchActive && !isPomodoroActive) return null;

  const handleStop = async () => {
    setStopping(true);
    await stopTimer(notes.trim() || undefined);
    setStopping(false);
    setShowNoteInput(false);
    setNotes("");
  };

  // Render Pomodoro Bar
  if (timerMode === "pomodoro" && isPomodoroActive) {
    const mins = Math.floor(pomodoroTimeLeft / 60);
    const secs = pomodoroTimeLeft % 60;
    const timeFormatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    const isBreak = pomodoroPhase !== "focus";

    return (
      <div className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-zinc-950/95 px-3 sm:px-4 py-2 backdrop-blur-md">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4 max-w-7xl">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isBreak ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-semibold tracking-tight ${isBreak ? "text-emerald-400" : "text-amber-400"}`}>
                {pomodoroPhase === "focus"
                  ? "Focus (25m)"
                  : pomodoroPhase === "short_break"
                  ? "Short Break (5m)"
                  : "Long Break (15m)"}
              </span>
              {pomodoroTaskTitle && (
                <>
                  <span className="text-zinc-600">/</span>
                  <span className="font-medium text-zinc-300">{pomodoroTaskTitle}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`font-mono text-sm font-semibold tabular-nums ${isBreak ? "text-emerald-400" : "text-amber-400"}`}>
              {timeFormatted}
            </div>

            <div className="flex items-center gap-1.5">
              {pomodoroIsRunning ? (
                <Button variant="secondary" size="sm" onClick={pausePomodoro} className="h-7 px-2.5 text-xs">
                  <Pause className="h-3 w-3 fill-current" />
                  Pause
                </Button>
              ) : (
                <Button variant="amber" size="sm" onClick={resumePomodoro} className="h-7 px-2.5 text-xs">
                  <Play className="h-3 w-3 fill-current" />
                  Resume
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={resetPomodoro} className="h-7 px-2" title="Reset Pomodoro">
                <RotateCcw className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render Stopwatch Bar
  if (activeTimer) {
    return (
      <div className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-zinc-950/95 px-3 sm:px-4 py-2 backdrop-blur-md">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4 max-w-7xl">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold tracking-tight text-emerald-400">
                Active Focus
              </span>
              <span className="text-zinc-600">/</span>
              <span className="font-medium text-zinc-300">
                {activeTimer.taskTitle}
              </span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-400">
                {activeTimer.projectName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="font-mono text-sm font-semibold tabular-nums text-emerald-400">
              {formatDuration(elapsedSeconds)}
            </div>

            {showNoteInput ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="What did you work on?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-8 w-56 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleStop}
                  disabled={stopping}
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Save & Stop
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNoteInput(true)}
                >
                  Add Note
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleStop}
                  disabled={stopping}
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
