import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
    | "default"
    | "emerald"
    | "amber"
    | "rose"
    | "violet"
    | "sky"
    | "slate"
    | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = {
    default: "bg-zinc-800 text-zinc-300 border-zinc-700/50",
    emerald: "bg-emerald-950/50 text-emerald-300 border-emerald-800/40",
    amber: "bg-amber-950/50 text-amber-300 border-amber-800/40",
    rose: "bg-rose-950/50 text-rose-300 border-rose-800/40",
    violet: "bg-violet-950/50 text-violet-300 border-violet-800/40",
    sky: "bg-sky-950/50 text-sky-300 border-sky-800/40",
    slate: "bg-zinc-800/80 text-zinc-400 border-zinc-700/40",
    outline: "bg-transparent text-zinc-400 border-zinc-700",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  switch (priority?.toLowerCase()) {
    case "urgent":
      return <Badge variant="rose">🚨 Urgent</Badge>;
    case "high":
      return <Badge variant="amber">⚡ High</Badge>;
    case "medium":
      return <Badge variant="sky">Normal</Badge>;
    case "low":
    default:
      return <Badge variant="slate">Low</Badge>;
  }
}
