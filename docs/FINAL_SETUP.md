# Final-project external setup (Agent Console, email auth, super_admin)

Status: written 2026-12-14. Each step below is done by a person in a dashboard. This file does not
claim any step is complete. Never paste a key or token into chat, an issue, or a commit.

Owner's reports so far (recorded 2026-12-14, details in `docs/VERIFICATION.md`): §1 migration run and exactly one
`super_admin`; §5 all six variables saved; email delivery working through the owner's Gmail SMTP (port 587). Still open:
email/password sign-in and recovery fail on production (VERIFICATION §3). Whether the §2 "Secure password change" and
minimum-length settings and the §5 Production-only scoping were applied has not been reported.

## 1. Supabase SQL (run once, in order)

1. SQL Editor of project `scosqqqfvdyloqlaodpm`: confirm `20261107000000_create_profiles.sql` was
   already applied (`profiles` table exists).
2. Paste and run `supabase/migrations/20261214000000_super_admin_and_agent_quota.sql`.
   It is idempotent and only *adds*: `profiles.role` (default `user`), a guard trigger, the
   `is_super_admin()` helper, the `agent_request_log` table and the `consume_agent_quota()` function.
   Existing profile values are unchanged.
3. Promote exactly one account (replace the email; run as its own statement):

   ```sql
   update public.profiles set role = 'super_admin'
    where id = (select id from auth.users where email = 'YOUR-ADMIN-EMAIL' limit 1);
   select id, role from public.profiles where role = 'super_admin';  -- expect one row
   ```

If you ran an earlier version of this migration today, run the current file again: it is idempotent and switches
`is_super_admin()` and `consume_agent_quota()` to SECURITY INVOKER with row-level policies, so they no longer depend on
the function owner bypassing RLS. Then check, signed in as the admin in the app or via the SQL below:

```sql
select proname, prosecdef from pg_proc where proname in ('is_super_admin', 'consume_agent_quota'); -- prosecdef = false
```

The account must have signed in at least once (so it has a `profiles` row).
`role` cannot be changed through the website or API by anyone, including a super_admin.

## 2. Supabase email/password authentication

Authentication > Sign In / Providers > **Email**: enabled. Choose whether "Confirm email" is on
(recommended on; then a new account must click the emailed link before signing in).

Also set (pre-merge security review, 2026-12-14):
- Authentication > Providers > Email > **Secure password change**: on (password changes need a recent sign-in).
- **Minimum password length**: 8 (the app checks 8 in the browser; this makes the server enforce it).

The app only lets a password be set from a fresh reset link; a signed-in user who wants to change it is sent a reset email.

Email delivery: Supabase's built-in email service is meant for testing. It only delivers to
addresses of your Supabase organization's team members and has a very low hourly limit. For real
users configure **Authentication > Emails > SMTP settings** with your own provider (for example
Resend, Postmark, SES). Until then, test sign-up and recovery only with a team-member address.

URL Configuration: the existing redirect allow-list `https://timely-sunflower-ea28d3.netlify.app/**`
already covers the recovery page `/reset-password`. Keep `http://localhost:5173/**` for local dev.

Google sign-in is unchanged; do not edit the Google provider.

## 3. Anthropic API (billing is separate from Claude.ai subscriptions)

console.anthropic.com > Billing: add credit and set a low monthly spend limit.
API Keys: create a key for this project only. Put it only in Netlify (step 5).

Models used by the Console (verified 2026-12-14 against the Claude API model list):
`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, chosen per agent (see
`docs/agent-brains.md`). Requests are bounded (see `netlify/server/limits.ts`): 22 s Anthropic timeout inside Netlify's 60 s
synchronous function limit, at most 2,048 output tokens for chat and 2,000 for proposals (thinking included), effort `low`.

## 4. GitHub fine-grained personal access token

github.com > Settings > Developer settings > Fine-grained tokens > Generate:
- Repository access: **only** `abdinjabbarli/khan-collection-planner`
- Permissions: **Contents: Read and write** (Metadata: read is added automatically). Nothing else; in particular no
  Workflows, Administration or Actions permissions.
- Expiration: 7 days.

If `main` has branch protection that requires pull requests, the Console's direct commit will be
rejected (the Console then reports the GitHub error; it does not work around it).

## 5. Netlify environment variables

Site configuration > Environment variables. Mark the two secrets as "Contains secret values".
If your plan offers scopes (Pro/Enterprise), set scope **Functions** only; otherwise leave the default
scopes (they are still never sent to browsers unless prefixed `VITE_`). Do not prefix any of these with `VITE_` (that would ship them to browsers).

| Name | Value | Secret |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | key from step 3 | yes |
| `AGENT_GITHUB_TOKEN` | token from step 4 | yes |
| `GITHUB_REPO` | `abdinjabbarli/khan-collection-planner` | no |
| `GITHUB_BRANCH` | `main` | no |
| `SUPABASE_URL` | `https://scosqqqfvdyloqlaodpm.supabase.co` | no |
| `SUPABASE_PUBLISHABLE_KEY` | the same publishable key as `VITE_SUPABASE_PUBLISHABLE_KEY` | no |

Security review (2026-12-14): set the two secrets for the **Production** deploy context only, so deploy previews and
branch deploys (which run their own function code) never receive them. If fork pull requests build on Netlify, require
approval before they get sensitive variables.

`GITHUB_BRANCH=main` makes approved changes visible on the live site after Netlify's next deploy. The Console can only
change `src/content/welcome.json`; still run `npm run build` locally before a live demo.

Keep the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the frontend.
No Supabase service-role/secret key is needed: functions act with the signed-in user's own token.

Netlify Blobs (used to store pending proposals server-side) needs no setup on a Netlify site.

After changing variables: Deploys > Trigger deploy > Clear cache and deploy site.

## 6. Check

Signed in as the promoted account, open `/console`. The status panel lists which server
dependencies are configured (names only, never values). Anything missing shows as unavailable.
