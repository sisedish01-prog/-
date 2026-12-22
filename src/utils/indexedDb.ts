import type { OfflineDraft } from '../types';

const DB_NAME = 'maraki_gebeya_offline';
const DB_VERSION = 1;
const STORE_DRAFTS = 'offline_drafts';
const FALLBACK_KEY = 'maraki_offline_drafts_v1';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
          db.createObjectStore(STORE_DRAFTS, { keyPath: 'clientUuid' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallback(): OfflineDraft[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as OfflineDraft[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(drafts: OfflineDraft[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(drafts));
  } catch {
    // Storage quota exceeded — ignore gracefully
  }
}

export async function listOfflineDrafts(): Promise<OfflineDraft[]> {
  const db = await openDb();
  if (!db) return readFallback();
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_DRAFTS, 'readonly');
      const req = tx.objectStore(STORE_DRAFTS).getAll();
      req.onsuccess = () => {
        const items = (req.result as OfflineDraft[]) ?? [];
        items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(items);
      };
      req.onerror = () => resolve(readFallback());
    } catch {
      resolve(readFallback());
    }
  });
}

export async function saveOfflineDraft(draft: OfflineDraft): Promise<void> {
  const db = await openDb();
  if (!db) {
    const current = readFallback().filter((d) => d.clientUuid !== draft.clientUuid);
    writeFallback([draft, ...current]);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).put(draft);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteOfflineDraft(clientUuid: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeFallback(readFallback().filter((d) => d.clientUuid !== clientUuid));
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).delete(clientUuid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function generateClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function sha256Hex(textOrBuffer: string | ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    // Deterministic lightweight fallback for non-secure dev contexts
    const s = typeof textOrBuffer === 'string' ? textOrBuffer : 'bin';
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fallback-${(h >>> 0).toString(16).padStart(8, '0')}`;
  }
  const data =
    typeof textOrBuffer === 'string'
      ? new TextEncoder().encode(textOrBuffer)
      : new Uint8Array(textOrBuffer);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
