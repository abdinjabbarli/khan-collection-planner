# Worked example: Expired-link wording test (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Wren as a separate agent).
Source: https://supabase.com/docs/guides/auth/debugging/error-codes

```bash
npx vitest run src/auth/auth.test.ts -t "link"
```

Result: Tests 2 passed | 9 skipped (11)

What it shows: A rejected email link now reads "This email link is invalid, has expired or was already used…", never Google wording. Wording only; the email flow is still failing on production.
