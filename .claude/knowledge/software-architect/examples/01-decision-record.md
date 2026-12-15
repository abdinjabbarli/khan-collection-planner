# Worked example (illustrative, written 2026-12-14)

Decision record: Agent Console proposal/approval architecture.

1. `POST /.netlify/functions/agent-chat` (sync fn): verify user + super-admin role, call Anthropic with a json_schema
   output, validate result against the welcome.json schema, then `store.setJSON(id, proposal, { onlyIfNew: true })`
   in a store opened with `consistency: "strong"`. Store also: base file `sha` read from GitHub at proposal time.
2. `POST /.netlify/functions/agent-approve { id }` (sync fn): re-check role, strong-read proposal by id, re-validate,
   `PUT /repos/{o}/{r}/contents/src/content/welcome.json` with stored `sha`.
   409/422 => tell admin "file changed since proposal; regenerate".
3. Mark proposal consumed with `setJSON(id, {...status:"applied"}, { onlyIfMatch: etag })` so a double-click
   cannot apply twice.

Why: eventual reads could miss a just-created proposal (up to 60 s); conditional writes give
idempotency without a database; everything fits well under the 60 s sync limit.
No secret ever uses a `VITE_` prefix.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built code differs: proposals are created by `agent-propose`, not `agent-chat`; approve takes `{proposalId, proposedHash, confirm: true}`; only a GitHub 409 means stale.
