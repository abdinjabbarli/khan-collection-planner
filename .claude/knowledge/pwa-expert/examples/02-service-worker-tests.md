# Worked example: Service-worker decision tests (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Pia as a separate agent).
Source: https://web.dev/articles/offline-fallback-page

```bash
npx vitest run src/sw.test.ts
```

Result: Tests 13 passed (13)

What it shows: Shell allow-list, per-build precache, install failure on redirected/no-store/HTML assets, navigations never cached (even with `?code=`), offline shell only for public paths, bypass rules unchanged. Mock caches and fetch; see also the Playwright check in `docs/VERIFICATION.md` §1 (local build, Chromium).
