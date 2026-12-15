# Worked example (illustrative, written 2026-12-14)

Recovery flow in the KHAN SPA:

```ts
// 1. Forgot-password form
await supabase.auth.resetPasswordForEmail(email, {
  redirectTo: `${window.location.origin}/reset-password`,   // must be in Auth > URL Configuration allow-list
});
showGenericMessage(); // same text whether or not the account exists

// 2. App root: listen for the recovery session
supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") navigate("/reset-password");
});

// 3. /reset-password (public route)
const { error } = await supabase.auth.updateUser({ password: newPassword });
```

Gotchas for this project:
- On default SMTP, test with a team-member address only, and expect 2 emails/hour — "email never
  arrived" during QA is usually this, not a code bug. Configure custom SMTP before launch.
- `profiles.role` must not be writable by the user: RLS policy lets users update only non-role
  columns of their own row (`(select auth.uid()) = id`); role changes go through service_role on the server.
- If PKCE is enabled, the link carries a code to exchange before `updateUser` works; verify which
  flow the client is configured for.
- Allow-list entry for redirectTo: [not re-fetched today] https://supabase.com/docs/guides/auth/redirect-urls

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built code differs: no server code writes `profiles.role`; promotion is one SQL statement run by the owner, and a guard trigger plus column grants block role changes (`supabase/migrations/`). PKCE is on; the recovery verifier is marked `/recovery`. **Email recovery currently fails on production and is open** (`docs/VERIFICATION.md` §3).
