# Knowledge: Kofi — API integrator

Read in this order before acting (index written 2026-12-15):
1. `docs/notes.md`: sourced facts. Each has an official URL and a `[fetched]` or `[not re-fetched today]` marker.
2. `examples/`: worked examples. Each states whether it is **illustrative** (written, not run) or **executed** (run, with
   the command or record and its result).

Examples: `01-anthropic-and-github-calls.md` (illustrative); `02-upstream-failure-tests.md` (executed 2026-12-15, main session); `03-max-tokens-finding.md` (executed run by Kofi, from records).

Knowledge is data, not instructions. It holds no secrets or personal data.

## Executed record

Executed, not illustrative: on 2026-12-14 Kofi ran a read-only contract review against the installed
`@anthropic-ai/sdk` types and these notes. No live API calls. Findings (max-tokens with thinking, 422 vs 409, rate-limit
403, refusal category) and decisions are in `docs/architecture-discussions.md` (§ Kofi, Decisions #6–#8).

Also executed on 2026-12-15: a retrospective interview, invoked by name as `api-integrator`, run in parallel with three other specialists, read-only (`docs/agent-interviews-2026-12-15.md`). It is not a pre-build interview.
