export interface QueuedSyncItem {
  id: string;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
  label: string;
  createdAt: string;
}

export interface PwaSyncStatus {
  isOnline: boolean;
  isUnstable: boolean;
  isSyncing: boolean;
  pendingCount: number;
  pendingLabels: string[];
  justSyncedCount: number;
  lastSyncedAt: string | null;
}

interface SyncServiceWorkerRegistration extends ServiceWorkerRegistration {
  sync?: {
    register: (tag: string) => Promise<void>;
  };
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  saveData?: boolean;
}

const SYNC_TAG = 'pmb-bg-sync';
const IDB_NAME = 'pmb-pwa-sync-db';
const IDB_STORE = 'outbox';
const LS_MIRROR_KEY = 'pmb_bg_sync_queue_v1';

const QUEUEABLE_API_PREFIXES = [
  '/api/quotes',
  '/api/forum',
  '/api/registrations',
  '/api/cms',
  '/api/agenda/',
];

type SyncListener = (status: PwaSyncStatus) => void;
const listeners = new Set<SyncListener>();

let state: PwaSyncStatus = {
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isUnstable: false,
  isSyncing: false,
  pendingCount: 0,
  pendingLabels: [],
  justSyncedCount: 0,
  lastSyncedAt: null,
};

let initialized = false;
let clearSyncedTimer: number | undefined;
let unstableResetTimer: number | undefined;

function emit() {
  const snapshot: PwaSyncStatus = {
    ...state,
    pendingLabels: [...state.pendingLabels],
  };
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function subscribePwaSyncState(listener: SyncListener): () => void {
  listeners.add(listener);
  listener({
    ...state,
    pendingLabels: [...state.pendingLabels],
  });
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaSyncState(): PwaSyncStatus {
  return {
    ...state,
    pendingLabels: [...state.pendingLabels],
  };
}

export function isQueueableApiMutation(url: string, method: string): boolean {
  const upper = method.toUpperCase();
  if (upper !== 'POST' && upper !== 'PUT') return false;
  return QUEUEABLE_API_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function resolveSyncActionLabel(url: string): string {
  if (url.startsWith('/api/quotes')) return 'Demande de devis';
  if (url.startsWith('/api/forum')) return 'Message forum';
  if (url.startsWith('/api/registrations')) return 'Fiche d’adhésion';
  if (url.startsWith('/api/cms')) return 'Contenu CMS';
  if (url.startsWith('/api/agenda/')) return 'Confirmation agenda';
  return 'Requête PMB';
}

function readMirrorQueue(): QueuedSyncItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LS_MIRROR_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMirrorQueue(items: QueuedSyncItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LS_MIRROR_KEY, JSON.stringify(items));
  } catch {
    // Ignorer erreur quota
  }
}

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readAllQueuedItems(): Promise<QueuedSyncItem[]> {
  try {
    const db = await openSyncDb();
    const items = await new Promise<QueuedSyncItem[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    writeMirrorQueue(items);
    return items;
  } catch {
    return readMirrorQueue();
  }
}

async function putQueuedItem(item: QueuedSyncItem): Promise<void> {
  const mirror = readMirrorQueue();
  const nextMirror = [...mirror.filter((x) => x.id !== item.id), item];
  writeMirrorQueue(nextMirror);

  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Conserver le miroir localStorage si IndexedDB est bloqué
  }
}

async function deleteQueuedItem(id: string): Promise<void> {
  const mirror = readMirrorQueue().filter((x) => x.id !== id);
  writeMirrorQueue(mirror);

  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignorer erreur IDB
  }
}

async function refreshPendingFromStorage(): Promise<QueuedSyncItem[]> {
  const items = await readAllQueuedItems();
  state = {
    ...state,
    pendingCount: items.length,
    pendingLabels: items.map((i) => i.label),
  };
  emit();
  return items;
}

export function markNetworkUnstable(): void {
  window.clearTimeout(unstableResetTimer);
  if (!state.isUnstable) {
    state = { ...state, isUnstable: true };
    emit();
  }
  unstableResetTimer = window.setTimeout(() => {
    if (state.isOnline && state.pendingCount === 0 && !state.isSyncing && state.isUnstable) {
      state = { ...state, isUnstable: false };
      emit();
    }
  }, 15_000);
}

export function markNetworkStable(): void {
  window.clearTimeout(unstableResetTimer);
  if (state.isUnstable && state.isOnline && state.pendingCount === 0) {
    state = { ...state, isUnstable: false };
    emit();
  }
}

function checkNavigatorConnectionStability(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return true;
  if (typeof conn.rtt === 'number' && conn.rtt > 1200) return true;
  return false;
}

async function registerBackgroundSyncTag(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = (await navigator.serviceWorker.ready) as SyncServiceWorkerRegistration;
    if (reg.sync) {
      await reg.sync.register(SYNC_TAG);
    }
  } catch {
    // Certains navigateurs (Firefox/Safari) gèrent le replay via online listener client
  }
}

export async function enqueueSyncRequest(params: {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string | null;
  label?: string;
}): Promise<void> {
  const item: QueuedSyncItem = {
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url: params.url,
    method: params.method.toUpperCase(),
    headers: params.headers || { 'Content-Type': 'application/json' },
    body: params.body ?? null,
    label: params.label || resolveSyncActionLabel(params.url),
    createdAt: new Date().toISOString(),
  };

  await putQueuedItem(item);
  await refreshPendingFromStorage();
  markNetworkUnstable();
  await registerBackgroundSyncTag();
}

export async function flushSyncQueue(): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 0;
  }
  if (state.isSyncing) return 0;

  const items = await readAllQueuedItems();
  if (items.length === 0) {
    state = { ...state, pendingCount: 0, pendingLabels: [], isSyncing: false };
    emit();
    return 0;
  }

  state = { ...state, isSyncing: true };
  emit();

  let syncedCount = 0;

  for (const item of items) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const res = await window.fetch(item.url, {
        method: item.method,
        headers: item.headers,
        body: item.body ?? undefined,
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      if (res.ok || (res.status >= 400 && res.status < 500)) {
        await deleteQueuedItem(item.id);
        syncedCount += 1;
      }
    } catch {
      markNetworkUnstable();
      break;
    }
  }

  const remaining = await readAllQueuedItems();
  window.clearTimeout(clearSyncedTimer);

  state = {
    ...state,
    isSyncing: false,
    isUnstable: remaining.length > 0 ? true : checkNavigatorConnectionStability(),
    pendingCount: remaining.length,
    pendingLabels: remaining.map((i) => i.label),
    justSyncedCount: syncedCount,
    lastSyncedAt: syncedCount > 0 ? new Date().toISOString() : state.lastSyncedAt,
  };
  emit();

  if (syncedCount > 0) {
    clearSyncedTimer = window.setTimeout(() => {
      state = { ...state, justSyncedCount: 0 };
      emit();
    }, 4000);
  }

  return syncedCount;
}

export function initPwaSyncMonitor(): () => void {
  if (initialized || typeof window === 'undefined') {
    return () => {};
  }
  initialized = true;

  state = {
    ...state,
    isOnline: navigator.onLine,
    isUnstable: checkNavigatorConnectionStability(),
  };

  void refreshPendingFromStorage().then((items) => {
    if (items.length > 0 && navigator.onLine) {
      void flushSyncQueue();
    }
  });

  const handleOnline = () => {
    state = {
      ...state,
      isOnline: true,
      isUnstable: checkNavigatorConnectionStability(),
    };
    emit();
    void flushSyncQueue();
  };

  const handleOffline = () => {
    state = {
      ...state,
      isOnline: false,
      isUnstable: true,
    };
    emit();
  };

  const handleSwMessage = (event: MessageEvent) => {
    const data = event.data as
      | { type?: string; synced?: number; remaining?: number }
      | undefined;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'PMB_SW_NETWORK_UNSTABLE') {
      markNetworkUnstable();
    } else if (data.type === 'PMB_SW_SYNC_RESULT') {
      void refreshPendingFromStorage().then(() => {
        if (typeof data.synced === 'number' && data.synced > 0) {
          window.clearTimeout(clearSyncedTimer);
          state = {
            ...state,
            isSyncing: false,
            justSyncedCount: data.synced,
            lastSyncedAt: new Date().toISOString(),
            isUnstable: (data.remaining ?? 0) > 0,
          };
          emit();
          clearSyncedTimer = window.setTimeout(() => {
            state = { ...state, justSyncedCount: 0 };
            emit();
          }, 4000);
        }
      });
    }
  };

  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  const handleConnectionChange = () => {
    const unstable = checkNavigatorConnectionStability();
    state = { ...state, isUnstable: unstable };
    emit();
    if (!unstable && navigator.onLine && state.pendingCount > 0) {
      void flushSyncQueue();
    }
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
  }
  conn?.addEventListener?.('change', handleConnectionChange);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    }
    conn?.removeEventListener?.('change', handleConnectionChange);
    window.clearTimeout(clearSyncedTimer);
    window.clearTimeout(unstableResetTimer);
    initialized = false;
  };
}
