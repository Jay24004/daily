import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "destructive"
    | "link"
    | "emerald"
    | "amber";
  size?: "default" | "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const base =
      "inline-flex items-center justify-center rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-600 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none active:scale-[0.98]";

    const resolvedVariant = variant === "default" ? "primary" : variant;
    const resolvedSize = size === "default" ? "md" : size;

    const variants = {
      primary: "bg-zinc-100 text-zinc-950 hover:bg-white shadow-sm font-semibold",
      secondary:
        "bg-zinc-800 text-zinc-200 hover:bg-zinc-700/80 border border-zinc-700/50 shadow-sm",
      outline:
        "border border-zinc-800 bg-transparent text-zinc-300 hover:bg-zinc-800/60 hover:text-white",
      ghost: "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
      destructive:
        "bg-rose-950/40 text-rose-300 border border-rose-800/40 hover:bg-rose-900/60 hover:text-rose-100 shadow-sm",
      link: "text-sky-400 underline-offset-4 hover:underline p-0 h-auto",
      emerald:
        "bg-emerald-950/40 text-emerald-300 border border-emerald-800/40 hover:bg-emerald-900/60",
      amber:
        "bg-amber-950/40 text-amber-300 border border-amber-800/40 hover:bg-amber-900/60",
    };

    const sizes = {
      sm: "h-8 px-2.5 text-xs gap-1.5",
      md: "h-9 px-3.5 text-sm gap-2",
      lg: "h-11 px-5 text-base gap-2.5",
      icon: "h-8 w-8 text-sm p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[resolvedVariant], sizes[resolvedSize], className)}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            {children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);
Button.displayName = "Button";
