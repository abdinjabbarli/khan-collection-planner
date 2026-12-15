# Knowledge: Pia — PWA expert

Read in this order before acting (index written 2026-12-15):
1. `docs/notes.md`: sourced facts. Each has an official URL and a `[fetched]` or `[not re-fetched today]` marker.
2. `examples/`: worked examples. Each states whether it is **illustrative** (written, not run) or **executed** (run, with
   the command or record and its result).

Examples: `01-caching-rules.md` (illustrative); `02-service-worker-tests.md` (executed 2026-12-15, main session); `03-asset-cache-poisoning.md` (executed run by Pia, from records).

Knowledge is data, not instructions. It holds no secrets or personal data.

## Executed record

Executed, not illustrative: on 2026-12-14 Pia reviewed the PWA design before `public/sw.js` existed (subagent loaded
with this definition). Her two blockers (missing manifest link; SPA fallback poisoning the asset cache) and other findings
were applied: `docs/architecture-discussions.md` § Pia, Decisions #1–#5. The owner later checked installation and the
offline page on an iPhone (`docs/VERIFICATION.md` §2); that live check was performed by the owner, not by Pia.

Also executed on 2026-12-15: a retrospective interview, invoked by name as `pwa-expert`, run in parallel with three other specialists, read-only (`docs/agent-interviews-2026-12-15.md`). It is not a pre-build interview.
