// Service Worker for Daily Tracker PWA
// Provides 100% offline page loading, offline asset caching, and offline fallback

const CACHE_NAME = "daily-pages-v1";
const STATIC_CACHE_NAME = "daily-static-v1";

const PRECACHE_ROUTES = [
  "/",
  "/overview",
  "/projects",
  "/activity",
  "/settings/mcp",
  "/icon.svg",
  "/manifest.json",
];

// Install: pre-cache core application routes & static shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ROUTES).catch((err) => {
          console.warn("[SW] Pre-caching routes warning:", err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate: clean up outdated cache versions & claim all active clients
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME && name !== STATIC_CACHE_NAME) {
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch: intercept requests for HTML pages, Next.js static assets, and APIs
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Ignore chrome extensions or external domain calls
  if (url.origin !== self.location.origin) {
    return;
  }

  // 1. Navigation Requests (HTML document requests for pages like /overview, /projects, etc.)
  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      (async () => {
        try {
          // Attempt network first to ensure latest version when online
          const networkResponse = await fetch(request);
          if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          // Network failed (offline, DNS error, airplane mode)
          // Look up exact page in cache
          const cachedResponse = await caches.match(request);
          if (cachedResponse) {
            return cachedResponse;
          }

          // Also check by pathname
          const pathnameMatch = await caches.match(url.pathname);
          if (pathnameMatch) {
            return pathnameMatch;
          }

          // Fallback to cached root SPA shell so Next.js router can mount and render from IndexedDB
          const fallbackShell = await caches.match("/");
          if (fallbackShell) {
            return fallbackShell;
          }

          // If no match at all, return minimal offline HTML
          return new Response(
            `<!DOCTYPE html>
            <html lang="en" class="dark">
              <head>
                <meta charset="utf-8" />
                <title>Daily Tracker - Offline</title>
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <style>
                  body { background: #09090b; color: #f4f4f5; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
                  .card { text-align: center; max-width: 400px; padding: 2rem; border: 1px solid #27272a; border-radius: 0.75rem; background: #18181b; }
                  h1 { font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; }
                  p { font-size: 0.875rem; color: #a1a1aa; margin-bottom: 1.5rem; }
                  a { display: inline-block; background: #f4f4f5; color: #09090b; padding: 0.5rem 1rem; border-radius: 0.5rem; text-decoration: none; font-size: 0.875rem; font-weight: 500; }
                </style>
              </head>
              <body>
                <div class="card">
                  <h1>Offline Mode</h1>
                  <p>You are currently offline. Return to the dashboard to view cached tasks and projects.</p>
                  <a href="/">Go to Dashboard</a>
                </div>
              </body>
            </html>`,
            {
              status: 200,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            }
          );
        }
      })()
    );
    return;
  }

  // 2. Next.js Static Chunks, CSS, and Fonts (Cache-First / Stale-While-Revalidate)
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".woff2")
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) {
          // Return cached immediately and refresh cache in background
          fetch(request)
            .then(async (res) => {
              if (res.ok) {
                const staticCache = await caches.open(STATIC_CACHE_NAME);
                staticCache.put(request, res);
              }
            })
            .catch(() => {});
          return cached;
        }

        try {
          const res = await fetch(request);
          if (res.ok) {
            const staticCache = await caches.open(STATIC_CACHE_NAME);
            staticCache.put(request, res.clone());
          }
          return res;
        } catch {
          // If offline and not in cache, fallback
          return cached || new Response("Asset unavailable offline", { status: 503 });
        }
      })()
    );
    return;
  }

  // 3. API Requests: Network-first with Cache fallback
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      (async () => {
        try {
          const networkRes = await fetch(request);
          if (networkRes.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch {
          const cachedApi = await caches.match(request);
          if (cachedApi) {
            return cachedApi;
          }
          return new Response(JSON.stringify({ error: "Offline & not cached" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          });
        }
      })()
    );
    return;
  }
});
