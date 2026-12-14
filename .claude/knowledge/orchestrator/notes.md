Sources checked 2026-12-14 by Otto (agent-builder run).

# Mira (orchestrator) — notes

- Claude delegates to a subagent based on its `description` frontmatter field ("When Claude should delegate to this subagent"); `name` and `description` are the only required fields. [fetched] https://code.claude.com/docs/en/sub-agents
- Project subagents live in `.claude/agents/` and should be checked into version control; identity comes only from `name`, not the filename or subfolder. [fetched] https://code.claude.com/docs/en/sub-agents
- A subagent's body becomes its system prompt; it receives that plus basic environment details, not the Claude Code system prompt — so every agent file must state scope rules itself. [fetched] https://code.claude.com/docs/en/sub-agents
- `tools` omitted = inherits every tool available to subagents; `disallowedTools` removes tools. Use these to enforce scope (e.g. read-only reviewers). [fetched] https://code.claude.com/docs/en/sub-agents
- OWASP: access-control checks must be server-side; client-side checks are UX only. Mira should reject any plan that gates the Agent Console only in React. [fetched] https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- Netlify synchronous functions have a fixed 60 s execution limit (not configurable) — plan Agent Console work so one request fits. [fetched] https://docs.netlify.com/build/functions/configuration/
