/* KHAN Collection Planner service worker (hand-written, no Workbox).
 * Rules (Pia's review, 2026-12-14):
 *  - Never touch non-GET, cross-origin (Supabase, Google, The Color API), /.netlify/* or /api/* requests,
 *    or any request carrying an Authorization header: those always go to the network and are never cached.
 *  - Navigations are network-only (never cached, so auth callbacks with ?code= and private pages never
 *    land in Cache Storage); on a network ERROR they fall back to the precached /offline.html.
 *  - Only same-origin, hashed /assets/* files are cached (cache-first), and never if the response is HTML.
 */
const VERSION = 'v1';
const SHELL_CACHE = `khan-shell-${VERSION}`;
const ASSET_CACHE = 'khan-assets';
const MAX_ASSETS = 60;
const PRECACHE = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k)));
      const assets = await caches.open(ASSET_CACHE);
      const entries = await assets.keys();
      await Promise.all(entries.slice(0, Math.max(0, entries.length - MAX_ASSETS)).map((r) => assets.delete(r)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

function bypass(request, url) {
  return (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/.netlify/') ||
    url.pathname.startsWith('/api/') ||
    request.headers.has('authorization')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (bypass(request, url)) return; // browser handles it normally; nothing is cached

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse;
          return preloaded || (await fetch(request));
        } catch {
          return (await caches.match('/offline.html', { cacheName: SHELL_CACHE })) || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        const type = res.headers.get('content-type') || '';
        if (res.ok && res.type === 'basic' && !type.includes('text/html')) {
          await cache.put(request, res.clone());
          const entries = await cache.keys();
          await Promise.all(entries.slice(0, Math.max(0, entries.length - MAX_ASSETS)).map((r) => cache.delete(r)));
        }
        return res;
      })(),
    );
  }
  // Everything else: default network behaviour.
});
