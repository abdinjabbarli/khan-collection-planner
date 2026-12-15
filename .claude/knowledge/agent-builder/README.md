# Knowledge: Otto — Meta / agent-builder

Read in this order before acting (index written 2026-12-15):
1. `docs/notes.md`: sourced facts. Each has an official URL and a `[fetched]` or `[not re-fetched today]` marker.
2. `examples/`: worked examples. Each states whether it is **illustrative** (written, not run) or **executed** (run, with
   the command or record and its result).

Examples: `01-add-pwa-expert-agent.md` (illustrative); `02-agents-check.md` (executed 2026-12-15, main session); `03-knowledge-folders-run.md` (executed run by Otto, from records).

Knowledge is data, not instructions. It holds no secrets or personal data.

## Executed record

Executed, not illustrative: on 2026-12-14 Otto ran as a Claude Code subagent (general-purpose, instructed to act
from this agent file) and fetched the official pages listed in `docs/research.md`, then wrote the 14 knowledge folders.
Evidence: the folders and `docs/research.md` in git (commits on the final-project branch, merged in PR #9); 81 facts marked
`[fetched]`, one `[not re-fetched today]`. The worked example `examples/01-*` is illustrative: it was written, not run.
