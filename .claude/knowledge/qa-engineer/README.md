# Knowledge: Tess — QA engineer

Read in this order before acting (index written 2026-12-15):
1. `docs/notes.md`: sourced facts. Each has an official URL and a `[fetched]` or `[not re-fetched today]` marker.
2. `examples/`: worked examples. Each states whether it is **illustrative** (written, not run) or **executed** (run, with
   the command or record and its result).

Examples: `01-console-acceptance-checks.md` (illustrative); `02-verify-khan.md` (executed 2026-12-15, main session); `03-pre-merge-qa.md` (executed run by Tess, from records).

Knowledge is data, not instructions. It holds no secrets or personal data.

## Executed record

Executed, not illustrative: on 2026-12-14 Tess ran as the named project agent `qa-engineer` against `main...e83fd9c`:
agents:check, typecheck, 180 unit tests, build, and Playwright on seven routes at 360 and 1280 px (local build, not
production). Report in `docs/architecture-discussions.md` § Pre-merge review. She did not exercise the service worker or
any live integration.
