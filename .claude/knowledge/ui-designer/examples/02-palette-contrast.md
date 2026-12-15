# Worked example: Palette contrast check (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Sable as a separate agent).
Source: https://www.w3.org/TR/WCAG21/#contrast-minimum

```bash
node .claude/knowledge/ui-designer/examples/contrast.mjs
```

Result: text pairs 6.75:1 to 12.48:1 (all ≥ 4.5:1); border #b9a98f on cream #f6f0e4: **2.03:1**

What it shows: All text/background token pairs pass AA. Finding: the border token is below 3:1 against cream. WCAG 1.4.11 requires 3:1 only where the border is needed to identify a component; not changed today (open design follow-up).
