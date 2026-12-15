# Worked example (illustrative, written 2026-12-14)

Why approval references a server-stored proposal id and re-checks the file SHA.

Threat: a super-admin's browser (XSS, malicious extension, replayed request) sends
`approve({ content: <attacker JSON> })`. If the function committed client-supplied content,
the "explicit approval" would approve whatever the client said.

Design:
1. `agent-approve` accepts only `{ id }`. Content comes from Netlify Blobs (strong read), written
   earlier by the server after schema validation. Client can't alter what gets committed.
2. Every call: `supabase.auth.getUser(jwt)` (server-validated) + `profiles.role = 'super_admin'`
   lookup. No trust in a role claim sent by the client (OWASP: validate on every request).
3. The proposal stores the welcome.json blob `sha` seen at proposal time; the PUT sends it.
   If someone changed the file meanwhile, GitHub returns 409/422 and nothing is overwritten.
4. Proposal is marked consumed with `onlyIfMatch: etag` -> replaying the same id fails.
5. GitHub token: fine-grained, this repo only, Contents: write, expiry set; stored as a
   Netlify env var scoped to Functions (scopes are a Pro/Enterprise feature) and marked secret; never `VITE_`-prefixed.
6. Function responses set `Cache-Control: no-store` themselves (Netlify `_headers` won't apply).

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built code differs in detail: approve accepts `{proposalId, proposedHash, confirm: true}`; the role check is the `is_super_admin()` RPC (SECURITY INVOKER with RLS); consumption uses the `approving` claim with `onlyIfMatch` and then `committed`; a GitHub 422 maps to `github_rejected`. Functions set `no-store` themselves (`netlify/server/http.ts`).
