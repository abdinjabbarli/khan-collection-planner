# Worked example: No raw HTML rendering of model or user text (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Rafe as a separate agent).
Source: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

```bash
grep -rn --exclude=agents.generated.json dangerouslySetInnerHTML src netlify || echo 'no dangerouslySetInnerHTML in src/ or netlify/'
```

Result: no dangerouslySetInnerHTML in src/ or netlify/

What it shows: The generated agent bundle is excluded because it quotes this example. Chat replies, diffs and errors are rendered as React text, so model output cannot inject markup. This is a static check, not a penetration test.
