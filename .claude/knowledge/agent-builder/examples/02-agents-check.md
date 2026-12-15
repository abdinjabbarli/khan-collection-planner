# Worked example: Bundle and skill-reference check (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Otto as a separate agent).
Source: https://code.claude.com/docs/en/sub-agents

```bash
npm run agents:check
# negative case: temporarily renamed a skill in agent-builder.md, ran the check, restored it
```

Result: agent bundle up to date (14 agents); with the renamed skill: `agent-builder.md: skill "sourced-notesX" not found at .claude/skills/sourced-notesX/SKILL.md` (exit 1)

What it shows: Every agent has valid frontmatter, a `# Name — Role` heading and only existing skills, and the Console bundle matches the files.
