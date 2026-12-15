# KHAN Collection Planner — project guide for Claude Code

Vite + React 18 + TypeScript SPA on Netlify. Supabase Auth (Google + email/password) with a `profiles` table.
Planner data (collections, products, palettes) lives only in the browser's localStorage. Colour Studio calls The Color API.
A super-admin-only Agent Console runs on Netlify Functions (Anthropic chat, GitHub commit of one JSON file after approval).
Installable PWA: public planner pages open offline from a precached build shell; other pages show an offline page.

## Commands
- `npm run dev` / `npm run build` / `npm test` / `npm run typecheck`
- `npm run agents:bundle` after editing `.claude/agents/*` or `.claude/knowledge/*` (the build fails via `agents:check` otherwise)

## Layout
- `src/domain/` planner logic (pure, tested) · `src/components/` planner UI · `src/styles/` CSS (see `src/styles/CONVENTIONS.md`)
- `src/auth/` Supabase auth context and profile · `src/pages/` account, reset-password, how-it-works, resources
- `src/console/` Agent Console UI · `src/content/welcome.json` + `welcomeSchema.ts` (the only Console-editable file and its schema)
- `netlify/functions/` thin entry points · `netlify/server/` handlers (injected deps), gate, GitHub, Anthropic, proposal store
- `public/` manifest, `sw.js`, `offline.html`, icons · `supabase/migrations/` SQL run by a person in the SQL Editor
- `.claude/agents/` 14 project agents (with `skills:` lists) · `.claude/knowledge/<agent>/` `README.md` + `docs/notes.md` + `examples/` (illustrative or executed) · `.claude/skills/` shared skills
- `docs/` setup (`FINAL_SETUP.md`), research, agent roster (`agent-brains.md`), architecture discussions, verification

## Rules (non-negotiable)
- Never request, print, log or commit secrets. Server secrets are Netlify Functions variables; only `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` reach the browser.
- Every privileged function request: validate the JWT with Supabase, re-check `super_admin`, charge the server-side quota.
- The Console may change only `src/content/welcome.json`, via `validateWelcome`. Approval authority is the server-stored proposal.
- The service worker never caches navigation responses, `/.netlify/*`, requests with `Authorization`, non-GET or cross-origin requests.
  Offline, only the public build shell (precached at install) answers `/`, `/how-it-works`, `/resources`, `/privacy` without a query.
- Do not change Google sign-in, profiles RLS or existing planner behaviour without tests. Migrations are additive and idempotent.
- Do not run migrations, change auth provider settings or merge to `main` without the owner.
- Be honest: mock/unit tests are not live verification; label new docs with their date; never present new docs as past work.

## Agents
Start with `orchestrator` (Mira) for multi-area work. Roster, models and personalities: `docs/agent-brains.md`.
