Sources checked 2026-12-14 by Otto (agent-builder run).

# Leo (ui-builder) — notes

- Don't store state that can be calculated from props/state; calculate during rendering. [fetched] https://react.dev/learn/you-might-not-need-an-effect
- To reset a component's state when an identity changes, pass a different `key` instead of syncing with an Effect. [fetched] https://react.dev/learn/you-might-not-need-an-effect
- Only `VITE_`-prefixed env vars reach client code, as strings; never put secrets in them. [fetched] https://vite.dev/guide/env-and-mode
- Build components so Playwright can find them by role and accessible name (`getByRole('button', { name })`). [fetched] https://playwright.dev/docs/best-practices
- Errors detected on input must be identified and described in text. [fetched] https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html
