# Worked example (illustrative, written 2026-12-14)

Env var plan for the Agent Console (set via Netlify UI/CLI, not netlify.toml):

| Key | Scope | Secret | Contexts |
|---|---|---|---|
| ANTHROPIC_API_KEY | Functions | yes | Production; separate value for Deploy Previews or unset |
| GITHUB_CONTENTS_TOKEN | Functions | yes | Production only (previews must not commit) |
| SUPABASE_URL / SUPABASE_ANON_KEY (server copy) | Functions | no | all |
| VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY | Builds | no | all (public by design) |

Why not netlify.toml: values there live in the repo and are not available to Functions.
If the site is not on Pro/Enterprise, scopes are unavailable — then rely on naming and on
never prefixing secrets with `VITE_`.

Headers: put CSP / `X-Frame-Options` in `_headers` for the static SPA; functions return their
own `Cache-Control: no-store` and `Content-Type`, since `_headers` won't touch them.
