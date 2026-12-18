const CACHE_VERSION = 'v2';
const STATIC_CACHE = `pmb-group-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `pmb-group-runtime-${CACHE_VERSION}`;
const OFFLINE_FALLBACK_URL = '/offline.html';
const SYNC_TAG = 'pmb-bg-sync';
const IDB_NAME = 'pmb-pwa-sync-db';
const IDB_STORE = 'outbox';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/logo-pmb.jpeg',
  '/icon-192.png',
  '/icon-512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/logos/pmb_shop.jpeg',
  '/logos/pmb_store.jpeg',
  '/logos/pmb_trans.jpeg',
  '/logos/pmb_immo.jpeg',
  '/logos/pmb_event.jpg',
  '/logos/pmb_fondation.jpeg',
];

function broadcastToClients(payload) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      client.postMessage(payload);
    }
  });
}

function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => {
    clearTimeout(timerId);
  });
}

function openSyncDb() {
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

async function getQueuedRequestsFromIdb() {
  try {
    const db = await openSyncDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function removeQueuedRequestFromIdb(id) {
  try {
    const db = await openSyncDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IDB delete errors
  }
}

async function flushQueuedRequests() {
  const items = await getQueuedRequestsFromIdb();
  if (items.length === 0) {
    await broadcastToClients({ type: 'PMB_SW_SYNC_RESULT', synced: 0, remaining: 0 });
    return;
  }

  let synced = 0;
  let remaining = items.length;

  for (const item of items) {
    try {
      const res = await fetchWithTimeout(
        new Request(item.url, {
          method: item.method || 'POST',
          headers: item.headers || { 'Content-Type': 'application/json' },
          body: item.body || undefined,
        }),
        8000
      );
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        await removeQueuedRequestFromIdb(item.id);
        synced += 1;
        remaining -= 1;
      }
    } catch {
      // Arrêt si le réseau coupe encore à Kinshasa
      break;
    }
  }

  await broadcastToClients({
    type: 'PMB_SW_SYNC_RESULT',
    synced,
    remaining,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 1. Navigations HTML : réseau avec délai max (4.5s) -> cache shell -> page de repli /offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetchWithTimeout(request, 4500)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          void broadcastToClients({
            type: 'PMB_SW_NETWORK_UNSTABLE',
            url: request.url,
          });
          const cachedPage =
            (await caches.match(request)) ||
            (await caches.match('/')) ||
            (await caches.match('/index.html'));
          if (cachedPage && navigator.onLine) {
            return cachedPage;
          }
          const offlineFallback = await caches.match(OFFLINE_FALLBACK_URL);
          return offlineFallback || cachedPage || Response.error();
        })
    );
    return;
  }

  // 2. Requêtes API GET : réseau prioritaire (timeout 5.5s) avec repli cache runtime
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetchWithTimeout(request, 5500)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          void broadcastToClients({
            type: 'PMB_SW_NETWORK_UNSTABLE',
            url: request.url,
          });
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({
              offline: true,
              error: 'Connexion instable ou hors ligne.',
            }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        })
    );
    return;
  }

  // 3. Ressources statiques & logos : Stale-While-Revalidate pour fluidité sur réseau lent
  if (
    url.origin === self.location.origin ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkPromise = fetchWithTimeout(request, 6000)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              const copy = networkResponse.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || networkPromise;
      })
    );
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag === SYNC_TAG) {
    event.waitUntil(flushQueuedRequests());
  }
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'PMB_TRIGGER_SYNC') {
    event.waitUntil(flushQueuedRequests());
  }
});
