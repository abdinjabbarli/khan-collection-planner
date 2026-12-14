Sources checked 2026-12-14 by Otto (agent-builder run).

# Rafe (security-engineer) — notes

- Enforce least privilege, deny by default, and validate permissions on every request; never rely on client-side access checks. [fetched] https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- Supabase `getUser()` sends a request to the Auth server and validates the access-token JWT; it should always be used for authorization checks on the server (`getSession` is insecure on the server). [fetched] https://supabase.com/docs/reference/javascript/auth-getuser
- `service_role` bypasses RLS — keep it server-side; enable RLS on every table in an exposed schema. [fetched] https://supabase.com/docs/guides/database/postgres/row-level-security
- Fine-grained PATs: choose minimal repository access ("Only select repositories") and minimal permissions; set an expiration. [fetched] https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- CSP is mainly an XSS defence; `frame-ancestors 'none'` protects against clickjacking unless embedding is needed. [fetched] https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
- `VITE_*` variables are bundled into client code and must not contain API keys. [fetched] https://vite.dev/guide/env-and-mode
- Netlify custom headers (`_headers`/netlify.toml) do NOT apply to function responses — functions must set their own headers. [fetched] https://docs.netlify.com/manage/routing/headers/
