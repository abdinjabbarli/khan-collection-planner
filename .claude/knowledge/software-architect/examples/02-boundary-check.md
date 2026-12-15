# Worked example: Browser code never imports server code (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Ines as a separate agent).
Source: https://www.typescriptlang.org/tsconfig/#include

```bash
grep -rln "netlify/server" src || echo 'no src/ file imports netlify/server'; grep -n include tsconfig.server.json
```

Result: no src/ file imports netlify/server; `16:  "include": ["netlify", "src/content"]`

What it shows: The only shared module between browser and server is `src/content` (the welcome schema), as designed.
