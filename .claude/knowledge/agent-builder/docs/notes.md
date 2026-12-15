Sources checked 2026-12-14 by Otto (agent-builder run).

# Otto (agent-builder) — notes

- Subagent frontmatter: `name` (required, <=256 chars, no `:`), `description` (required), `tools` (optional; comma string or YAML list; inherits all if omitted), `model` (optional). [fetched] https://code.claude.com/docs/en/sub-agents
- Valid `model` values: alias `sonnet`, `opus`, `haiku`, `fable`, a full model ID such as `claude-opus-5-5`, or `inherit`; if omitted Claude Code uses its subagent model order. [fetched] https://code.claude.com/docs/en/sub-agents
- Other optional fields seen: `disallowedTools`, `permissionMode`, `maxTurns`, `skills` (preloads full skill content into the subagent). [fetched] https://code.claude.com/docs/en/sub-agents
- Project skills live at `.claude/skills/<skill-name>/SKILL.md`; the directory name (or frontmatter `name`) becomes the `/command`. [fetched] https://code.claude.com/docs/en/skills
- SKILL.md frontmatter: `name` (optional), `description` (recommended; combined with `when_to_use` truncated at 1,536 chars in listing), `disable-model-invocation`, `user-invocable`, `allowed-tools`, `metadata`. [fetched] https://code.claude.com/docs/en/skills
- Claude Code watches `.claude/agents/` and picks up edits within seconds without restart (except `--add-dir` directories). [fetched] https://code.claude.com/docs/en/sub-agents
