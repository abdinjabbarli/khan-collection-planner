# Worked example: Domain test suite (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Dara as a separate agent).
Source: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API

```bash
npx vitest run src/domain
```

Result: Test Files 6 passed (6); Tests 107 passed (107)

What it shows: Validation, create/update/delete, filters, palettes and persistence (including storage failure) behave as specified in jsdom.
