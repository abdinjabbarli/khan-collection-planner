---
name: verify-khan
description: Run the KHAN planner's full local verification (agent bundle check, typecheck for app and functions, unit tests, production build) and report results honestly, separating local/mock evidence from live evidence.
---
# Verify KHAN

1. `npm run agents:check` — fails if `.claude/agents` or `.claude/knowledge` changed without `npm run agents:bundle`.
2. `npm run typecheck` — app (`tsconfig.json`) and functions (`tsconfig.server.json`).
3. `npm test` — Vitest. Function tests in `netlify/server/handlers.test.ts` use FAKE Supabase/Anthropic/GitHub/Blobs.
4. `npm run build`.
5. Optional browser check: `npx vite preview` then Playwright (Chromium is preinstalled; do not run `playwright install`).

Report format: one line per step with pass/fail and counts. Then a separate "Not verified" list: anything that needs the
live site, real Supabase, Anthropic, GitHub or Netlify Blobs. Never describe a mock test as proof of a live integration.
