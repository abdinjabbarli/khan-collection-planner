# Worked example: Upstream failure mapping (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Kofi as a separate agent).
Source: https://docs.github.com/en/rest/repos/contents

```bash
npx vitest run netlify/server/handlers.test.ts src/domain/colorApi.test.ts -t "commits exactly|rejects replay|rejects stale|response was lost|reports HTTP errors|reports network failure|times out"
```

Result: Tests 7 passed | 58 skipped (65)

What it shows: Stored-content commit with the original sha, replay refusal, stale file, lost-response recovery, and Color API HTTP/network/timeout errors map as designed (mocks only).
