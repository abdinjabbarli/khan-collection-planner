# Architecture discussions — 2026-12-14

Recorded today. Four specialist reviews were run as separate, read-only subagent sessions, each loaded with its own
agent definition and knowledge folder (Ines, Kofi and Rafe reviewed the committed Agent Console server code at commit
`cad3f22`; Pia reviewed the PWA design *before* it was written). The orchestrator (main session) then decided on each
finding. Review texts below are the subagents' reports, condensed by the orchestrator with findings and file:line evidence unchanged. None of
the reviewers ran live integrations; their checks are static.

Questions on the table: module boundaries and coupling; where pending proposals live without a service-role key;
external API contracts, bounds and costs; attack paths on the approval flow; what the service worker may cache.

## Decisions

| # | Finding (who) | Decision | Where |
|---|---|---|---|
| 1 | Missing manifest link and theme colour; manifest `id`, icon purposes (Pia, blocker) | Applied | `index.html`, `public/manifest.webmanifest` |
| 2 | SPA fallback could poison the asset cache with HTML (Pia, blocker) | Applied: `/assets/*` 404 redirect + SW refuses `text/html` | `netlify.toml`, `public/sw.js` |
| 3 | Headers for `sw.js`, manifest, assets (Pia) | Applied | `netlify.toml` |
| 4 | Separate, capped runtime asset cache (Pia) | Applied (`khan-assets`, max 60) | `public/sw.js` |
| 5 | Bypass any request with `Authorization` (Pia, Rafe) | Applied | `public/sw.js` |
| 6 | Thinking counts against `max_tokens`; 600/1,024 too low (Kofi) | Applied: 2,000 / 2,048 | `netlify/server/limits.ts` |
| 7 | 422 from GitHub is not always "stale"; 403 may be a rate limit; JSON parse outside try (Kofi, Rafe) | Applied | `netlify/server/github.ts` |
| 8 | Refusal category and fallback logging (Kofi) | Applied (category returned; fallback logged without content) | `netlify/server/llm.ts` |
| 9 | Commit can land although the call failed; audit says `failed` (Ines, Rafe) | Applied: re-read and record `committed` if the file matches; test added | `netlify/server/handlers.ts` |
| 10 | Prompt delimiters breakable by knowledge text (Rafe) | Applied: `escapeTags`; test added | `netlify/server/handlers.ts` |
| 11 | Invisible characters / bare domains pass validation (Rafe) | Applied: NFC, `\p{Cf}`, soft hyphen, `www.`, domain-like tokens; tests added | `src/content/welcomeSchema.ts` |
| 12 | Missing-config names leaked before authentication (Rafe) | Applied: generic 503 before auth | `netlify/server/gate.ts` |
| 13 | Two quota paths (Ines) | Applied: single `chargeQuota` | `netlify/server/gate.ts` |
| 14 | Deploy previews receive secrets; token scope wider than code (Rafe) | Documented as required setup (Production-only secrets, Contents-only token, no Workflows) | `docs/FINAL_SETUP.md` |
| 15 | Approval commits to the production branch (Ines) | Kept `GITHUB_BRANCH=main` deliberately so the approved change is visible on the live site; the Console can only touch `welcome.json`, which cannot break `agents:check`. Run `npm run build` before the demo | `docs/FINAL_SETUP.md` |
| 16 | Proposal records never cleaned up; stuck `approving` (Ines, Rafe) | Deferred (fails closed); noted as known limitation | `docs/VERIFICATION.md` |
| 17 | Clear SW caches on sign-out (Rafe) | Deferred: caches hold only public static files | — |

## Ines — software architect
Read-only review; nothing tested live. Ran only `node scripts/build-agent-bundle.mjs --check` (read-only): "agent bundle up to date (14 agents)".

Agreed:
- Boundaries are right: `src/content/welcomeSchema.ts` has no imports and is shared by both sides; the server typecheck covers only `netlify` and `src/content` (tsconfig.server.json:16); no `src/` file imports `netlify/server`.
- Handlers take dependencies as inputs (handlers.ts:25-33); function files are one line (netlify/functions/*.ts:5) — a boring, testable seam.
- The gate is login-method-agnostic: caller's own token + publishable key (gate.ts:20-28); email and Google behave the same; no service-role key.
- The only contact with the planner is the shared `profiles` table; the migration is backward compatible (column grants re-applied without `role`, plus a trigger, migration:24-49). No coupling to Colour Studio.
- Blobs over a Supabase table is sound: `onlyIfNew` on create, `onlyIfMatch` claim, strong reads (proposals.ts:33,36,40,45). A table would mean another migration and more RLS for no gain. The in-memory store has the same CAS semantics, so the tests mean something (proposals.ts:55-78).
- Committing the generated bundle and checking it in the build is good: functions get exactly the repo's agent prompts, and the bundle is reviewable in diffs.

Findings:
1. [should] Biggest demo risk: approval commits straight to `GITHUB_BRANCH` (deps.ts:25-26, handlers.ts:255). If that is production, every approval triggers a production build (`agents:check`, two `tsc`, `vite`; package.json:8); an un-rebundled `.claude/` edit would fail that build in front of the audience. Also no `src/` file imported `welcome.json` yet, so a commit would show no visible change. Smallest fix: a dedicated demo branch with branch deploys (config only), and run `npm run agents:check` before the demo.
2. [should] Approval can be recorded `failed` although GitHub committed: 8 s GitHub timeout (github.ts:28, limits.ts:12); if it times out after GitHub wrote, the record is marked `failed` (handlers.ts:265) while the commit exists. Fails safe (next approval is `stale`) but the audit trail is wrong. Fix: in the catch, re-read the live file and compare with the proposed text.
3. [nit] A crash between claim and final write leaves the proposal `approving` (handlers.ts:246-261). Acceptable (fails closed); document it.
4. [nit] Two ways to charge quota: `requireSuperAdmin(…, kind)` (gate.ts:57) is unused; handlers call `chargeQuota`. Pick one.
5. [nit] Three Supabase round trips per request (getUser, is_super_admin, quota re-checks role, migration:108): good defence in depth, fits the 60 s limit (22 s model + 8 s GitHub, limits.ts:11-12).
6. [nit] Proposal blobs are never cleaned up; expiry is enforced only on read (handlers.ts:230). Add cleanup later.

## Kofi — API integrator
Static checks only, against installed `@anthropic-ai/sdk` 1.20.0 types and his notes; no live API calls.

Findings:
1. [should] limits.ts:9 `proposeMaxTokens: 600` (llm.ts:65): Opus/Sonnet/Haiku 5.5 always think and thinking tokens count against `max_tokens`; even at effort `low`, 600 can run out before the JSON is written (llm.ts:71 `truncated`). Same for chat at 1,024 (llm.ts:53). Fix: propose ≈2,000, chat ≈2,048; the JSON itself is ~120 tokens, so the extra cost is small.
2. [should] llm.ts:27/29 timeout + fallback: with `fallbacks: 'default'` a refusal re-runs on the fallback model in the same call, roughly doubling latency; 22 s may cut it off as 504. Fix: keep 22 s but word the 504 to mention a possible fallback, and log `usage.iterations` entries of type `fallback_message`. Budgets: propose 8 s GitHub + 22 s ≈ 30 s, approve 8 + 8 s; both inside 60 s (he did not check Netlify's actual limit).
3. [nit] llm.ts:44 refusal: 422 is right but `stop_details.category` is discarded; pass the category (never the request body).
4. [should] github.ts:50 maps 422 to "stale": GitHub also returns 422 for validation problems (bad committer, missing branch), so "regenerate" would loop. Map only 409 to `stale`; 422 -> `github_rejected` with status. handlers.ts:250 already re-checks sha before the PUT.
5. [nit] github.ts:37/52: 403 can be a rate limit (`x-ratelimit-remaining: 0` / `retry-after`); check those first and return 429.
6. [nit] github.ts:39/54: `res.json()` outside the try; a timeout during body read escapes as a 500. Move parsing into a try.

Agreed: model IDs correct; haiku correctly skips fallbacks; `'default'`, `betas`, `output_config.effort/format` type-check against `BetaFallbacksParam` / `BetaMessageCreateParams`. Nothing these models reject is sent (no temperature, thinking budget, forced tool_choice or prefill). Typed SDK errors mapped most-specific-first (`APIConnectionTimeoutError` before `APIError`). `WELCOME_JSON_SCHEMA` meets structured-output rules (`additionalProperties: false`, full `required`; length limits in descriptions; `validateWelcome` still runs server-side). GitHub: GET `?ref=`, newline-stripped base64 decode, PUT with `sha` + `branch`, Accept / `X-GitHub-Api-Version: 2022-11-28` / User-Agent headers, `AbortSignal.timeout`; sha checked twice before writing.

Cost/latency: worst-case chat ≈ 24.5 K chars ≈ 6–8 K input tokens -> Opus ≈ $0.05, Sonnet ≈ $0.026, Haiku < $0.002 per chat; with today's knowledge sizes expect ≈ 4 K tokens.

## Rafe — security engineer
Read-only review; nothing tested live. Driving question: what if the browser, the model or the repo lies? The approval core holds; no blockers.

Findings:
1. [should] Prompt delimiters can be broken (handlers.ts:72-78): instructions/knowledge go into `<instructions>`/`<knowledge>` raw; knowledge comes from fetched web pages, so a literal `</knowledge>` ends the data block early. Fix: escape closing tags or use nonce delimiters. Mitigated today by the JSON schema, `validateWelcome` and human approval.
2. [should] Hidden characters and bare domains pass the validator (welcomeSchema.ts:27-35): bidi overrides, zero-width (`\p{Cf}`), soft hyphen, `www.evil.example`. Fix: NFC-normalise, `u` flag, reject `\p{Cf}`, U+00AD and domain-like tokens; show invisibles in the diff.
3. [should] Deploy previews get the secrets (deps.ts:11-29): any branch deploy/preview runs its own function code with `AGENT_GITHUB_TOKEN`, `ANTHROPIC_API_KEY` and the site-wide Blobs store. Fix: scope both secrets to Functions + Production context, mark secret, require approval before fork PRs get sensitive variables.
4. [should] The GitHub token can do more than the code does (github.ts:16-25): Contents-write could change `netlify/functions` or `netlify.toml` (code execution on next deploy); nothing checks token scope. Fix: fine-grained, one repo, Contents read/write + Metadata read only, no Workflows, ≤30-day expiry; path-restricting push ruleset if the plan allows.
5. [nit] Commit outcome mis-recorded: timeout after GitHub committed -> `failed` (handlers.ts:263-267); any 422 -> `stale` (github.ts:50). Fix: re-read and compare on timeout/5xx; handle 422 separately.
6. [nit] Signed-out callers learn config details (gate.ts:53): missing env var names are listed before authentication. Fix: generic 503; keep names for verified admins in `handleAgents`.
7. [nit] Proposal records never expire (proposals.ts:32-51); an `approving` record from a killed function stays blocked (fails safe). Fix: delete terminal/old records; mark stale `approving` as `failed`.
8. [nit] Approved change not visible yet (App.tsx:22-29): welcome text hard-coded; import the JSON and render as React text only.

Requirements for /console and the SW: fresh token from `getSession()` per call, sent only as `Authorization: Bearer` to same-origin `/.netlify/functions/*`, never in URLs/logs/SW. Approve sends only `{proposalId, proposedHash, confirm:true}`; the displayed diff comes from the server. Render chat, diffs and errors as plain text (no `dangerouslySetInnerHTML`, no unsanitised markdown). SW must never cache `/.netlify/functions/*`, Authorization requests, non-GET, or the Supabase origin; clear caches on sign-out; `no-cache` for `sw.js` and `index.html`. CSP needs no change ('self' covers functions, SW via worker-src fallback, manifest); never add Anthropic/GitHub hosts to `connect-src`; register the SW from a file, not inline.

Verified correct: `getUser()` + `is_super_admin` on every request, quota RPC also refuses non-admins incl. at approval; self-promotion blocked by column grants + guard trigger + RLS; approval only from the stored proposal (same user else 404, expiry, repo/branch/path, hash, stored text re-validated, ETag compare-and-swap, sha checked before writing and by GitHub); fixed path constant and regex-checked repo/branch (no traversal); server-fixed quota with per-user lock, fails closed; no upstream error echo; `no-store` + `nosniff`; browser gets only Supabase URL + publishable key; no CORS + bearer header = no CSRF exposure.

## Pia — PWA expert
Careful-about-caches stance: anything personal, authenticated or API is network-only. The design mostly respects that: Supabase/Google/thecolorapi are cross-origin (untouched), `/.netlify/` untouched, navigations never cached so `?code=` callbacks and tokens can't land in Cache Storage. Read: `netlify.toml`, `index.html`, `src/main.tsx`, `src/auth/*`, `tokens.css`. No `public/` folder exists yet.

Findings:
1. [blocker] Installability: `index.html` has no `<link rel="manifest" href="/manifest.webmanifest">`, so the manifest is never discovered. Add it, plus `<meta name="theme-color" content="#6d1a2c">` and an `apple-touch-icon`. Manifest: add `"id": "/"`, list the 192/512 PNGs as `"purpose": "any"` with the maskable 512 as a separate entry; `theme_color` #6d1a2c, `background_color` #f6f0e4.
2. [blocker] SPA fallback can poison `/assets/*`: after a deploy, an old hashed file that no longer exists hits `/* -> /index.html 200`; that response is ok and basic, so cache-first would store HTML under a `.js` URL forever. Fix both: `netlify.toml` `[[redirects]] from="/assets/*" to="/404.html" status=404` before the catch-all, and in `sw.js` only store when Content-Type is not `text/html`.
3. [should] netlify.toml headers: `/sw.js` Cache-Control: no-cache; `/manifest.webmanifest` Content-Type: application/manifest+json; `/assets/*` Cache-Control: public, max-age=31536000, immutable. `Service-Worker-Allowed` not needed (scope `/`). CSP already OK (worker-src falls back to script-src 'self', manifest-src to default-src 'self') as long as cross-origin requests are never respondWith'd.
4. [should] Old assets accumulate: runtime-cached assets in `khan-v1` never change name across deploys; use a separate `khan-assets` cache and cap/trim it on activate.
5. [should] Defence in depth: also skip any request that carries an `Authorization` header regardless of path. Supabase error params come back in the `#hash`, which the SW never sees.
6. [nit] Register from `src/pwa.ts` (her agreed boundary), imported by `main.tsx`, keep `import.meta.env.PROD`, register after `load`.

Agreed: no Workbox, versioned cache name + delete old caches on activate, navigation preload; network-first navigations with `/offline.html` only on network error (4xx/5xx from functions still surface as real errors); no update-prompt UI for now; `offline.html` with no inline script and its wording; offline page rather than caching `index.html` for v1 (stale index could reference uncached hashed assets and touches the auth flow). v2 option: cache `/` only without a query, precache the build's asset list, bump version per build.

## Pre-merge review — 2026-12-14 (later the same day)

Run as the project's own named agents (`security-engineer`, `qa-engineer`), now loaded by Claude Code, against
`main...e83fd9c`. Both read-only. Summaries below; decisions by the orchestrator.

**Tess (QA):** no blockers. agents:check, typecheck, 180 tests and build pass; all seven routes at 360 and 1280 px:
one h1, no skipped headings, no unlabelled controls, no horizontal overflow, no console errors, visible focus; planner
home intact. Nit: one Tab stop lands on `body` on `/account` and `/privacy` (cause not confirmed). Did not exercise the
service worker or anything live.

**Rafe (security):** no blockers; confirmed fixes #1–#13 above are present in code. New findings and decisions:

| Finding | Decision |
|---|---|
| [should] Any signed-in session could set a password without re-authentication (ResetPasswordPage / `updatePassword`) — a hijacked admin session could become a permanent password login | Applied: password can only be set after a recovery link (event or URL + stored `/recovery` verifier); otherwise the page sends a reset email. Setup now requires Supabase "Secure password change" |
| [should] Privacy text said logs are deleted after two days, but deletion happens on the next request; proposal retention unstated | Applied: wording now matches behaviour |
| [should] `force row level security` + SECURITY DEFINER could fail if the owner lacks BYPASSRLS | Applied, more strongly: both functions are now SECURITY INVOKER with row-level policies (no reliance on BYPASSRLS; `profiles` also has FORCE RLS). Re-tested locally as non-bypassing roles |
| [nit] C1 controls and Hangul filler characters passed validation | Applied (`\p{Cc}`, U+115F/1160/3164/FFA0), tests added. Domain-list completeness accepted as a limitation (React escapes output) |
| [nit] `commitUrl` used as `href` unvalidated | Applied on server and client (`https://github.com/` only) |
| [nit] Recovered commit still returned an error | Applied: returns 200 `committed` with `recovered: true` |
| [nit] SW asset cap only enforced on activate | Applied: trimmed after each put |
| [nit] Password minimum only in browser | Setup: set minimum length 8 in Supabase |
| Tess's Tab-to-`body` nit | Not changed: expected end of tab order on short pages |

## Retrospective interviews — 2026-12-15

Ines, Kofi, Rafe and Pia were interviewed after the build, run by name as project agents, in parallel and read-only.
These are retrospective reviews, not pre-build interviews. Full answers: `docs/agent-interviews-2026-12-15.md`.
Decisions by the orchestrator (main session):

| # | Finding (who) | Decision | Where |
|---|---|---|---|
| R1 | The planner's data is local, yet it cannot open offline; cache the public app shell (Pia, Ines, Rafe) | Applied. Navigations stay network-first and are never cached. At install the worker precaches `/` and the build's hashed assets, stamped by the build with a per-build `BUILD_ID`. Offline, only `/`, `/how-it-works`, `/resources` and `/privacy` without a query get the shell; `/account`, `/reset-password`, `/console`, any query (`?code=`) and unknown paths get `/offline.html`. Redirected, `no-store`/`private`, `Set-Cookie` and HTML-as-asset responses are refused. 13 mock tests and a local Chromium check; not yet checked on a phone | `public/sw.js`, `vite.config.ts`, `src/sw.test.ts` |
| R2 | Clear caches on sign-out once a shell is cached (Rafe) | Not applied: the shell holds only public build files (no profile, token or planner data), and clearing it would remove offline use. Decision #17 stays deferred, with this reason | — |
| R3 | `Permissions-Policy` missing [should]; `Cross-Origin-Opener-Policy` [nit] (Rafe) | Applied. Sign-in uses full-page redirects, not popups | `netlify.toml` |
| R4 | HSTS and explicit `no-cache` on `index.html` [nits] (Rafe) | Not changed. Netlify's live headers were not inspected (the site is unreachable from this session); the owner can check them in the browser's Network panel | — |
| R5 | Netlify function time limit asserted only in prose (Kofi) | Owner action: confirm the synchronous function timeout in the Netlify dashboard | `docs/FINAL_REQUIREMENTS_CHECKLIST.md` |
| R6 | GitHub token scope and expiry unconfirmed; a 7-day token created 2026-12-14 would expire about 2026-12-21 (Rafe) | Owner action: confirm the repository, the Contents-only permission and the expiry before the presentation | same |
| R7 | `proposedHash` proves only that the client echoed the server's proposal, not that a person read the diff (Rafe) | Accepted. Damage is bounded by `validateWelcome`, the single path, the quota and the review checkbox | — |
| R8 | A recovered commit has an empty `commitSha` in the audit record (Ines) | Deferred (audit detail only; fails safe) | — |
| R9 | Biggest risk is planner data loss: one browser, no export (Ines) | Recorded as a recommendation (export/import JSON). Not built: it would be a new feature | — |
| R10 | The Colour Studio example suggested a fallback palette; the code does not substitute one (Kofi) | Kept the code. The example now has an accuracy note | `.claude/knowledge/api-integrator/examples/01-*` |
