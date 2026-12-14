const DB_NAME = 'quran_reader_cache_v1';
const DB_VERSION = 1;
const STORE_NAME = 'api_cache';

interface CacheRecord<T> {
  key: string;
  value: T;
  cachedAt: number;
}

const memoryFallback = new Map<string, unknown>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

/**
 * Lightweight IndexedDB + in-memory cache layer for Quranic API responses.
 */
export const idbCache = {
  async get<T>(key: string): Promise<T | null> {
    if (memoryFallback.has(key)) {
      return memoryFallback.get(key) as T;
    }
    const db = await openDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          const record = req.result as CacheRecord<T> | undefined;
          if (record?.value !== undefined) {
            memoryFallback.set(key, record.value);
            resolve(record.value);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  },

  async set<T>(key: string, value: T): Promise<void> {
    memoryFallback.set(key, value);
    const db = await openDb();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const record: CacheRecord<T> = {
          key,
          value,
          cachedAt: Date.now(),
        };
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  },
};
