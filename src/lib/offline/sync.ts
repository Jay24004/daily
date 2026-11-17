"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getCachedResponse,
  setCachedResponse,
  addOutboxMutation,
  getOutboxMutations,
  deleteOutboxMutation,
  getOutboxCount,
  getAllCachedKeys,
} from "./db";

export const CORE_OFFLINE_ENDPOINTS = [
  "/api/today",
  "/api/projects",
  "/api/tasks",
  "/api/activity-logs",
  "/api/time-entries",
];

export const CORE_HTML_ROUTES = [
  "/",
  "/overview",
  "/projects",
  "/activity",
  "/settings/mcp",
];

export interface OfflineReadiness {
  cachedCount: number;
  total: number;
  cachedPagesCount: number;
  totalPages: number;
  percentage: number;
  isReady: boolean;
  isWarming: boolean;
  serviceWorkerActive: boolean;
  missingEndpoints: string[];
  missingPages: string[];
}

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
          setCachedResponse(url, data).then(() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(new Event("daily:cache_updated"));
            }
          });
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
 * Check how many core endpoints (IndexedDB) and HTML pages (CacheStorage) are cached
 */
export async function checkOfflineReadiness(): Promise<OfflineReadiness> {
  const cachedKeys = await getAllCachedKeys();
  const missingEndpoints = CORE_OFFLINE_ENDPOINTS.filter(
    (endpoint) => !cachedKeys.some((k) => k === endpoint || k.startsWith(endpoint))
  );
  const cachedCount = CORE_OFFLINE_ENDPOINTS.length - missingEndpoints.length;
  const total = CORE_OFFLINE_ENDPOINTS.length;

  // Check cached HTML pages in CacheStorage (PWA Service Worker)
  let cachedPagesCount = 0;
  let missingPages: string[] = [];
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const pageCache = await caches.open("daily-pages-v1");
      const pageMatches = await Promise.all(
        CORE_HTML_ROUTES.map(async (route) => {
          const match = await pageCache.match(route);
          return { route, ok: !!match };
        })
      );
      missingPages = pageMatches.filter((p) => !p.ok).map((p) => p.route);
      cachedPagesCount = CORE_HTML_ROUTES.length - missingPages.length;
    } catch {
      missingPages = [...CORE_HTML_ROUTES];
      cachedPagesCount = 0;
    }
  }

  const totalPages = CORE_HTML_ROUTES.length;
  const totalItems = total + totalPages;
  const totalCachedItems = cachedCount + cachedPagesCount;
  const percentage = Math.round((totalCachedItems / totalItems) * 100);

  const serviceWorkerActive =
    typeof navigator !== "undefined" && "serviceWorker" in navigator
      ? !!navigator.serviceWorker.controller
      : false;

  return {
    cachedCount,
    total,
    cachedPagesCount,
    totalPages,
    percentage,
    isReady: cachedCount >= total && cachedPagesCount >= totalPages,
    isWarming: false,
    serviceWorkerActive,
    missingEndpoints,
    missingPages,
  };
}

/**
 * Pre-warm missing core endpoints into IndexedDB & HTML pages into CacheStorage
 */
export async function warmOfflineCache(): Promise<OfflineReadiness> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return checkOfflineReadiness();
  }

  // Pre-warm HTML document pages into CacheStorage for offline browser reloads
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const pageCache = await caches.open("daily-pages-v1");
      await Promise.allSettled(
        CORE_HTML_ROUTES.map(async (route) => {
          try {
            const pageRes = await fetch(route);
            if (pageRes.ok) {
              await pageCache.put(route, pageRes);
            }
          } catch {
            // ignore
          }
        })
      );
    } catch {
      // ignore
    }
  }

  await Promise.allSettled(
    CORE_OFFLINE_ENDPOINTS.map(async (url) => {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          await setCachedResponse(url, data);
        }
      } catch {
        // ignore
      }
    })
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("daily:cache_updated"));
  }

  return checkOfflineReadiness();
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
  const [readiness, setReadiness] = useState<OfflineReadiness>({
    cachedCount: 0,
    total: CORE_OFFLINE_ENDPOINTS.length,
    cachedPagesCount: 0,
    totalPages: CORE_HTML_ROUTES.length,
    percentage: 0,
    isReady: false,
    isWarming: false,
    serviceWorkerActive: false,
    missingEndpoints: CORE_OFFLINE_ENDPOINTS,
    missingPages: CORE_HTML_ROUTES,
  });

  const refreshPendingCount = useCallback(async () => {
    const count = await getOutboxCount();
    setPendingCount(count);
  }, []);

  const refreshReadiness = useCallback(async () => {
    const r = await checkOfflineReadiness();
    setReadiness(r);
  }, []);

  const warmCache = useCallback(async () => {
    setReadiness((prev) => ({ ...prev, isWarming: true }));
    try {
      const updated = await warmOfflineCache();
      setReadiness(updated);
    } finally {
      setReadiness((prev) => ({ ...prev, isWarming: false }));
    }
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
    refreshReadiness();

    // Background warming if online
    if (navigator.onLine) {
      warmOfflineCache().then((r) => setReadiness(r)).catch(() => {});
    }

    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
      warmCache();
    };

    const handleOffline = () => {
      setIsOnline(false);
      refreshReadiness();
    };

    const handleOutboxUpdate = () => {
      refreshPendingCount();
    };

    const handleCacheUpdate = () => {
      refreshReadiness();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("daily:outbox_updated", handleOutboxUpdate);
    window.addEventListener("daily:cache_updated", handleCacheUpdate);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("daily:outbox_updated", handleOutboxUpdate);
      window.removeEventListener("daily:cache_updated", handleCacheUpdate);
    };
  }, [triggerSync, refreshPendingCount, refreshReadiness, warmCache]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    triggerSync,
    readiness,
    warmCache,
  };
}
