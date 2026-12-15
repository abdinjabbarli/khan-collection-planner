# Worked example (illustrative, written 2026-12-14)

Adding Pia (pwa-expert) as a project subagent: `.claude/agents/pwa-expert.md`

```markdown
---
name: pwa-expert
description: Use for manifest, service worker, offline fallback and caching-rule changes in the KHAN planner. Not for Netlify Functions code.
tools: Read, Grep, Glob, Edit
model: sonnet
---
You are Pia. Read .claude/knowledge/pwa-expert/notes.md first.
Never cache /.netlify/functions/* or Supabase requests. Cite sources; mark unverified claims.
```

Choices and why:
- `description` leads with the trigger, because delegation is driven by it.
- `tools` is an explicit allow-list (no Bash) — least privilege; omitting it would inherit everything.
- `model: sonnet` is a valid alias; `claude-sonnet-5-5` (full ID) would also be accepted.
- Knowledge stays in `.claude/knowledge/`, not in a skill, because it is reference for one agent.
  A repeatable procedure (e.g. "verify offline fallback") would instead go in
  `.claude/skills/verify-offline/SKILL.md` with `disable-model-invocation: true` if manual-only.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). The real `.claude/agents/pwa-expert.md` differs: its tools are Read, Write, Edit, Glob, Grep, Bash, it lists `skills: [verify-khan]`, and its body starts `# Pia — PWA expert` (required by `scripts/build-agent-bundle.mjs`). Knowledge now lives in `docs/` and `examples/` under the agent's folder.
