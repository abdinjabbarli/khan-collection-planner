Sources checked 2026-12-14 by Otto (agent-builder run).

# Nico (netlify-engineer) — notes

- Function limits: synchronous 60 s, scheduled 30 s, background 15 min; none configurable. [fetched] https://docs.netlify.com/build/functions/configuration/
- Env vars: scopes Builds / Functions / Runtime / Post processing (scopes are a Pro/Enterprise feature); values per deploy context; can be marked "Contains secret values" (Secrets Controller). [fetched] https://docs.netlify.com/build/environment-variables/overview/
- Variables set in `netlify.toml` are stored in the repo, override UI values, and are NOT available to Functions; use UI/CLI/API for function secrets. [fetched] https://docs.netlify.com/build/environment-variables/overview/
- Local development env values cannot be marked secret. [fetched] https://docs.netlify.com/build/environment-variables/overview/
- Blobs: eventual consistency by default (<=60 s propagation), opt-in `strong`; `onlyIfNew`/`onlyIfMatch` conditional writes. [fetched] https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- `_headers` / `[[headers]]` apply only to files Netlify serves itself, not function responses; headers are global across deploy contexts. [fetched] https://docs.netlify.com/manage/routing/headers/
