# Release blocker: Chrome "Dangerous site" warning — investigation, 2026-12-14

Status: **open.** The cause is not confirmed. Nothing here claims the site is clean or the warning is a false positive.
Feature work is paused until the Search Console Security Issues report has been read and dealt with.

Written by Claude Code in this session from the repository, a local build of the deployed commit and Netlify's deploy
record. This session's network cannot reach `timely-sunflower-ea28d3.netlify.app`, so **no response from the live site
was inspected**; the owner reported the warning.

## What was examined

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

## Limits of this investigation

No live HTTP response, no Search Console data, no Netlify UI-only settings (snippet injection, team audit log) and no npm
signature check. Until the Security Issues report has been read, the cause stays unconfirmed.
