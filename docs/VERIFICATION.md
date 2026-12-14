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

## Not verified yet (needs external setup and the live site)

- Password change restricted to recovery links: implemented, no automated test (needs a recovery session).

- Supabase migration on the real project, super_admin promotion, and `/console` loading for that account.
- Email sign-up / confirmation / sign-in / recovery email delivery (depends on SMTP — see `FINAL_SETUP.md` §2).
- Google sign-in still working after deploy (code path unchanged; re-test once).
- Anthropic chat and proposal with the real key and billing.
- GitHub commit with the real fine-grained token; Netlify Blobs on the deployed site.
- PWA install prompt and offline fallback on the deployed HTTPS origin.
- This session's network could not reach `timely-sunflower-ea28d3.netlify.app` (proxy refused the host).

## Live evidence (fill in during the demo)

| Step | Observed result | Evidence |
|---|---|---|
| Non-admin account opens `/console` | | |
| Super admin opens `/console`, status panel all configured | | |
| Chat reply from an agent | | |
| Proposal diff shown for `src/content/welcome.json` | | |
| Approval commit | | commit SHA / URL |
| Netlify deploy finished; new welcome text on live home page | | deploy id, screenshot |
| Replaying the same approval is refused (409) | | |
| Installed PWA / offline page on live site | | |

## Known limitations (accepted today)

- Proposal records in Netlify Blobs are not cleaned up; a record left `approving` by a killed function stays unusable (fails closed).
- The service worker does not clear caches on sign-out (they hold only public static files).
- Rate limits are per user; there is one super admin by design.
