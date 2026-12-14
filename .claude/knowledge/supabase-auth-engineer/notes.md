Sources checked 2026-12-14 by Otto (agent-builder run).

# Sami (supabase-auth-engineer) — notes

- Default SMTP: without custom SMTP, Supabase Auth refuses to deliver to addresses outside the project's organization team ("Email address not authorized"). [fetched] https://supabase.com/docs/guides/auth/auth-smtp
- Default SMTP rate limit is currently 2 messages per hour on every plan; enabling custom SMTP in the Dashboard raises it to 30/h (via Management API it stays 2/h until `rate_limit_email_sent` is set). [fetched] https://supabase.com/docs/guides/auth/auth-smtp
- `resetPasswordForEmail(email, { redirectTo })` doesn't reveal whether the account exists; the reset page must be publicly accessible; then collect the new password and call `updateUser({ password })`. [fetched] https://supabase.com/docs/guides/auth/passwords
- A `PASSWORD_RECOVERY` event is emitted (via `onAuthStateChange`) when the recovery link is clicked. [fetched] https://supabase.com/docs/reference/javascript/auth-getuser
- Implicit flow is the JS default for client-only code; PKCE adds an intermediate code-exchange step. [fetched] https://supabase.com/docs/guides/auth/passwords
- `getUser()` validates the JWT at the Auth server — use it for server authz; `service_role` bypasses RLS; enable RLS on every exposed table. [fetched] https://supabase.com/docs/reference/javascript/auth-getuser , https://supabase.com/docs/guides/database/postgres/row-level-security
