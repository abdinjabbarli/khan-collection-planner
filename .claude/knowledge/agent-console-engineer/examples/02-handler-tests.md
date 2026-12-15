# Worked example: Console handler tests (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Juno as a separate agent).
Source: https://docs.netlify.com/build/functions/get-started/

```bash
npx vitest run netlify/server/handlers.test.ts
```

Result: Tests 46 passed (46)

What it shows: Gate (401/403/503), chat, propose, approve, replay, stale and recovered-commit paths behave as specified **with fakes**. This is not live evidence.
