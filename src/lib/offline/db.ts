"use client";

// IndexedDB client for offline storage and queueing mutations
const DB_NAME = "daily_offline_store";
const DB_VERSION = 1;

export interface CachedResponse {
  url: string;
  data: any;
  cachedAt: number;
}

export interface OutboxMutation {
  id?: number;
  url: string;
  method: "POST" | "PATCH" | "DELETE" | "PUT";
  body?: any;
  headers?: Record<string, string>;
  createdAt: number;
  retryCount: number;
}

function getIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB is not supported in this environment"));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 1. Store for caching GET responses
      if (!db.objectStoreNames.contains("api_cache")) {
        db.createObjectStore("api_cache", { keyPath: "url" });
      }

      // 2. Store for pending mutations queued while offline
      if (!db.objectStoreNames.contains("sync_outbox")) {
        db.createObjectStore("sync_outbox", {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Retrieve cached GET response from IndexedDB
 */
export async function getCachedResponse<T = any>(url: string): Promise<T | null> {
  try {
    const db = await getIDB();
    return new Promise((resolve) => {
      const tx = db.transaction("api_cache", "readonly");
      const store = tx.objectStore("api_cache");
      const req = store.get(url);

      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result.data as T);
        } else {
          resolve(null);
        }
      };

      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Save GET response to IndexedDB cache
 */
export async function setCachedResponse(url: string, data: any): Promise<void> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("api_cache", "readwrite");
      const store = tx.objectStore("api_cache");
      const item: CachedResponse = {
        url,
        data,
        cachedAt: Date.now(),
      };
      const req = store.put(item);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore storage quota errors silently
  }
}

/**
 * Queue a mutation into outbox when offline
 */
export async function addOutboxMutation(
  mutation: Omit<OutboxMutation, "id" | "createdAt" | "retryCount">
): Promise<number> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("sync_outbox", "readwrite");
      const store = tx.objectStore("sync_outbox");
      const item: OutboxMutation = {
        ...mutation,
        createdAt: Date.now(),
        retryCount: 0,
      };
      const req = store.add(item);

      req.onsuccess = () => resolve(req.result as number);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    throw err;
  }
}

/**
 * Get all queued mutations in FIFO order
 */
export async function getOutboxMutations(): Promise<OutboxMutation[]> {
  try {
    const db = await getIDB();
    return new Promise((resolve) => {
      const tx = db.transaction("sync_outbox", "readonly");
      const store = tx.objectStore("sync_outbox");
      const req = store.getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

/**
 * Delete a processed mutation from outbox
 */
export async function deleteOutboxMutation(id: number): Promise<void> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("sync_outbox", "readwrite");
      const store = tx.objectStore("sync_outbox");
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

/**
 * Get outbox item count
 */
export async function getOutboxCount(): Promise<number> {
  try {
    const db = await getIDB();
    return new Promise((resolve) => {
      const tx = db.transaction("sync_outbox", "readonly");
      const store = tx.objectStore("sync_outbox");
      const req = store.count();

      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/**
 * Get all cached URL keys from api_cache
 */
export async function getAllCachedKeys(): Promise<string[]> {
  try {
    const db = await getIDB();
    return new Promise((resolve) => {
      const tx = db.transaction("api_cache", "readonly");
      const store = tx.objectStore("api_cache");
      const req = store.getAllKeys();

      req.onsuccess = () => {
        const keys = req.result;
        resolve((keys as string[]) || []);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}
