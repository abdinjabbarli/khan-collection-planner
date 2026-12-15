# Specialist interviews — retrospective, 2026-12-15

**What these are.** On 2026-12-15 the four specialists the guide names for architecture discussions were interviewed
**after the system was built**. They are **retrospective reviews**, not pre-build interviews. The pre-build and
mid-build discussions are the earlier reviews in `docs/architecture-discussions.md` (2026-12-14; Pia's was before the
service worker existed, the other three reviewed committed code).

**How they ran.** The main session invoked each project agent **by name** (`software-architect`, `api-integrator`,
`security-engineer`, `pwa-expert`) as a Claude Code subagent. Claude Code loaded each definition from
`.claude/agents/`. The four ran **in parallel**, in the background, read-only, against the branch at `e98a1c6` plus the
uncommitted skills and executed-record edits made earlier that day. Each read its own knowledge folder in the layout
before the 2026-12-15 restructure (`notes.md`, `example.md`). The same six-question set was sent to each, adapted to the
role (questions are in each section). None could reach the live site. None made network calls to Anthropic, GitHub or
Supabase.

**Editing.** Pia's answers are reproduced as returned. Kofi's, Ines's and Rafe's are lightly condensed by the main
session: list formatting was merged, and wording was unchanged in substance. Code `file:line` references are kept as
the agents gave them and were not all re-checked. Rafe cited several `docs/VERIFICATION.md` line numbers that did not
exist in that 168-line file; those were replaced by section names. Decisions taken on the findings are in
`docs/architecture-discussions.md` § Retrospective interviews.

# Ines (software-architect) — retrospective interview, 2026-12-15

All of this comes from reading the repository at HEAD `e98a1c6`; I edited nothing and ran nothing besides read-only `cat`, `grep` and `git show`. I could not reach the live site. Anything about live behaviour is quoted from `docs/VERIFICATION.md`, not checked by me.

**Q1. Module boundaries as built today; most and least confident seam.**
- **SPA:** routes picked by exact path in `src/routes.ts`; `src/main.tsx:16-33` renders one page per route.
- **Planner data:** pure domain code kept in localStorage (`src/domain/storage.ts:8-15`).
- **Supabase:** auth and `profiles`. Functions call it with the caller's own token and the publishable key (`netlify/server/gate.ts:20-24`); no service-role key anywhere.
- **Netlify Functions:** one-line function files call handlers with injected `Deps` (`netlify/functions/agent-approve.ts:5`, `netlify/server/handlers.ts:25-33`, `netlify/server/deps.ts`).
- **Netlify Blobs:** the approval record, strong consistency, `onlyIfNew` on create and `onlyIfMatch` compare-and-swap (`netlify/server/proposals.ts:33-46`).
- **GitHub:** the only place a change lands, restricted to `src/content/welcome.json`.

Most confident: the shared contract `src/content/welcomeSchema.ts`, run before a proposal is stored and again at approval (`handlers.ts:173`, `244-246`), and again in the SPA at render with a safe fallback (`src/App.tsx:15-16`); pure and unit-tested. Least confident: the GitHub seam. Its real authority is the token's scope, which the code never checks; scope is only documented (`docs/FINAL_SETUP.md` step 4). A broader token could change `netlify/` or `netlify.toml`, which would run on the next deploy. Minor: `ConsolePage` is imported statically into the main bundle (`src/main.tsx:8`); no authority, but every visitor downloads the Console code.

**Q2. 2026-12-14 findings #1-#6.**
- **#1 Commits straight to production branch.** Demo-branch recommendation not adopted; risk accepted on purpose (Decision #15). The "no visible change" half is fixed: `welcome.json` is imported and rendered as plain text (`src/App.tsx:10,15-16,29-30`). Build-risk half still open but small; `git show --stat 752aa5d` shows only `src/content/welcome.json`.
- **#2 `failed` although GitHub committed.** Applied: catch re-reads and records `committed` with `recovered: true` (`handlers.ts:266-275`); test at `handlers.test.ts:279-290` (in-memory store only). Leftover: a recovered record has an empty `commitSha`/`commitUrl`.
- **#3 Stuck `approving`.** Deferred, documented as fail-closed (`docs/VERIFICATION.md:165-166`).
- **#4 Two quota paths.** Applied: `chargeQuota` is the only path (`gate.ts:52-65`).
- **#5 Three Supabase round trips.** A note, unchanged by design (`gate.ts:26-33`; migration line 130).
- **#6 Proposal records never cleaned up.** Deferred; expiry enforced only on read (`handlers.ts:233`); accepted limitation.

**Q3. Committing straight to `main`: right for a student project? What for a real team?**
For a single-owner student project, yes, with conditions: the blast radius is one schema-validated JSON file; each approval needs a super-admin token, a server-stored proposal, a matching hash and a matching `sha` (`handlers.ts:228-261`); the demo needs the change visible on the live site; a protected branch makes the commit fail cleanly. For a real team: open a pull request from a bot branch instead of pushing to `main`; CI, a deploy preview and a second reviewer before merge; a GitHub ruleset restricting the paths the bot may touch; a GitHub App installation token instead of a personal access token.

**Q4. Planner in localStorage, accounts in Supabase: coherent? Main user risk?**
Coherent as a deliberate privacy boundary, stated in the UI (`StorageNotice.tsx:5`, `DataScopeNotice.tsx:20`, `HowItWorksPage.tsx:10`, `PrivacyPage.tsx:48`). The risk: signing in looks like "my data follows me", and it does not. Silent, permanent loss on clearing site data, private mode, iOS storage eviction or switching device. No export or import; `DataPanel` offers only demo data and reset (`DataPanel.tsx:50,117-129`); nothing calls `navigator.storage.persist()`.

**Q5. Cache the app shell for offline use? Constraints.**
Yes; a planner whose data is local but cannot open offline is an odd half-state. Constraints: never cache navigation responses (precache `/` explicitly at install; network-first; shell only on a network error); only `/` and static pages fall back to the shell, while `/reset-password`, `/console`, `/account` and any URL with `?code=`, `?error=` or a token get `/offline.html`; keep the bypass rules exactly (`public/sw.js:33-41`); a failed token refresh offline must not sign the user out; precache `index.html` and its hashed assets as one versioned set and exempt them from the 60-entry trim; keep the `/assets/*` 404 rule, the no-`text/html` asset check and `no-cache` on `sw.js`; test it (unit/mock only, then a live phone check).

**Q6. Biggest remaining architectural risk; smallest change.**
User data loss: one copy in one browser's localStorage, no export, no sync, no persistence request. Smallest change: "Export JSON" / "Import JSON" in `DataPanel`, import through the existing validator `parseAppData` (`src/domain/storage.ts:36`) after a confirm dialog, plus a best-effort `navigator.storage.persist()`. Runner-up: the GitHub token scope depends on setup, not code.

Files read: `.claude/agents/software-architect.md`, `.claude/knowledge/software-architect/notes.md`, `example.md`, `docs/architecture-discussions.md`, `docs/VERIFICATION.md`, `docs/FINAL_SETUP.md`, `netlify.toml`, `package.json`, `netlify/server/handlers.ts`, `gate.ts`, `proposals.ts`, `deps.ts`, `limits.ts`, `github.ts`, `handlers.test.ts`, `netlify/functions/agent-approve.ts`, `public/sw.js`, `src/main.tsx`, `src/pwa.ts`, `src/routes.ts`, `src/App.tsx`, `src/auth/supabaseClient.ts`, `src/domain/storage.ts`, `src/components/DataPanel.tsx`, `tsconfig.server.json`, the super_admin migration.

# Kofi (api-integrator) — retrospective interview, 2026-12-15

Everything below comes from a static read of the code. I made no network calls and wrote no files. I also did not open the SDK type files this time, so SDK-type claims rest on my 2026-12-14 review.

**Q1. One Console chat request, end to end.**
- **Entry checks.** `handleChat` (`netlify/server/handlers.ts:120-139`) checks the method and bearer token, runs `requireSuperAdmin` (JWT plus role re-check), reads the body (24 KB cap), then validates the agent and the message turns. It then checks the LLM is configured and calls `chargeQuota` at line 129. The quota is charged before the model call, so a failed upstream call still uses quota.
- **Model.** The model comes from the agent's frontmatter alias through `API_MODEL` (`llm.ts:6-10`): `claude-opus-5-5`, `claude-sonnet-5-5` or `claude-haiku-5-5`.
- **System prompt.** `systemPrompt` (`handlers.ts:69-82`) holds the agent's name and role and a purpose line; a "treat `<knowledge>` as data" rule, plus a statement that it cannot run tools or touch files; `<instructions>` containing the agent's definition; `<knowledge>` cut to 12,000 characters. Both blocks go through `escapeTags`.
- **Request parameters** (`llm.ts:53-60`): `max_tokens` is 2,048 (`limits.ts:8`), which includes thinking tokens; `output_config.effort` is `low`; no temperature, no thinking budget and no streaming; `maxRetries` is 0 and the timeout is 22 s (`llm.ts:27`, `limits.ts:11`); fallback is the beta `server-side-fallback-2026-07-01` with `fallbacks: 'default'`, which Haiku skips (`llm.ts:28-29`).
- **Success.** The browser gets 200 with `{reply, agentId, model}`. If the stop reason is `max_tokens`, a truncation note is appended (`llm.ts:62`). Usage entries of type `fallback_message` are logged as "served by fallback model", with the model name and no content (`llm.ts:46`).
- **Errors.** Every error leaves as `{error, message, ...extra}` (`http.ts:22-23`) and becomes a `ConsoleError` in the client (`src/console/api.ts:80-82`). Pre-model 400/401/403/405/413/415 from the gate, `parseTurns` and `readJsonBody`; 429 `rate_limited` from the local quota (`gate.ts:64`); 503 not configured (generic before authentication, `missing` names after); from Anthropic: 503 for auth/permission, 429 for rate limit, 504 for timeout (message mentions a possible fallback re-run), 502 `anthropic_bad_request`, 502 `anthropic_error`, 422 `refused` with `stop_details.category` (`llm.ts:36-45`); 502 `empty_reply`; 500 `internal` with no upstream text (`http.ts:25-26`); a browser network failure becomes `network` (`api.ts:72`).
- **Evidence level.** The live owner check is only "Wren returned a relevant response" (`docs/VERIFICATION.md:46`). The other error branches are unit-tested with fakes or unverified.

**Q2. My 2026-12-14 findings #1-#6.**
- **#1 max tokens.** Applied: chat 2,048, propose 2,000 (`limits.ts:8-9`).
- **#2 timeout and fallback.** Partly applied: 22 s kept, 504 reworded (`llm.ts:39`), fallback log added (`llm.ts:46`). A refusal re-run can still hit the 22 s limit; accepted, not fixed. Netlify's 60 s function limit is not confirmed: `netlify.toml` sets no function timeout and only `docs/FINAL_SETUP.md:66` states it.
- **#3 refusal category.** Applied (`llm.ts:44-45`).
- **#4 422 mapped to stale.** Applied: only 409 maps to `stale`; 422 maps to `github_rejected` (`github.ts:62-63`).
- **#5 403 as rate limit.** Applied: `isRateLimited` (`github.ts:17-18`) is checked before the generic 401/403 branch on GET (line 48) and PUT (line 64) and returns 429.
- **#6 JSON parse outside try.** Applied via `readJson` (`github.ts:20-26`).
- All six are in code; no live evidence for any of them.

**Q3. GitHub contents API.**
- **Path.** Not taken from the browser. Approve accepts only `{proposalId, proposedHash, confirm}` (`handlers.ts:219-224`), requires `proposal.path === WELCOME_CONTENT_PATH` (line 234), and calls `getFile`/`putFile` with that constant (lines 253, 259); `github.ts` runs `encPath` on it. The stored text is re-validated by `validateWelcome` and re-serialised (lines 244-246).
- **Sha.** The live sha is compared with `originalSha` (line 254); the PUT sends `sha: originalSha` and `branch`, so GitHub enforces it again (`github.ts:60`).
- **409** → `stale`; the proposal is stored as `stale` (`handlers.ts:268`) and must be re-proposed. **422** → 502 `github_rejected`, proposal `failed` (`github.ts:63`). **403/429 rate limit** → 429 `github_rate_limited` (`github.ts:64`); 401 or plain 403 → 502 `github_denied` (line 65); the proposal ends `failed`. **Timeout** → `AbortSignal.timeout(8000)` gives 502 `github_unreachable` (`github.ts:39-41`); the handler re-reads the file and, if it equals the proposed text, records `committed` and returns 200 with `recovered: true` and an empty `commitSha` (`handlers.ts:269-275`).
- **Evidence level.** Live: the two real commits and the replay returning 409 (reason code not read, `VERIFICATION.md:51`). The 409/422/403/timeout paths are unit-tested only; I did not read the test files this session.

**Q4. The Color API in Colour Studio.**
- One browser GET, 10 s timeout, no retry (`src/domain/colorApi.ts:7, 80-102`); never substitutes a palette on failure (line 79). This differs from my `example.md`, which suggested a local fallback palette; the code is stricter and, I think, better.
- Failure modes: invalid HEX/mode caught before the request; non-2xx → "returned an error (HTTP n)" plus the API's message capped at 300 characters (line 111); non-JSON or not exactly five valid named colours → `invalid-response`; `timeout`; `network` (network, CORS or blocker); `aborted` (silent).
- Display: `ColourStudio.tsx:203-215` shows a `role="alert"` box ("Timed out.", "Unexpected response." or "Palette not generated."), repeats the message, says "No palette was created." and offers Retry. Abort sets no error (line 69).
- Live: a successful palette was reported by the owner (`VERIFICATION.md:43`). Failure paths: unit-tested only.

**Q5. Live versus mock.** All live evidence is owner-reported on production in desktop Firefox; Claude observed none directly, except that the commits exist in git.
- Live: Colour Studio palette; Wren chat; commits `ed8f652` and `752aa5d` touching only `welcome.json` (through Supabase auth, role check, quota, Blobs and the GitHub PUT); replayed approval 409; non-admin 403 on `agents`.
- Mock/unit only: every Anthropic error class, refusal, truncation and the fallback beta (live acceptance of the beta not confirmed; nothing records a fallback happening); GitHub 409/422/403/timeout and "recovered"; all Color API failure paths; `agent-chat`, `agent-propose`, `agent-approve` called by a non-admin.
- Static only: the 60 s Netlify limit.

**Q6. One remaining API risk and the smallest fix.**
The time budget is asserted, not configured or tested: propose ≈ 8 s GitHub + 22 s model + Supabase round trips; approve 8 s read + 8 s PUT + up to 8 s recovery re-read. The 60 s limit appears only in prose (`docs/FINAL_SETUP.md:66`), and a platform kill would return no JSON error. Quota is charged before the model call (`handlers.ts:129, 154`), so these failures still cost quota. Smallest fix: confirm the actual function timeout in the Netlify dashboard and record it in `VERIFICATION.md`.

Files read: `.claude/agents/api-integrator.md`, `.claude/knowledge/api-integrator/notes.md`, `example.md`, `docs/architecture-discussions.md`, `docs/VERIFICATION.md`, `netlify/server/llm.ts`, `github.ts`, `limits.ts`, `handlers.ts`, `http.ts`, `gate.ts` (grep), `src/domain/colorApi.ts`, `src/components/ColourStudio.tsx` (partial), `src/console/api.ts` (partial), `src/console/ConsolePage.tsx` (grep), `netlify.toml` (grep), `docs/FINAL_SETUP.md` (grep). SDK type files not opened.

# Rafe (security-engineer) — retrospective interview, 2026-12-15

All of this is a read-only static review. I did not call the live site, Supabase, GitHub or Netlify. Each answer labels its evidence as **Live** (reported by the owner and recorded in `docs/VERIFICATION.md`), **Unit/local** (fakes, local PostgreSQL or a local Chromium build) or **Static** (my reading of the code).

**Q1. Every check a privileged function request passes through, in order.**
Each function file is a one-line wrapper around a handler (e.g. `netlify/functions/agent-approve.ts:5`).
1. **HTTP method:** `requireMethod` (`netlify/server/http.ts:29`; called at `handlers.ts:87,122,144,216`).
2. **Bearer token format:** `^Bearer [A-Za-z0-9._-]{20,4096}$` (`http.ts:50-54`).
3. **Configuration:** generic 503 naming no variables before authentication (`gate.ts:53`).
4. **Identity:** Supabase Auth validates the token server-side with `auth.getUser(token)`; the JWT is not just decoded (`gate.ts:26-29`, 401 at `gate.ts:55`).
5. **Role:** `super_admin` re-checked through the `is_super_admin()` RPC, run as the caller under RLS (`gate.ts:30-34,56`; migration `:54-68`).
6. **Body:** `application/json`, within the byte limit (declared and actual), a JSON object (`http.ts:33-48`); approve capped at 2,000 bytes (`handlers.ts:219`).
7. **Request fields:** agent id, turns or instruction (`handlers.ts:126-127,148-151`); for approve `confirm === true`, a UUID proposal id and a 64-hex fingerprint (`handlers.ts:222-224`).
8. **Integration availability:** 503 if not configured (`handlers.ts:128,153,225`).
9. **Quota:** `consume_agent_quota` re-checks `super_admin`, takes a per-user advisory lock and enforces server-fixed limits of 20, 6 and 6 per 10 minutes and 150 per day (`gate.ts:35-42,61-65`; migration `:112-162`).
10. **Approve only:** the proposal record, a compare-and-swap claim, then the GitHub sha checks (Q3).

Every response carries `Cache-Control: no-store, private` and `nosniff` (`http.ts:12-16`); unexpected errors are not echoed (`http.ts:22-27`). No service-role key anywhere: every database call uses the caller's own token (`gate.ts:20-24`).

**Q2. Live evidence that server-side authorization works; what is unit-test-only.**
Live: a signed-in non-admin called `GET /.netlify/functions/agents` and got **HTTP 403** — the only live negative authorization test. The super-admin path worked end to end (commits `ed8f652`, `752aa5d`). The signed-out `/console` check shows only the on-screen gate; it is not server-side evidence.
Unit/local only: 401/403/503 on `agent-chat`, `agent-propose` and `agent-approve` (`handlers.test.ts:80-92`); role revoked between propose and approve (`handlers.test.ts:235`); quota exhaustion (`handlers.test.ts:128`); self-promotion blocked by column grants and the trigger (local PostgreSQL 16 with a stubbed `auth` schema, not Supabase). Not confirmed: whether the owner applied "Secure password change" and minimum length.

**Q3. Approval safety: replay, stale proposals, tampered diffs, path escape.**
Static, with unit tests:
- **Authority.** The browser sends only `{proposalId, proposedHash, confirm}`; content, repo, branch, path and sha come from the Blobs record (`handlers.ts:220-237`), bound to the proposing user (404 otherwise, `:229`), expiring after 15 minutes (`:233`, `limits.ts:13`), and must still match the server target (`:234-235`).
- **Tampering.** Approve recomputes the stored text's SHA-256, re-runs `validateWelcome`, and requires canonical form (`:236-246`).
- **Replay and races.** `status !== 'pending'` → 409 (`:232`); an ETag compare-and-swap claim (`:249`, `proposals.ts:44-47`) lets only one concurrent approval through.
- **Stale files.** The sha is re-read before the write (`:253-255`) and GitHub enforces `sha` on the PUT; a GitHub 409 becomes `stale` (`github.ts:62`). Failed or stale records are never reclaimable (`:266-276`).
- **Path escape.** The path is the constant `WELCOME_CONTENT_PATH` (`welcomeSchema.ts:5`); repo and branch come from server configuration and are regex-checked, `..` rejected for branches (`config.ts:20-21`); path segments URL-encoded (`github.ts:44`).
Live: replay only — 200, then **409**, no second commit; the response body was not read.
Residual risks: **[low/medium]** `proposedHash` is returned to the browser by propose (`handlers.ts:203`), so it proves the client echoed the server's proposal, not that a person looked at the diff; XSS or a malicious extension in the admin's session could chain propose and approve (damage limited to welcome text that passes `validateWelcome`, and to the quota). **[low]** The Blobs store is site-wide (`proposals.ts:33`), so deploy previews share it. **[low]** A function dying mid-approval leaves the record `approving` (fails closed, documented).

**Q4. Least privilege: documented versus confirmed.**
Documented (`docs/FINAL_SETUP.md`): fine-grained GitHub token, one repo, Contents read/write only, no Workflows/Administration/Actions, 7-day expiry; the two Netlify secrets marked secret, Functions scope where the plan allows, Production context only, never `VITE_`; no Supabase service-role key.
Confirmed by the owner: only that all six variables are saved and the `VITE_SUPABASE_*` pair kept, and that the status panel shows GitHub and Anthropic as configured — presence, not correct scope.
Not confirmed: the token's actual repository list, permissions or expiry (if created 2026-12-14 with 7 days, it expires around 2026-12-21, which matters if a demo falls after that); Production-only scoping.
Static: the browser bundle reads only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; Netlify's secret scan reported 0 matches.
**[should]** Nothing in code limits what the token can do; Contents write could change `netlify/functions` or `netlify.toml`. The owner should confirm the token's settings; a path-restricting push ruleset would add a second control if the plan allows.

**Q5. The open Chrome "Deceptive pages" warning: remaining plausible causes and closing evidence.**
The site is **not** shown to be clean. Owner-reported facts: Search Console lists Deceptive pages with no samples; desktop Chrome still warns after PR #11; review submission unconfirmed; no confirmation email found.
- **(a) Review never submitted or still pending** — alone would explain persistence after the fix. Close with: the Security issues page showing "review requested" or its outcome, or Google's confirmation email.
- **(b) H1/H5: sign-in pages read as impersonation** (email/password form, Google mark, "KHAN" on `*.netlify.app`). The wording fix is live only according to a local rebuild. Close with: URL Inspection's rendered HTML of `/account` and `/reset-password`, and the review outcome.
- **(c) H2: content served that is not in git.** Snippet injection cleared; build hooks, team members/audit log, domains still unreported; older production deploy permalinks (`6b204b812a0dc8ae3cf3eebb`, `6b20525011181870071f21f8`) still serve the old wording and their public reachability is unknown. Close with: the dashboard results, a private-window check of those permalinks, and a live fetch of production HTML compared with the local build's hashed asset names.
- **(d) H3: emails linking to the site** (recovery/confirmation links; one recovery link used from somewhere other than desktop Firefox). Close with: the non-secret Auth log fields listed in `VERIFICATION.md` §3.
- **(e) H4: compromised dependency.** Audit found 0 vulnerabilities but `npm audit signatures` could not run. Close with: a successful signature check.
- **(f) A desktop-Chrome-only verdict** (local cache, client-side phishing detection or Enhanced Protection). Close with: the Google Transparency Report site status, and desktop Chrome in a fresh profile.

**Q6. `public/sw.js` and `netlify.toml` headers; what an app-shell cache must never cache.**
Present: `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, CSP with `frame-ancestors 'none'`, `form-action 'self'`, `object-src 'none'` and a narrow `connect-src`.
Missing (static; live headers not inspected): **[should]** `Permissions-Policy` (e.g. `camera=(), microphone=(), geolocation=(), payment=(), usb=()`); **[nit]** `Strict-Transport-Security` (`.app` is HSTS-preloaded and Netlify may add it; confirm on the live response); **[nit]** `Cross-Origin-Opener-Policy: same-origin` (sign-in uses a full-page redirect, so safe); **[nit]** no explicit `Cache-Control: no-cache` on `/index.html`. `style-src 'unsafe-inline'` remains, accepted for colour swatches.
`sw.js` as it stands is sound for its scope (bypass rules, network-only navigations with `/offline.html` fallback, only non-HTML `/assets/*` cached with a cap; caches not cleared on sign-out — acceptable while caches hold only public files).
If extended to cache the public app shell, it must never cache: any navigation response keyed by its real URL, especially with a query or fragment (`?code=`, `token_hash`, `error=`) — fetch a single canonical shell without credentials at install instead; `/.netlify/*`, `/api/*`, any request with `Authorization`, any non-GET; anything cross-origin (Supabase incl. `/auth/v1/*`, Google, `*.googleusercontent.com`, The Color API); responses that are redirected, opaque, non-200, `no-store`/`private`, or carry `Set-Cookie`; HTML under `/assets/*`. The shell must be versioned per build with old shells deleted on activate, must never contain user data, profiles or tokens, and the recovery and OAuth callbacks must still reach the network. Once a shell is cached, clearing caches on sign-out should be implemented rather than deferred.

Files read: `.claude/agents/security-engineer.md`, `.claude/knowledge/security-engineer/notes.md`, `example.md`, `docs/architecture-discussions.md`, `docs/VERIFICATION.md`, `docs/SAFE_BROWSING_INCIDENT_2026-12-14.md`, `docs/FINAL_SETUP.md` (token and variables), `netlify/server/gate.ts`, `handlers.ts`, `handlers.test.ts` (test names), `proposals.ts`, `github.ts`, `http.ts`, `deps.ts`, `config.ts`, `limits.ts`, `diff.ts`, `netlify/functions/agent-approve.ts`, `src/content/welcomeSchema.ts`, both migrations (relevant lines), `public/sw.js`, `netlify.toml`, `index.html`, `src/auth/config.ts` and `src/pwa.ts` (grep).

# Pia (pwa-expert) — retrospective interview, 2026-12-15

Static reading of today's code unless marked "owner-reported". I edited nothing and ran nothing live.

**Q1. Is the app installable as built?**
Yes, by static reading. The requirements and where each is met:
- **Manifest link:** `index.html:9`.
- **Name and identity:** `name`, `short_name` and `id` at `public/manifest.webmanifest:2-4`.
- **Start URL and scope:** `start_url` and `scope` at `manifest.webmanifest:6-7`.
- **Display mode:** `display: standalone` at `manifest.webmanifest:8`.
- **Icons:** 192 and 512 `any`, plus a separate 512 `maskable`, at `manifest.webmanifest:11-15`. All three PNGs exist in `public/icons/`.
- **Theme colour and iOS icon:** `index.html:8` and `index.html:11`.
- **Service worker with a fetch handler:** registered in `src/pwa.ts:5` with scope `/`, production only. The handler is at `public/sw.js:43`.
- **HTTPS:** supplied by Netlify. This is an assumption, not something I checked.
- **Manifest content type:** `netlify.toml:34-37`.

Owner-reported live evidence: on an iPhone in Safari, Add to Home Screen opened the app standalone with no address bar (`docs/VERIFICATION.md:53`). Chromium or Android install prompts and the Lighthouse installability audit have not been run.

**Q2. Findings #1-#6 from 2026-12-14**
All six are applied in today's code. None is deferred or open. The only related item that was deferred is Decision #17, clearing caches on sign-out (`docs/architecture-discussions.md:32`).
1. **Manifest link, theme colour, `id`, icon purposes:** applied (`index.html:8-11`, `manifest.webmanifest:3,11-15`).
2. **SPA fallback poisoning the asset cache:** applied twice. `netlify.toml:9-12` returns a 404 for `/assets/*`, and `sw.js:70` refuses to store `text/html`.
3. **Headers for `sw.js`, manifest and assets:** applied (`netlify.toml:29-42`).
4. **Separate, capped asset cache:** applied (`sw.js:11-12,23-26,71-73`). The cap trims in `cache.keys()` order, which is insertion order and so is oldest-first. That is good enough but not a true LRU.
5. **Bypass on `Authorization`:** applied (`sw.js:39`).
6. **Register from `src/pwa.ts`:** applied (`pwa.ts:3-5`, `main.tsx:13,36`). It is PROD-only and registers after `load`.

All six are static reading only. I have not seen the deployed headers or a 404 on a stale `/assets/*` URL live.

**Q3. Is "offline page only" appropriate? A minimal design to open the planner offline**
It is a defensible v1 choice, but it is a gap for this app. Planner data is in localStorage, and the owner-reported iPhone check showed only the fallback page (`VERIFICATION.md:54,68-69`). My 2026-12-14 review explicitly deferred a shell cache to "v2" (`architecture-discussions.md:96`). I recommend doing it now.

Minimal design:
- **Build-time precache list.**
  - Do not parse `index.html` at install. It misses dynamic-import chunks.
  - Add a small Vite plugin, or enable `build.manifest`, that writes the emitted `/assets/*` file names. It should also stamp `dist/sw.js` with two things: a `PRECACHE` array and a `BUILD_ID` (a hash of that list).
  - `public/sw.js` is copied verbatim today, so this needs a change to `vite.config.ts`. That file is outside my boundary and needs the orchestrator.
- **What to precache.**
  - `/offline.html`, both icons, `/index.html`, and every stamped `/assets/*` file. Fetch them with `cache: 'reload'`, so install never stores a stale HTTP-cached copy.
  - Store `/index.html` as a static file fetched by the installer. It is not a user navigation response.
  - Install fails atomically if any file is missing, so the old worker stays in charge.
- **Answered from the shell when the network fails** (`navigate`, GET, same origin, empty `url.search`):
  - `/`, `/how-it-works`, `/resources`, `/privacy`.
  - Match on the exact path, ignoring a trailing slash, like `routeFor` (`src/routes.ts`). Do not use the catch-all, because unknown paths also map to home.
- **Must still get `/offline.html`:**
  - `/account`, `/reset-password` and `/console`. They need Supabase or the functions, and the `/console` gate is server-checked.
  - Any URL with a query string, such as `?code=`, recovery or error callbacks. The SW never sees `#hash`, so also reject `access_token` and `error` in the search string.
  - Anything else that is not allow-listed.
- **Stay network-first.** The `fetch` call stays first, and the shell is used only in `catch`. HTTP 4xx and 5xx responses surface as real errors, as in `sw.js:52-55` and the web.dev note (`notes.md:6`). Offline-first for the shell would risk a stale `index.html` pointing at purged hashed assets.
- **Never write navigation responses to a cache.** This keeps `CLAUDE.md`'s "never caches navigations" rule and keeps `?code=` and tokens out of Cache Storage. The only HTML stored is the install-time copy of `/index.html` and `/offline.html`.
- **Asset cache.** Keep the existing guards (`sw.js:70`). The precached assets must be pinned to the build, so they do not fall out of the 60-entry cap.
- **Tests and docs.** Add a unit test for the path-allowlist function and update `CLAUDE.md`'s rule text.

**Q4. What happens to supabase-js if the shell opens offline?**
The planner route mounts `<AuthProvider><App/></AuthProvider>` (`main.tsx:31`). The module-level `createClient` runs with `persistSession` and `autoRefreshToken` (`supabaseClient.ts:57-65`). The session itself is read from localStorage, so it needs no network. The risks are limited, and I have not tested any of this offline:
- **Token refresh.** It fails on a network error. supabase-js retries and keeps the stored session for transient network failures, rather than signing the user out. A 4xx from Supabase would clear it, and offline you never get a response at all. I am not certain of the exact retry behaviour in this supabase-js version, so it needs a test.
- **Profile fetch.** It fails offline, so the UI must degrade to guest or cached state without wiping anything.
- **Query strings.** The shell is never served for a URL with `?code=`, so `detectSessionInUrl` and the PKCE exchange (`supabaseClient.ts:33,63`) never run against the shell. That is the main safeguard for sign-in. `callbackContext` also only reads the URL and localStorage.
- **Two things to check.** Nothing may call `signOut` on a refresh error. The code verifier in localStorage must survive.

Verify by testing with a stored session and the network off.

**Q5. How should the cache version be bumped?**
Today `VERSION = 'v1'` (`sw.js:9`) is edited by hand, and a missed bump is the stale-shell risk. Instead, derive it from the build: stamp `BUILD_ID` into `sw.js` from the hash of the precache list plus the `index.html` hash. This follows from Q3, since the shell now changes on every deploy. Details:
- `SHELL_CACHE = khan-shell-${BUILD_ID}`.
- The activate step already deletes any cache that is not the current shell cache or `khan-assets` (`sw.js:22-23`).
- A changed `sw.js` byte triggers an update. `sw.js` is served `no-cache` (`netlify.toml:29-32`), and `skipWaiting` plus `clients.claim` already exist (`sw.js:16,28`).
- Open tabs keep running the old JS until they reload. That is acceptable because navigation is network-first.
- Until the stamping exists, a manual bump is required whenever the precached files change. That is the rule in my definition.

**Q6. What needs a real device and what Playwright can cover?**
Real device only:
- iOS Add to Home Screen and the standalone display.
- The splash screen and the apple-touch-icon.
- Offline after fully closing and reopening the app, since iOS handles SW lifecycle and storage eviction its own way.
- Real airplane-mode behaviour and Google sign-in inside the standalone window.
- Android's install prompt and the maskable icon rendering.

The owner has done the first and third on iPhone (`VERIFICATION.md:53-54`).

Chromium with Playwright against `vite preview` or production (PROD build, since registration is PROD-only):
- SW registration, activation and the precache contents.
- `context.setOffline(true)` plus navigations: the allow-listed paths give the shell, and `/account`, `/reset-password`, `/console` and `/?code=x` give `/offline.html`.
- No HTML or `?code=` entries in Cache Storage after browsing.
- A 404 on a stale `/assets/*` URL, and a version bump that deletes old caches.
- Manifest and installability via CDP (`Page.getInstallabilityErrors`).
- That `/.netlify/*`, Supabase and `Authorization` requests are never answered by the SW.
- A planner reload offline that shows the data persisted in localStorage.

Playwright is not a proof of iOS behaviour. Label any such results as mock or local verification, not live.

Files read: `.claude/agents/pwa-expert.md`, `.claude/knowledge/pwa-expert/notes.md`, `.claude/knowledge/pwa-expert/example.md`, `docs/architecture-discussions.md`, `docs/VERIFICATION.md` (§2), `public/sw.js`, `public/manifest.webmanifest`, `public/offline.html`, `index.html`, `src/pwa.ts`, `src/main.tsx`, `src/auth/supabaseClient.ts`, `netlify.toml`, `src/routes.ts`, and the listing of `public/icons/`. `vite.config.ts` was only grepped.

