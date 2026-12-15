Sources checked 2026-12-14 by Otto (agent-builder run).

# Dara (data-logic) — notes

- `localStorage` is per-origin, has no expiration, and stores keys/values as UTF-16 strings (integer keys become strings). [fetched] https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- Accessing `localStorage` can throw `SecurityError` (e.g. user blocks persistence/cookies) — wrap access. [fetched] https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- localStorage is protocol-specific: http and https of the same host get different stores. [fetched] https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- React: if a value can be computed from props/state, compute it during render instead of storing it. [fetched] https://react.dev/learn/you-might-not-need-an-effect
- Agent output must be validated by our own code even with json_schema outputs (refusal / max_tokens cases). [fetched] https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Storage quota errors (`QuotaExceededError` on setItem) [not re-fetched today] https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem
