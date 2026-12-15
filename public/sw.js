/* KHAN Collection Planner service worker (hand-written, no Workbox).
 * Rules (Pia's review 2026-12-14; offline shell from the retrospective reviews of Pia, Ines and Rafe, 2026-12-15):
 *  - Never touch non-GET, cross-origin (Supabase, Google, The Color API), /.netlify/* or /api/* requests,
 *    or any request carrying an Authorization header: those always go to the network and are never cached.
 *  - Navigations are network-first and their responses are NEVER written to a cache, so auth callbacks with
 *    ?code= and private pages never land in Cache Storage.
 *  - On a network ERROR (not an HTTP error), a navigation to a public planner path with no query string
 *    (SHELL_PATHS) is answered with the app shell that was precached at install; every other navigation
 *    (/account, /reset-password, /console, any URL with a query, unknown paths) gets /offline.html.
 *  - The shell is the public build output only: '/' (index.html, fetched once at install without user data)
 *    and the build's hashed /assets/* files. The build stamps SHELL_ASSETS and BUILD_ID (vite.config.ts);
 *    each deploy gets a new shell cache and the old one is deleted on activate.
 *  - Runtime-cached /assets/* files are cache-first, never stored if the response is HTML.
 */
const BUILD_ID = 'dev'; // replaced at build time
const SHELL_ASSETS = []; // replaced at build time with the build's /assets/* URLs
const SHELL_CACHE = `khan-shell-${BUILD_ID}`;
const ASSET_CACHE = 'khan-assets';
const MAX_ASSETS = 60;
const SHELL_HTML = '/';
const PRECACHE = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png'];
const SHELL_PATHS = ['/', '/how-it-works', '/resources', '/privacy'];

/** True only for navigations that may be answered from the cached public shell when offline. */
function shellAllowed(url) {
  if (url.origin !== self.location.origin || url.search !== '') return false;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  return SHELL_PATHS.includes(path);
}

/** A response is storable only if it is a plain, successful, same-origin, non-redirected, cacheable response. */
function storable(res) {
  const cc = res.headers.get('cache-control') || '';
  return (
    res.ok &&
    res.status === 200 &&
    res.type === 'basic' &&
    !res.redirected &&
    !res.headers.has('set-cookie') &&
    !/no-store|private/i.test(cc)
  );
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll(PRECACHE);
  if (BUILD_ID === 'dev') return; // unstamped (dev) worker: fallback page only
  for (const path of [SHELL_HTML, ...SHELL_ASSETS]) {
    const res = await fetch(new Request(path, { cache: 'reload', credentials: 'omit' }));
    const html = (res.headers.get('content-type') || '').includes('text/html');
    if (!storable(res) || (path !== SHELL_HTML && html)) throw new Error(`shell precache failed for ${path}`); // install fails; old worker stays
    await cache.put(path, res);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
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

async function offlineResponse(url) {
  const shell = await caches.open(SHELL_CACHE);
  if (shellAllowed(url)) {
    const cached = await shell.match(SHELL_HTML);
    // Rebuild the response so it is never treated as a redirect; keep the original headers (CSP included).
    if (cached) return new Response(await cached.blob(), { status: 200, headers: cached.headers });
  }
  return (await shell.match('/offline.html')) || Response.error();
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
          return preloaded || (await fetch(request)); // network-first; never cached
        } catch {
          return offlineResponse(url);
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        const pinned = await caches.match(request, { cacheName: SHELL_CACHE });
        if (pinned) return pinned;
        const cache = await caches.open(ASSET_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        const type = res.headers.get('content-type') || '';
        if (storable(res) && !type.includes('text/html')) {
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
