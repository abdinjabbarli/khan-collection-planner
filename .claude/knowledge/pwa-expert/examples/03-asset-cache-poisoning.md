# Worked example: SPA fallback poisoning the asset cache (2026-12-14)

Status: **executed** by Pia (record condensed on 2026-12-15 from the evidence named below).

Design review before `sw.js` existed. Blocker: after a deploy, a missing hashed asset would get `index.html` with status 200 and be cached as JavaScript. Fix: `/assets/*` 404 rule in `netlify.toml` and a no-`text/html` check in `sw.js` (Decision #2). Her 2026-12-15 interview recommended the offline shell now in `public/sw.js`.
