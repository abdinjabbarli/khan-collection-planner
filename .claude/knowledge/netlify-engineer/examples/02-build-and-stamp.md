# Worked example: Production build and service-worker stamp (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Nico as a separate agent).
Source: https://docs.netlify.com/manage/routing/headers/

```bash
npm run build && grep -o "const BUILD_ID = '[^']*'" dist/sw.js
```

Result: build succeeded; `const BUILD_ID = '728236cf13f1'` (a 12-hex id that changes with the build, not `'dev'`)

What it shows: The build runs agents:check and both typechecks, and stamps `dist/sw.js` with the build's asset list. Headers in `netlify.toml` are not exercised by a local build; Netlify reported "4 header rules processed" for the current production deploy (before the two headers added on 2026-12-15).
