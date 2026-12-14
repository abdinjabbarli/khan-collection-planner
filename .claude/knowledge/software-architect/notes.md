Sources checked 2026-12-14 by Otto (agent-builder run).

# Ines (software-architect) — notes

- Netlify Functions: a function receives a web `Request` + `Context` and returns a `Response`; `config.path`/`method` route it. [fetched] https://docs.netlify.com/build/functions/overview/
- Limits: synchronous 60 s, scheduled 30 s, background 15 min — none configurable. [fetched] https://docs.netlify.com/build/functions/configuration/
- Netlify Blobs default to eventual consistency (updates/deletes propagate within 60 s); `consistency: "strong"` can be set per store or per read. [fetched] https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Blobs `set`/`setJSON` accept `onlyIfNew` and `onlyIfMatch` (ETag) for atomic conditional writes. [fetched] https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- GitHub "Create or update file contents" requires the current blob `sha` when updating, lists 409 Conflict and 422 responses, and must not run concurrently with "Delete a file". [fetched] https://docs.github.com/en/rest/repos/contents
- Vite inlines only `VITE_`-prefixed vars into client code; secrets belong in serverless functions. [fetched] https://vite.dev/guide/env-and-mode
