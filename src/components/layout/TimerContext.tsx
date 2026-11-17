"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { offlineFetch } from "@/lib/offline/sync";

export interface ActiveTimer {
  id: string;
  taskId: string | null;
  projectId: string | null;
  taskTitle: string;
  projectName: string;
  projectColor: string;
  startTime: string;
}

export type PomodoroPhase = "focus" | "short_break" | "long_break";
export type TimerMode = "stopwatch" | "pomodoro";

interface TimerContextType {
  // Mode
  timerMode: TimerMode;
  setTimerMode: (mode: TimerMode) => void;

  // Stopwatch state
  activeTimer: ActiveTimer | null;
  elapsedSeconds: number;
  startTimer: (taskId: string) => Promise<void>;
  stopTimer: (notes?: string) => Promise<void>;
  refreshTimer: () => Promise<void>;

  // Pomodoro state
  pomodoroPhase: PomodoroPhase;
  pomodoroTimeLeft: number; // in seconds
  pomodoroDuration: number;
  pomodoroIsRunning: boolean;
  pomodoroCycle: number; // completed focus sessions count
  pomodoroTaskId: string | null;
  pomodoroTaskTitle: string | null;
  startPomodoro: (taskId?: string, taskTitle?: string) => void;
  pausePomodoro: () => void;
  resumePomodoro: () => void;
  resetPomodoro: () => void;
  switchPomodoroPhase: (phase: PomodoroPhase) => void;
}

const POMODORO_DURATIONS: Record<PomodoroPhase, number> = {
  focus: 25 * 60, // 25 minutes
  short_break: 5 * 60, // 5 minutes
  long_break: 15 * 60, // 15 minutes
};

const TimerContext = createContext<TimerContextType>({
  timerMode: "stopwatch",
  setTimerMode: () => {},
  activeTimer: null,
  elapsedSeconds: 0,
  startTimer: async () => {},
  stopTimer: async () => {},
  refreshTimer: async () => {},

  pomodoroPhase: "focus",
  pomodoroTimeLeft: 25 * 60,
  pomodoroDuration: 25 * 60,
  pomodoroIsRunning: false,
  pomodoroCycle: 0,
  pomodoroTaskId: null,
  pomodoroTaskTitle: null,
  startPomodoro: () => {},
  pausePomodoro: () => {},
  resumePomodoro: () => {},
  resetPomodoro: () => {},
  switchPomodoroPhase: () => {},
});

// Synthesize pleasant double-chime using Web Audio API
function playChime() {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "sine";

    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc2.frequency.setValueAtTime(880.0, now + 0.15); // A5

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.3);
    osc2.start(now + 0.15);
    osc2.stop(now + 0.8);
  } catch {
    // ignore audio block
  }
}

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [timerMode, setTimerMode] = useState<TimerMode>("stopwatch");

  // Stopwatch state
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Pomodoro state
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>("focus");
  const [pomodoroDuration, setPomodoroDuration] = useState(POMODORO_DURATIONS.focus);
  const [pomodoroTimeLeft, setPomodoroTimeLeft] = useState(POMODORO_DURATIONS.focus);
  const [pomodoroIsRunning, setPomodoroIsRunning] = useState(false);
  const [pomodoroCycle, setPomodoroCycle] = useState(0);
  const [pomodoroTaskId, setPomodoroTaskId] = useState<string | null>(null);
  const [pomodoroTaskTitle, setPomodoroTaskTitle] = useState<string | null>(null);

  // Stopwatch API synchronization
  const refreshTimer = useCallback(async () => {
    try {
      const res = await offlineFetch("/api/time-entries");
      if (res.ok) {
        const data = await res.json();
        if (data.activeTimer) {
          setActiveTimer(data.activeTimer);
          const start = new Date(data.activeTimer.startTime).getTime();
          setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
        } else {
          setActiveTimer(null);
          setElapsedSeconds(0);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshTimer();
  }, [refreshTimer]);

  // Stopwatch ticking
  useEffect(() => {
    if (!activeTimer) return;

    const interval = setInterval(() => {
      const start = new Date(activeTimer.startTime).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  const startTimer = async (taskId: string) => {
    setTimerMode("stopwatch");
    const res = await offlineFetch("/api/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", taskId }),
    });
    if (res.ok) {
      await refreshTimer();
    }
  };

  const stopTimer = async (notes?: string) => {
    const res = await offlineFetch("/api/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "stop", notes }),
    });
    if (res.ok) {
      setActiveTimer(null);
      setElapsedSeconds(0);
      await refreshTimer();
    }
  };

  // Pomodoro Actions
  const switchPomodoroPhase = (newPhase: PomodoroPhase) => {
    setPomodoroPhase(newPhase);
    const dur = POMODORO_DURATIONS[newPhase];
    setPomodoroDuration(dur);
    setPomodoroTimeLeft(dur);
    setPomodoroIsRunning(false);
  };

  const startPomodoro = (taskId?: string, taskTitle?: string) => {
    setTimerMode("pomodoro");
    if (taskId) setPomodoroTaskId(taskId);
    if (taskTitle) setPomodoroTaskTitle(taskTitle);
    setPomodoroIsRunning(true);
  };

  const pausePomodoro = () => {
    setPomodoroIsRunning(false);
  };

  const resumePomodoro = () => {
    setPomodoroIsRunning(true);
  };

  const resetPomodoro = () => {
    setPomodoroIsRunning(false);
    setPomodoroTimeLeft(pomodoroDuration);
  };

  // Pomodoro Countdown ticker
  useEffect(() => {
    if (!pomodoroIsRunning) return;

    const interval = setInterval(() => {
      setPomodoroTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          playChime();

          // Handle phase completion
          if (pomodoroPhase === "focus") {
            // Auto log 25 minutes of focus work if task is selected
            if (pomodoroTaskId) {
              offlineFetch("/api/time-entries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "manual",
                  taskId: pomodoroTaskId,
                  durationMinutes: 25,
                  notes: "Completed 25-min Pomodoro focus session",
                }),
              }).catch(() => {});
            }

            const nextCycle = pomodoroCycle + 1;
            setPomodoroCycle(nextCycle);

            // After 4 focus sessions, trigger Long Break (15m), else Short Break (5m)
            const nextPhase: PomodoroPhase = nextCycle % 4 === 0 ? "long_break" : "short_break";
            setPomodoroPhase(nextPhase);
            const dur = POMODORO_DURATIONS[nextPhase];
            setPomodoroDuration(dur);
            setPomodoroIsRunning(false);
            return dur;
          } else {
            // Break finished -> switch to focus
            setPomodoroPhase("focus");
            setPomodoroDuration(POMODORO_DURATIONS.focus);
            setPomodoroIsRunning(false);
            return POMODORO_DURATIONS.focus;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [pomodoroIsRunning, pomodoroPhase, pomodoroCycle, pomodoroTaskId]);

  return (
    <TimerContext.Provider
      value={{
        timerMode,
        setTimerMode,
        activeTimer,
        elapsedSeconds,
        startTimer,
        stopTimer,
        refreshTimer,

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
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  return useContext(TimerContext);
}
