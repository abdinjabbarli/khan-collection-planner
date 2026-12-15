# Worked example (illustrative, written 2026-12-14)

Caching rules for the KHAN service worker:

| Request | Strategy | Why |
|---|---|---|
| navigation (`mode: "navigate"`) | preload -> network -> `offline.html` on network error | web.dev pattern |
| `/.netlify/functions/*` | not intercepted (network-only) | authenticated, per-user, must reflect live approval state |
| `*.supabase.co` (auth, REST) | not intercepted | tokens + personalized data must never sit in Cache Storage |
| `www.thecolorapi.com` | not intercepted (or network-first, no auth) | third-party; app has own fallback palette |
| hashed `/assets/*` from Vite | cache-first | immutable filenames |

```js
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/.netlify/functions/")) return; // browser handles it
  if (url.hostname.endsWith(".supabase.co")) return;
  if (event.request.mode === "navigate") event.respondWith(navigateWithFallback(event));
});
```

Check: a 500 from a function must surface as an error in the UI, not as the offline page
(the catch only fires on network failure).

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built worker is stricter and, since 2026-12-15, has an offline shell: it also bypasses `/api/*`, any request with `Authorization` and every cross-origin request; public planner paths fall back to a precached app shell offline, while other navigations get `/offline.html` (`public/sw.js`). Colour Studio has no fallback palette.
