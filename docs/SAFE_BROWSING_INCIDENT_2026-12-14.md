# Release blocker: Chrome "Dangerous site" warning — investigation, 2026-12-14

Status: **open.** Google's classification is confirmed (below); the specific trigger is not. Nothing here claims the
site is clean or that Google's detection was a false positive. Feature work stays paused until the review is resolved.

Written by Claude Code in this session from the repository, a local build of the deployed commit and Netlify's deploy
record. This session's network cannot reach `timely-sunflower-ea28d3.netlify.app`, so **no response from the live site
was inspected**; the owner reported the warning.

## Update — Search Console result (reported by the owner, 2026-12-14)

- Ownership of the URL-prefix property `https://timely-sunflower-ea28d3.netlify.app/` verified with the HTML meta tag
  (commit `b3e64b9`, merged in `73efd9a`).
- Security issues report: **Deceptive pages**, sample URLs **N/A**. Google's help says a missing sample list "does not
  mean that no pages are affected", so every public route was reviewed.
- Production deploy now `6b20525011181870071f21f8` from `73efd9a` (Netlify API): same file set as the branch, 2 redirect
  rules, 4 header rules, 4 functions, no edge functions, no build plugins, Forms off, secret scan 0 matches. Netlify
  reports non-production deploys require team SSO login.

"Deceptive pages" is Google's social-engineering category (content that tricks visitors into revealing confidential
information or impersonates someone). With no malware, injected script or redirect found, the most plausible remaining
explanation is how the new sign-in pages read to a visitor (H1), possibly combined with H5 below. This is still a
hypothesis.

### Route review of `73efd9a` (source + local production build in Chromium, 2026-12-14)

| Route | Password field | Redirect | Requests | Notes |
|---|---|---|---|---|
| `/` | none | none | own origin only | header "Continue with Google" button (real Supabase → Google OAuth) |
| `/account` | 1 (+ email) | none | own origin until submit; submit only to the Supabase project | see findings 3–4 |
| `/reset-password` | none unless opened from a valid reset link (then new + confirm) | none | own origin | with no link: explains and points to `/account` |
| `/privacy`, `/how-it-works`, `/resources` | none | none | own origin | Resources has plain links to official docs |
| `/console` | none | none | own origin | signed-out: sign-in gate only |
| unknown paths | none | none | own origin | SPA shows the planner home (200) |

No route starts a download (none observed; no `download` attribute, blob URL or attachment response in the code), and
no page navigates to another site except the user-initiated Google sign-in.

### Further findings from the route review (confirmed in the code)

3. **Google-password ambiguity on `/account`** (deployed in `73efd9a`): the "continue with Google" link sat directly above
   fields labelled only "Email" and "Password". A visitor could read the form as a Google sign-in.
4. **Short brand in sign-in headings** (deployed in `73efd9a`, introduced by the first fix): "Sign in to KHAN" on a
   free-hosting subdomain does not say what KHAN is, and can be confused with other well-known organisations named Khan.
   Nothing on the site stated what the project is.

### Hypothesis added

- **H5:** the name "KHAN" on a login page on `*.netlify.app` resembles a well-known brand (for example Khan Academy)
  closely enough for automated impersonation detection. Not confirmed; Google gave no sample URL.

### Second fix (this branch, not yet deployed)

- Headings and tab titles use the full name: "Sign in to KHAN Collection Planner", "Create a KHAN Collection Planner
  account", "Reset your KHAN Collection Planner password", "Set a new KHAN Collection Planner password".
- `/account` says the form is for a KHAN Collection Planner account, is **not** a Google sign-in, and that a Google
  password must never be entered there; "continue with Google" is described as opening Google's own page. The password
  label reads "KHAN Collection Planner password"; sign-up and reset hints say not to reuse a Google or email password.
- Every page footer states: "KHAN Collection Planner is a student final project for planning collections for KHAN, a
  streetwear brand concept. It is not affiliated with Khan Academy or any other organisation named Khan."
- No rename, no domain move, nothing hidden from crawlers, no change to the real Google OAuth button.

### Checks that need the owner's Netlify dashboard (not visible to this session)

1. **Snippet injection** — **done by the owner, 2026-12-14:** Netlify > Developer settings > Snippet injection shows no
   configured snippets (only "Add snippet"). User-performed dashboard check; not observed by Claude.
2. Deploys: older **production deploy permalinks** (`<deploy-id>--timely-sunflower-ea28d3.netlify.app`) stay reachable and
   serve the earlier sign-in pages. Check whether they are publicly reachable; consider deleting old deploys after the
   fix is live.
3. Team > Members and the team **audit log**: no unknown members or changes today.
4. Domain management: no unexpected custom domain or domain alias.
5. Build & deploy > Deploy notifications / build hooks: none you did not create.
6. Edge functions / Forms / Identity: confirm none enabled (the API shows none in the deploy).

## What was examined (first pass)

| Area | Method | Result |
|---|---|---|
| Deployed version | Netlify API: production deploy `6b204b812a0dc8ae3cf3eebb` | built from commit `ed8f652` on `main`, published 2026-12-14 20:03 UTC; 2 redirect rules, 4 header rules, 4 functions, **no edge functions, no build plugins, Netlify Forms off**; Netlify secret scan: 0 matches |
| Git history of `main` | `git log` | after 2026-11-17 only this project's commits (`eb21cb7`…`0dd61e4`), the owner's merge of PR #9 and the Console commit `ed8f652` (changes only `src/content/welcome.json`, plain text, no links) |
| Built output of `ed8f652` | clean worktree, `npm ci --ignore-scripts`, `npm run build`, grep | `index.html` loads one same-origin script and stylesheet; **no third-party script, iframe, `<form action>`, `eval`, `document.write` or obfuscated code** in our code. External hosts: our Supabase project, The Color API, and plain `<a>` links to documentation (Resources page). `offline.html` and `404.html` have no scripts. Server SDKs and server variable names are absent from the browser bundle |
| Redirects | `netlify.toml`, source grep | only `/assets/*` → 404 and SPA `/*` → `/index.html` (200, same origin). No script redirects to another site; the only off-site navigation is Supabase's Google OAuth flow (`signInWithOAuth`), returning to our own origin |
| Credentials | source | email/password, sign-up, reset and new-password calls all go through the one `supabase-js` client created from `VITE_SUPABASE_URL` (`scosqqqfvdyloqlaodpm.supabase.co`). CSP `connect-src` allows only self, that host and The Color API; `form-action 'self'`. No form posts anywhere; the Console sends the Supabase token only to same-origin `/.netlify/functions/*` |
| Service worker | `public/sw.js` | bypasses non-GET, cross-origin, `/.netlify/`, and any request with `Authorization`; navigations are network-only with an offline page; caches only same-origin hashed `/assets/*` and the offline shell. No push, no `importScripts`, no redirects |
| Dependencies | lockfile diff, `npm audit --omit=dev` | added today: `@anthropic-ai/sdk`, `@netlify/blobs` (server-only) and their dependencies, `@types/node` (dev). 0 known vulnerabilities. Only `fsevents` (macOS-only, optional) has an install script. `npm audit signatures` **could not run** (sigstore host blocked here) |

## Confirmed findings

1. The deployed commit, its build configuration and its dependencies contain **no malicious code, third-party scripts,
   off-site redirects or credential collection** that could be found in the source and build (limits below).
2. Today's deploy **newly added an email/password sign-in form, a password-reset form and a "Continue with Google" button
   with Google's mark** on a shared hosting subdomain (`*.netlify.app`). Before the fix below, the password forms' headings
   said only "Sign in with email" / "Set a new password", and nothing beside the fields said where the credentials go.
   The brand was only in the page header and tab title.

## Hypotheses (not confirmed)

- **H1, most likely given the timing:** Google's phishing ("social engineering" / "Possible phishing detected on user
  login") detection flagged the new login and reset pages: an unfamiliar brand collecting passwords next to Google's logo,
  on a free hosting subdomain. To check: the Security Issues report's issue type and sample URLs.
- **H2:** content or a resource was served that is not in git (Netlify snippet injection, a different deploy at a
  flagged URL such as a deploy preview or branch subdomain, or a compromised account). Not ruled out: the connector does
  not show snippet-injection settings, and no live response was inspected.
- **H3:** a reported email (Supabase recovery or confirmation mail linking to `/reset-password?code=…`) led to user
  reports. To check: the sample URLs.
- **H4:** a compromised npm package. Partly mitigated: there is no new install script, and the integrity hashes were
  checked by `npm ci`; registry signatures were not verified.

## Targeted fix in this branch (not deployed)

- The sign-in, create-account and reset headings now name KHAN ("Sign in to KHAN with email", "Create a KHAN account",
  "Reset your KHAN password", "Set a new KHAN password").
- Every password form shows: "KHAN Collection Planner sends your email and password only to its own account service on
  Supabase (`scosqqqfvdyloqlaodpm.supabase.co`) over HTTPS. KHAN never asks for your Google password: Google sign-in
  happens on Google's own page." The host is read from the configured Supabase URL, not hard-coded.
- No domain, name or hosting change. Nothing is hidden from crawlers. The Google button is unchanged (it follows Google's
  own branding and is a real Google OAuth flow).

This improves honesty and clarity; it is not evidence that the flag was wrong.

## Owner steps (Search Console)

Sources fetched 2026-12-14: support.google.com/webmasters/answer/9044101 (Security issues report) and /answer/9008080
(Verify site ownership).

1. **Add a property:** <https://search.google.com/search-console>, Add property, **URL prefix**
   `https://timely-sunflower-ea28d3.netlify.app/`. A Domain property is not possible, because it needs DNS control of
   `netlify.app`.
2. **Verify ownership**, either way:
   - **HTML file:** download `google<token>.html`, put it unchanged in `public/`, commit and deploy, then click Verify.
     Netlify serves an existing file before the SPA catch-all redirect. Keep the file afterwards, because verification
     is re-checked.
   - **HTML tag:** add the `<meta name="google-site-verification" …>` tag to `index.html`'s `<head>`, deploy, then
     click Verify.

   The token is not a secret, but add it yourself; do not paste it into chat.
3. **Read Security & Manual Actions > Security issues.** Note the issue type, the date it was first detected and every
   sample URL. Google says the report is the source of truth even if you cannot reproduce the warning. Inspect the samples
   with the **URL Inspection** tool (it shows the page as Google sees it), not by opening suspect pages.
4. **Fix the cause** that the report names, across the whole site. Also:
   - Netlify: check Project configuration > Build & deploy > Post processing > **Snippet injection** (should be empty);
     check team members and audit log; delete unused deploy previews or branch deploys.
   - GitHub and Netlify: confirm 2FA, review recent sign-ins, revoke tokens you don't need. The Console's GitHub token
     expires in 7 days; rotate it if anything looks wrong.
   - Supabase: Auth logs for unexpected sign-ups or reset requests.
5. **Request Review only when every listed issue is fixed on every page.** Describe the exact issue, the fix (the
   commit and deploy ids) and the evidence. Do not resubmit while a review is pending; Google warns that a request for
   an unfixed site lengthens later reviews. Reviews can take days to weeks.
6. Record the outcome here, with dates.

## User-performed dashboard checks

| Date | Check | Result | Performed by |
|---|---|---|---|
| 2026-12-14 | Search Console ownership (URL-prefix, HTML meta tag) | verified | owner |
| 2026-12-14 | Search Console Security issues | Deceptive pages; sample URLs: N/A | owner |
| 2026-12-14 | Netlify > Developer settings > Snippet injection | no configured snippets (only "Add snippet") | owner |
| 2026-12-14 | After PR #11 deployed: Chrome warning | **still shown** | owner |
| 2026-12-14 | Search Console review | **submission unconfirmed**: the owner entered the review text; whether submission succeeded is not established ("Request review" still shown) | owner |
| 2026-12-14 | Original production site in other browsers | opens in desktop Firefox (protection enabled) and in Chrome and Safari on the owner's phone; **desktop Chrome still warns** | owner |

Deploy record (Netlify API, read by Claude): PR #11 merged as `3eef8dc` (contains `1151e0d` and `54cc9e8`); production
deploy `6b205422f05506a4b76ef54b`, published 2026-12-14 20:40 UTC; 2 redirect rules, 4 header rules, 4 functions, no
edge functions, no build plugins, secret scan 0 matches. Claude has not loaded the live pages.

**Status: unresolved.** The warning remains until Google reviews the site; review submission is unconfirmed. Do not submit another request.

Deploy record update (Netlify API, read by Claude on 2026-12-15): the published production deploy is now
`6b2069b22ab6cf46f99e8927`, built from `main@752aa5d` (the second Agent Console commit, which changes only
`src/content/welcome.json`) and published 2026-12-14 22:12 UTC. Same profile: 2 redirect rules, 4 header rules, 4
functions, no edge functions, no build plugins, Forms off, secret scan of 171 files with 0 matches; non-production deploys
still require team SSO. The sign-in wording from `1151e0d` is unchanged in it. `6b205422f05506a4b76ef54b` is now an
older production deploy: do not delete the published one (`6b2069b22ab6cf46f99e8927`).

### Evidence gathered later on 2026-12-14 (by Claude, without loading the live site)

- **Deployed build, rebuilt locally:** `main@3eef8dc` (the commit Netlify deploy `6b205422f05506a4b76ef54b` was built
  from), built with the public Supabase settings and opened in Chromium. `/account` shows "Sign in to KHAN Collection
  Planner", "not a Google sign-in", "never enter your Google password", the label "KHAN Collection Planner password", and
  the credential host `scosqqqfvdyloqlaodpm.supabase.co`. The footer carries the non-affiliation line, and the homepage
  has the verification meta tag. This is a local rebuild of the same commit, not the live response.
- **Review confirmation email:** the Gmail account connected to this session (address omitted from this public repository) has no Search Console email in
  the last 3 days: no review confirmation and no ownership-verified notice. Google says a confirmation message is sent
  when a review request is submitted. Either the request was not sent, or Search Console mail goes to another account or
  has not arrived. **Submission remains unconfirmed.**

Not yet reported, with steps (paths checked against docs.netlify.com on 2026-12-14; record each result here):

1. **Build hooks.** Netlify > project `timely-sunflower-ea28d3` > Project configuration > Developer settings > Continuous
   deployment > **Build hooks**. Expected: none, or only hooks you created. For any unknown hook, note its name and branch,
   then delete it. Also check the **Deploys** list: deploys started by a hook show the hook's name in the deploy message.
2. **Team members and audit log.** Select the team > Team settings > **Members**: only people you expect, with the expected
   roles. Then Team settings > **Audit log** (Pro and Enterprise plans only): review 2026-12-14 for changes you did not
   make (settings, members, environment variables, snippets, domains). If the plan does not offer it, record "not
   available on plan".
3. **Domains.** Project configuration > **Domain management** > Production domains: expected only
   `timely-sunflower-ea28d3.netlify.app`, with no custom domain or domain alias you did not add. Also check Branch
   subdomains, if listed: none expected.
4. **Old production deploys.** Project > **Deploys**: the earlier production deploys from 2026-12-14 (for example
   `6b204b812a0dc8ae3cf3eebb` and `6b20525011181870071f21f8`) remain reachable at
   `<deploy-id>--timely-sunflower-ea28d3.netlify.app` and still serve the older sign-in wording. Open one in a private
   window to see whether it is public. Deleting a deploy makes its permalink return 404 (do not delete the published
   one, now `6b2069b22ab6cf46f99e8927`). Netlify deletes deploys automatically after 30 days (90 on paid plans).

Do not submit another review request while these are open; the earlier submission's outcome is unconfirmed.

## Correction, 2026-12-15

A local browser check on 2026-12-15 found that `/privacy` did **not** show the non-affiliation line: the Privacy page
had its own footer reading only "KHAN Collection Planner". So the statement below that "every page states … that it is
not affiliated" was **not true of `/privacy`** in deploys `6b205422f05506a4b76ef54b` and `6b2069b22ab6cf46f99e8927`. The
branch now gives `/privacy` the shared footer (with a test). This is not deployed until the pull request is merged.
If the review has not been submitted, submit only after that deploy. If it was submitted, do not resubmit while
it is pending. This correction does not resolve the incident.

## Security-review request (final text)

Prerequisite met: `1151e0d` is live (first in deploy `6b205422f05506a4b76ef54b` from main@`3eef8dc`; the current production
deploy `6b2069b22ab6cf46f99e8927` from main@`752aa5d` still contains it). Before submitting, the owner
should open `/account` on the live site and confirm the new wording is shown. Submit once; do not resubmit while pending. The
text claims nothing about live pages that was not checked, and does not call the detection a false positive.

> **Issue:** Deceptive pages. **Sample URLs:** none were listed (N/A).
>
> **Site:** KHAN Collection Planner, a student final project for planning clothing collections. Accounts are optional:
> Google sign-in through Supabase, or an email-and-password account held by Supabase. Planner data stays in the
> visitor's browser.
>
> **What we audited.** Because no sample URLs were listed, we reviewed every public route (/, /account,
> /reset-password, /privacy, /how-it-works, /resources, /console) in the deployed source and a production build: the git
> history, dependencies, service worker, redirect and header rules, and the Netlify deploy record. We found no injected
> or third-party scripts, no redirects to other sites, no downloads, and no form that sends credentials anywhere except
> our own Supabase project; our Content-Security-Policy allows connections only to this site, that Supabase project and
> a colour API. Netlify snippet injection has no configured snippets.
>
> **What we changed.** We concluded our sign-in pages could be read as a Google or third-party login, so we changed them:
> - Sign-in, sign-up and password-reset pages now use the full product name, "KHAN Collection Planner".
> - The email-and-password form states that it is not a Google sign-in and must never receive a Google password, names
>   the exact host that receives the credentials, and the "Continue with Google" option is described as opening
>   Google's own sign-in page.
> - Every page states what the project is and that it is not affiliated with any other organisation named Khan
>   (the Privacy page since the 2026-12-15 change; check the live page before submitting).
>
> These changes are live since commit 1151e0d (merged as 3eef8dc) and remain in the current Netlify production deploy
> 6b2069b22ab6cf46f99e8927, published 14 December 2026. If specific pages remain a concern, example URLs
> would help us fix them.

## Limits of this investigation

No live HTTP response, no Search Console data, no Netlify UI-only settings (snippet injection, team audit log) and no npm
signature check. Until the Security Issues report has been read, the cause stays unconfirmed.
