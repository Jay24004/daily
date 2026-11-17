"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getCachedResponse,
  setCachedResponse,
  addOutboxMutation,
  getOutboxMutations,
  deleteOutboxMutation,
  getOutboxCount,
} from "./db";

/**
 * Universal offline-aware fetch wrapper
 * - Transparently reads & writes to IndexedDB cache for GET
 * - Queues mutations to sync_outbox when offline or network fails
 */
export async function offlineFetch(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const url = input;
  const method = (init?.method || "GET").toUpperCase();

  // 1. GET requests: Cache-first fallback with background revalidation
  if (method === "GET") {
    const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

    if (!isOnline) {
      const cached = await getCachedResponse(url);
      if (cached !== null) {
        return new Response(JSON.stringify(cached), {
          status: 200,
          headers: { "Content-Type": "application/json", "X-Offline-Cache": "true" },
        });
      }
      return new Response(JSON.stringify({ error: "Offline & not cached" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    }

    try {
      const res = await fetch(url, init);
      if (res.ok) {
        // Clone response to cache into IndexedDB
        const clone = res.clone();
        clone.json().then((data) => {
          setCachedResponse(url, data);
        }).catch(() => {});
      }
      return res;
    } catch {
      // Network failed: fallback to IndexedDB cache
      const cached = await getCachedResponse(url);
      if (cached !== null) {
        return new Response(JSON.stringify(cached), {
          status: 200,
          headers: { "Content-Type": "application/json", "X-Offline-Cache": "true" },
        });
      }
      throw new Error("Network request failed and no offline cache available");
    }
  }

  // 2. Mutations (POST, PATCH, DELETE, PUT)
  const isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

  if (!isOnline) {
    // Queue directly to outbox
    let bodyData: any = null;
    if (init?.body) {
      try {
        bodyData = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
      } catch {
        bodyData = init.body;
      }
    }

    await addOutboxMutation({
      url,
      method: method as any,
      body: bodyData,
      headers: (init?.headers as Record<string, string>) || {},
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("daily:outbox_updated"));
    }

    // Return optimistic 200 Response
    return new Response(
      JSON.stringify({ success: true, queuedOffline: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Queued-Offline": "true" },
      }
    );
  }

  // If online, attempt actual network call
  try {
    const res = await fetch(url, init);
    return res;
  } catch {
    // Connection dropped during request: queue to outbox
    let bodyData: any = null;
    if (init?.body) {
      try {
        bodyData = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
      } catch {
        bodyData = init.body;
      }
    }

    await addOutboxMutation({
      url,
      method: method as any,
      body: bodyData,
      headers: (init?.headers as Record<string, string>) || {},
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("daily:outbox_updated"));
    }

    return new Response(
      JSON.stringify({ success: true, queuedOffline: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Queued-Offline": "true" },
      }
    );
  }
}

/**
 * Replay queued mutations from IndexedDB outbox to the backend
 */
export async function syncOutbox(): Promise<{ synced: number; failed: number }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, failed: 0 };
  }

  const mutations = await getOutboxMutations();
  if (mutations.length === 0) {
    return { synced: 0, failed: 0 };
  }

  let synced = 0;
  let failed = 0;

  for (const m of mutations) {
    try {
      const res = await fetch(m.url, {
        method: m.method,
        headers: {
          "Content-Type": "application/json",
          ...(m.headers || {}),
        },
        body: m.body ? JSON.stringify(m.body) : undefined,
      });

      if (res.ok && m.id !== undefined) {
        await deleteOutboxMutation(m.id);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
      break; // Still disconnected, pause sync
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("daily:outbox_updated"));
    if (synced > 0) {
      window.dispatchEvent(new Event("daily:sync_complete"));
    }
  }

  return { synced, failed };
}

/**
 * React hook for online status and offline outbox sync monitoring
 */
export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const refreshPendingCount = useCallback(async () => {
    const count = await getOutboxCount();
    setPendingCount(count);
  }, []);

  const triggerSync = useCallback(async () => {
    if (isSyncing || !navigator.onLine) return;
    setIsSyncing(true);
    try {
      await syncOutbox();
    } finally {
      setIsSyncing(false);
      refreshPendingCount();
    }
  }, [isSyncing, refreshPendingCount]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);
    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleOutboxUpdate = () => {
      refreshPendingCount();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("daily:outbox_updated", handleOutboxUpdate);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("daily:outbox_updated", handleOutboxUpdate);
    };
  }, [triggerSync, refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    triggerSync,
  };
}
