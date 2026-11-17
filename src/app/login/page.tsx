"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Layers, Lock, ArrowRight } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("return_url") || "/";

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Invalid password");
      }

      router.push(returnUrl);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 border border-zinc-700/60 text-zinc-100 shadow-inner">
            <Layers className="h-6 w-6 text-amber-400" />
          </div>
          <h2 className="mt-4 text-xl font-bold tracking-tight text-zinc-100">
            Daily Tracker
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Enter your personal password to unlock workspace
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-800/50 bg-rose-950/40 p-2.5 text-center text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <div className="relative">
              <Input
                type="password"
                placeholder="Personal Password (default: admin)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10 text-center"
                autoFocus
                required
              />
              <Lock className="absolute right-3 top-2.5 h-4 w-4 text-zinc-500" />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full justify-center text-sm font-semibold"
            disabled={loading}
          >
            {loading ? "Unlocking..." : "Enter Workspace"}
            {!loading && <ArrowRight className="h-4 w-4 ml-1" />}
          </Button>
        </form>

        <div className="mt-6 text-center text-[11px] text-zinc-600">
          Personal app running on Docker & MCP Ready
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500 text-xs">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
