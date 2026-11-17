"use client";

import { setCachedResponse } from "./db";

// In-memory timestamp cache to debounce redundant pre-calls within 30 seconds
const prefetchCache = new Map<string, number>();
const PREFETCH_TTL_MS = 30000;

/**
 * Maps application route paths to independent API endpoints that can be fetched in parallel
 */
function getIndependentApisForRoute(path: string): string[] {
  if (path === "/" || path === "") {
    return ["/api/today", "/api/projects"];
  }

  if (path === "/overview") {
    return [
      "/api/projects",
      "/api/today",
      "/api/time-entries",
      "/api/activity-logs",
      "/api/tasks",
    ];
  }

  if (path === "/projects") {
    return ["/api/projects"];
  }

  if (path.startsWith("/projects/")) {
    const projectId = path.replace("/projects/", "");
    return [`/api/projects/${projectId}`];
  }

  if (path === "/activity") {
    return ["/api/activity-logs", "/api/time-entries"];
  }

  if (path === "/settings/mcp") {
    return ["/api/oauth/clients"];
  }

  return [];
}

/**
 * Preload Next.js page bundle and pre-call independent APIs in parallel on link hover
 */
export async function prefetchRouteAndApis(
  path: string,
  router?: { prefetch: (href: string) => void }
): Promise<void> {
  if (typeof window === "undefined") return;

  // 1. Next.js route bundle prefetch & HTML page caching
  if (router && typeof router.prefetch === "function") {
    try {
      router.prefetch(path);
    } catch {
      // ignore
    }
  }

  // Pre-cache the HTML document into CacheStorage so direct reloads work offline
  if (typeof window !== "undefined" && "caches" in window) {
    caches.open("daily-pages-v1").then((cache) => {
      fetch(path)
        .then((res) => {
          if (res.ok) cache.put(path, res);
        })
        .catch(() => {});
    }).catch(() => {});
  }

  // 2. Parallel API Pre-calling
  const apis = getIndependentApisForRoute(path);
  if (apis.length === 0) return;

  const now = Date.now();
  const apisToFetch = apis.filter((apiUrl) => {
    const lastPrefetched = prefetchCache.get(apiUrl) || 0;
    return now - lastPrefetched > PREFETCH_TTL_MS;
  });

  if (apisToFetch.length === 0) return;

  // Mark in-flight immediately to prevent duplicate triggers
  apisToFetch.forEach((apiUrl) => prefetchCache.set(apiUrl, now));

  // Run all independent APIs simultaneously in parallel
  await Promise.allSettled(
    apisToFetch.map(async (apiUrl) => {
      try {
        const res = await fetch(apiUrl);
        if (res.ok) {
          const data = await res.json();
          // Write to IndexedDB cache for instant 0ms access
          await setCachedResponse(apiUrl, data);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("daily:cache_updated"));
          }
        }
      } catch {
        // Silently catch prefetch network errors
      }
    })
  );
}
