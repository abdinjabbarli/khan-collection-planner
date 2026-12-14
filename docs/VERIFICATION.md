# Final-project verification — 2026-12-14

This file separates what has actually been verified from what still needs the live site. Update the "Live" section
only with evidence you observed (commit SHA, URL, screenshot, timestamp). Do not tick an item from a mock test.

## Verified locally on branch `claude/vigilant-ramanujan-02ntpf` (2026-12-14)

| Check | Result | Evidence type |
|---|---|---|
| `npm run typecheck` (app + functions) | pass | local |
| `npm test` | 12 files, 182 tests pass (134 pre-existing + 48 new) | local; Console tests use **fakes** |
| `npm run build` (includes `agents:check`) | pass | local |
| Migration `20261214000000_super_admin_and_agent_quota.sql` | applied twice to local PostgreSQL 16 with a stubbed `auth` schema: existing rows kept (role `user`); API-role self-promotion and role insert denied; profile edits still work; `is_super_admin()` false→true only after SQL-Editor promotion; `consume_agent_quota` refuses non-admins and anon, allows 6 proposals then refuses the 7th. Re-tested after the pre-merge review with the functions as SECURITY INVOKER: applied the earlier version, then the current one twice (data and the promoted role kept); `authenticated` has no BYPASSRLS and still gets correct results; users cannot insert others' rows, update timestamps or delete recent rows; old rows are removed on the next admin request | local DB, not Supabase |
| Console handler rules | 401/403 on all four endpoints, 503 when unconfigured, schema rejection, user binding, replay, concurrent approval, expiry, stale sha, role revoked at approval, target change, tampered record, delimiter escaping | unit tests with fakes |
| Production build in Chromium (`vite preview`) | all 7 routes render; SW installs and controls; caches contain only `/offline.html`, icons and hashed `/assets/*`; after a function call with `Authorization` and a `/?code=` navigation **no** private entry was cached; offline navigation shows "You are offline"; no console errors | local browser |
| Account page with public Supabase config | sign-in / create / forgot forms render; header shows Google + "Use email instead" | local browser (no network to Supabase) |
| Pre-merge reviews (Rafe: security, Tess: QA), run as the project's own agents | no blockers; findings resolved as listed in `architecture-discussions.md` | static review + local browser |

## Live checks performed by the user (2026-12-14)

Reported by the site owner after merging branch `claude/vigilant-ramanujan-02ntpf` (abdinjabbarli/khan-collection-planner#9)
and deploying. Performed by a person on the live site, not by Claude; recorded here as reported.

| Check | Observed result | Evidence |
|---|---|---|
| Supabase migration + promotion | final migration ran in the Supabase SQL Editor; the verification query returns exactly one `super_admin`, the owner's account | user report |
| Netlify variables | all six server variables saved; existing `VITE_SUPABASE_*` kept | user report (values not seen) |
| Live Anthropic chat | chat with Wren (`ux-designer`) in `/console` returned a relevant response | user report |
| Approval commit | an approved welcome-message proposal committed to `main` | commit `ed8f652` (message cites proposal `ec79df27-47db-4f49-8ccf-b61ba09cb6bd`; changes only `src/content/welcome.json`) |
| Netlify redeploy | the site redeployed and the updated welcome message appeared on the live homepage | user report |
| Signed-out visitor, incognito | `/console` showed only the sign-in gate; no agent chat or approval controls | user report |

What these show, and what they do not:
- The admin path works end to end: Supabase JWT check, `super_admin` re-check, quota, Anthropic, Netlify Blobs proposal
  storage and the GitHub contents API all succeeded for the super admin (the commit could not exist otherwise).
- The signed-out check shows the **UI gate** only. It is not proof of server-side authorization. The server-side refusals
  (401 without a token, 403 for a signed-in non-admin, replayed approval refused) are covered by unit tests with fakes
  and have **not** been checked against the live functions.

## Not verified yet

- A signed-in **non-admin** account calling the live functions (expect 403) and a signed-out direct call (expect 401).
- Replaying the same approval on the live site (expect 409 `already_used`).
- Status panel showing every dependency configured (not reported).
- Email sign-up / confirmation / sign-in / password recovery on the live site (depends on Supabase email settings
  and delivery — see `FINAL_SETUP.md` §2), including password change being limited to recovery links.
- Google sign-in, existing profiles and planner data after the deploy (code path unchanged; not reported).
- PWA install prompt and offline fallback on the deployed HTTPS origin.
- This session's network could not reach `timely-sunflower-ea28d3.netlify.app` (proxy refused the host), so Claude has
  observed none of the live checks directly.

## Known limitations (accepted today)

- Proposal records in Netlify Blobs are not cleaned up; a record left `approving` by a killed function stays unusable (fails closed).
- The service worker does not clear caches on sign-out (they hold only public static files).
- Rate limits are per user; there is one super admin by design.
