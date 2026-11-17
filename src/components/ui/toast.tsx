"use client";

import React, { createContext, useContext, useState, useCallback, useId } from "react";
import { CheckCircle2, AlertCircle, Info, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info" | "loading";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastContextType {
  toast: (item: Omit<ToastItem, "id">) => string;
  success: (title: string, description?: string) => string;
  error: (title: string, description?: string) => string;
  info: (title: string, description?: string) => string;
  loading: (title: string, description?: string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type, title, description, duration = 3500 }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newToast: ToastItem = { id, type, title, description, duration };

      setToasts((prev) => [...prev.slice(-4), newToast]); // keep at most 5 toasts

      if (type !== "loading" && duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }

      return id;
    },
    [dismiss]
  );

  const success = useCallback(
    (title: string, description?: string) => addToast({ type: "success", title, description }),
    [addToast]
  );

  const error = useCallback(
    (title: string, description?: string) => addToast({ type: "error", title, description }),
    [addToast]
  );

  const info = useCallback(
    (title: string, description?: string) => addToast({ type: "info", title, description }),
    [addToast]
  );

  const loadingToast = useCallback(
    (title: string, description?: string) => addToast({ type: "loading", title, description }),
    [addToast]
  );

  return (
    <ToastContext.Provider
      value={{
        toast: addToast,
        success,
        error,
        info,
        loading: loadingToast,
        dismiss,
      }}
    >
      {children}

      {/* Toast Notification Container */}
      <div
        aria-live="polite"
        className="fixed bottom-16 sm:bottom-4 right-3 sm:right-4 left-3 sm:left-auto max-w-sm z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-3 fade-in-0",
              t.type === "success" && "border-emerald-900/50 bg-zinc-950/95 text-zinc-100",
              t.type === "error" && "border-rose-900/50 bg-zinc-950/95 text-zinc-100",
              t.type === "info" && "border-sky-900/50 bg-zinc-950/95 text-zinc-100",
              t.type === "loading" && "border-zinc-800 bg-zinc-950/95 text-zinc-100"
            )}
          >
            <div className="shrink-0 mt-0.5">
              {t.type === "success" && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
              {t.type === "error" && <AlertCircle className="h-4 w-4 text-rose-400" />}
              {t.type === "info" && <Info className="h-4 w-4 text-sky-400" />}
              {t.type === "loading" && <Loader2 className="h-4 w-4 text-sky-400 animate-spin" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-zinc-100">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 text-[11px] text-zinc-400 leading-relaxed">
                  {t.description}
                </div>
              )}
            </div>

            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 text-zinc-500 hover:text-zinc-200 transition-colors p-0.5 rounded cursor-pointer"
              title="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Graceful fallback if invoked outside provider
    return {
      toast: () => "",
      success: () => "",
      error: () => "",
      info: () => "",
      loading: () => "",
      dismiss: () => {},
    };
  }
  return context;
}
