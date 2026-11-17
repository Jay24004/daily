"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface ActiveTimer {
  id: string;
  taskId: string | null;
  projectId: string | null;
  taskTitle: string;
  projectName: string;
  projectColor: string;
  startTime: string;
}

interface TimerContextType {
  activeTimer: ActiveTimer | null;
  elapsedSeconds: number;
  startTimer: (taskId: string) => Promise<void>;
  stopTimer: (notes?: string) => Promise<void>;
  refreshTimer: () => Promise<void>;
}

const TimerContext = createContext<TimerContextType>({
  activeTimer: null,
  elapsedSeconds: 0,
  startTimer: async () => {},
  stopTimer: async () => {},
  refreshTimer: async () => {},
});

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const refreshTimer = useCallback(async () => {
    try {
      const res = await fetch("/api/time-entries");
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

  useEffect(() => {
    if (!activeTimer) return;

    const interval = setInterval(() => {
      const start = new Date(activeTimer.startTime).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  const startTimer = async (taskId: string) => {
    const res = await fetch("/api/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", taskId }),
    });
    if (res.ok) {
      await refreshTimer();
    }
  };

  const stopTimer = async (notes?: string) => {
    const res = await fetch("/api/time-entries", {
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

  return (
    <TimerContext.Provider value={{ activeTimer, elapsedSeconds, startTimer, stopTimer, refreshTimer }}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  return useContext(TimerContext);
}
