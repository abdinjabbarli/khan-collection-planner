# Final-project verification — 2026-12-14

One record of what has been checked, by whom, and what is still open. Three kinds of evidence are kept apart:
**automated/local** (run by Claude Code in this repository; mocks and local builds are not live evidence),
**user-performed on production** (done by the site owner on https://timely-sunflower-ea28d3.netlify.app/ and recorded as
reported), and **not yet checked**. Claude Code's network cannot reach the production site, so Claude has observed none of
the live checks directly.

Production at the time of writing: Netlify deploy `6b205422f05506a4b76ef54b`, built from `main@3eef8dc`
(Netlify API).

## Open security incident

Desktop Chrome shows a Safe Browsing warning; Search Console lists **Deceptive pages** with no sample URLs. **Unresolved.**
The owner entered review text, but **review submission is unconfirmed**. The site opens in desktop Firefox (protection
enabled) and in Chrome and Safari on the owner's phone, so the checks below were done in desktop Firefox. Full record:
`docs/SAFE_BROWSING_INCIDENT_2026-12-14.md`.

## 1. Automated and local checks (Claude Code)

| Check | Result | Evidence type |
|---|---|---|
| `npm run typecheck` (app + functions) | pass | local |
| `npm test` | 14 files, 185 tests pass | local; Console tests use **fakes** |
| `npm run build` (includes `agents:check`) | pass | local |
| Migration `20261214000000_super_admin_and_agent_quota.sql` on local PostgreSQL 16 with a stubbed `auth` schema | existing rows kept; API-role self-promotion and role insert denied; profile edits still work; `is_super_admin()` true only after SQL-Editor promotion; `consume_agent_quota` refuses non-admins and anon, allows 6 proposals then refuses the 7th; functions are SECURITY INVOKER and correct for a role without BYPASSRLS; upgrade from the earlier version keeps data and the promoted role | local DB, not Supabase |
| Console handler rules | 401/403 on all four endpoints, 503 when unconfigured, schema rejection, user binding, replay, concurrent approval, expiry, stale sha, role revoked at approval, target change, tampered record, delimiter escaping | unit tests with fakes |
| Production build in Chromium (`vite preview`) | all routes render; service worker caches only `/offline.html`, icons and hashed `/assets/*`; nothing private cached after an `Authorization` request or a `/?code=` navigation; offline navigation shows "You are offline" | local browser |
| Rebuild of the deployed commit `3eef8dc` | `/account` shows the KHAN Collection Planner headings, the "not a Google sign-in" notice and the credential host; footer has the non-affiliation line; verification meta tag present | local browser, not the live response |
| Pre-merge reviews (Rafe: security, Tess: QA), run as the project's own agents | no blockers; findings resolved (`architecture-discussions.md`) | static review + local browser |

## 2. User-performed checks on production (recorded as reported)

| Area | Check | Observed result (owner's report) |
|---|---|---|
| Setup | Supabase migration and promotion | migration ran in the SQL Editor; the verification query returns exactly one `super_admin`, the owner's account |
| Setup | Netlify variables | all six server variables saved; `VITE_SUPABASE_*` kept (values not seen by Claude) |
| Planner | Collections | created "Test Drop" and renamed it "Test Drop 2" |
| Planner | Products | added "KHAN Test Hoodie" and changed its status from Idea to Design |
| Planner | Persistence | the product and its Design status remained after a page reload |
| Planner | Filters | status filter: the hoodie appeared under Design and disappeared under Ready |
| Colour Studio | Palette | generated a palette (live call to The Color API) and saved it to "Test Drop 2" |
| Accounts | Google sign-in, profile, sign-out | profile updated and saved; the profile name and the collection remained after signing out and back in with Google in the same browser |
| Pages | How it works, Resources, Privacy | each opened correctly, with navigation back to the planner |
| Agent Console | Live Anthropic chat | Wren (`ux-designer`) returned a relevant response |
| Agent Console | Approval commit | an approved welcome-message proposal was committed to `main` as `ed8f652` (message cites proposal `ec79df27-47db-4f49-8ccf-b61ba09cb6bd`; changes only `src/content/welcome.json`; Claude confirmed the commit in git) |
| Agent Console | Deploy of the approved change | Netlify redeployed and the updated welcome message appeared on the homepage |
| Agent Console | Signed-out visitor (incognito) | `/console` showed only the sign-in gate, with no chat or approval controls |
| Agent Console | **Server-side authorization, non-admin** | signed in with a second, non-admin account in Firefox and opened `/console` with the Network panel open: `GET /.netlify/functions/agents` returned **HTTP 403** (owner has a screenshot) |
| Agent Console | **Replayed approval refused** | as super admin, `POST /.netlify/functions/agent-approve` returned 200 and created commit `752aa5d`; resending the same request with Firefox's **Resend** returned **HTTP 409**. The response body was not checked, so the specific error code is not recorded. Claude confirmed in git that `752aa5d` changes only `src/content/welcome.json` (proposal `0ae32608-1dd5-4431-b163-0f60cfdf9154`) and that no second Console commit followed it |
| Agent Console | Status panel (super admin) | showed sign-in/role checks, Anthropic and GitHub as configured, and Netlify Blobs as available (owner has a screenshot). This confirms the displayed configuration status, not the health of each service |
| PWA | Installation (iPhone, Safari) | added the production site to the Home Screen; opening the icon launched it in a standalone window without the browser address bar |
| PWA | Offline fallback (iPhone) | after loading online, turned off Wi-Fi and mobile data, fully closed the app and reopened it from the icon: the "You are offline" page appeared; internet access was then restored |
| Security | Search Console | ownership verified (HTML meta tag); Security issues: Deceptive pages, sample URLs N/A |
| Security | Netlify snippet injection | no configured snippets |

What these show, and what they do not:
- The super-admin path works end to end. The commit could not exist without the Supabase token check, the `super_admin`
  re-check, the quota, Anthropic, Netlify Blobs and the GitHub contents API all succeeding.
- The signed-out check shows only the **on-screen gate**. The non-admin check is server-side evidence: the live `agents`
  function refused a valid, signed-in non-admin with 403. The other three functions (`agent-chat`, `agent-propose`,
  `agent-approve`) use the same `requireSuperAdmin` check (unit-tested with fakes) but were not called live by a
  non-admin.
- The replay check shows the live approve function refusing a second use of the same request (409) with no second
  commit. Which 409 reason the server gave (already used, stale or target changed) was not read from the response.
- Planner data lives in that Firefox profile's localStorage, so these checks cover that browser only.
- The offline check shows the **offline fallback page** only. The planner is not usable offline: the service worker
  never caches page navigations, so without a connection the app shows "You are offline" instead of the planner.

## 3. Remaining essential checks (not yet reported, in desktop Firefox on production)

1. **Email account — unverified and currently blocked.** Email sign-up, confirmation, sign-in and password recovery
   have **not** been verified on production. Owner's Supabase dashboard findings (2026-12-14):
   - Custom SMTP: **not configured.** It was off; the owner toggled it on to look, found the fields empty with no
     credentials, and is leaving it off. Treat it as unconfigured.
   - The organisation Team page lists only the admin account.
   - The second test account (a Gmail address) already exists in Authentication > Users with Google as its provider,
     and is not an organisation member.

   With the built-in sender, mail goes only to organisation members (Supabase docs, fetched 2026-12-14), and the owner
   has decided not to grant organisation access for testing and not to use or change the admin account. So **no eligible
   test address exists under the current setup**: the missing confirmation email is explained by configuration, not
   shown to be an app defect. Earlier evidence: the admin mailbox received one Supabase "Reset your password" email
   (2026-12-14 20:18 UTC) from the built-in sender. That shows a recovery email was sent; the reset itself was not
   reported as completed.

   To unblock it later (owner's choice): configure custom SMTP with a real provider. Then sign up with an address that
   has no existing account, confirm it, sign in, sign out, reset the password from the emailed link in the same browser,
   and sign in with the new password.

Optional, not essential: product edit/delete, collection delete, demo data. These erase data, so leave them out unless
needed for the presentation.

## Known limitations (accepted)

- Proposal records in Netlify Blobs are not cleaned up; a record left `approving` by a killed function stays unusable
  (fails closed).
- The service worker does not clear caches on sign-out (they hold only public static files).
- Rate limits are per user; there is one super admin by design.
- Planner data is per browser (localStorage); it is not synced.
