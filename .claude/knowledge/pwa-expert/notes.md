Sources checked 2026-12-14 by Otto (agent-builder run).

# Pia (pwa-expert) — notes

- Offline fallback pattern: pre-cache `offline.html` at install (`cache: "reload"`), enable navigation preload on activate, and for `request.mode === "navigate"` use preload -> network -> cached offline page only in `catch`. [fetched] https://web.dev/articles/offline-fallback-page
- A 4xx/5xx HTTP response does NOT trigger the catch — only network errors do. [fetched] https://web.dev/articles/offline-fallback-page
- Requests the fetch handler does not `respondWith` are handled by the browser as if no service worker were involved. [fetched] https://web.dev/articles/offline-fallback-page
- Add `private` (or avoid caching) for user-personalized responses, especially after login; otherwise shared caches can leak personal data. [fetched] https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- Manifest is linked with `<link rel="manifest">`; `name`, `background_color`, `icons` drive the splash screen; `.webmanifest` should be served as `application/manifest+json`. [fetched] https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
