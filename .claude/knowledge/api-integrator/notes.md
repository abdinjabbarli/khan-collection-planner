Sources checked 2026-12-14 by Otto (agent-builder run).

# Kofi (api-integrator) — notes

- Current model IDs (Claude API): `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` (also `claude-fable-5-2`); each lists 128K max output and 1M context. [fetched] https://platform.claude.com/docs/en/about-claude/models/overview
- Structured JSON outputs: send the schema in `output_config.format` with `type: "json_schema"`; JSON Schema is supported with documented limitations. [fetched] https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Even with structured outputs, `stop_reason: "refusal"` or `"max_tokens"` can yield output that does not match the schema — always validate server-side. [fetched] https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- GitHub PUT contents: `sha` is "Required if you are updating a file"; responses include 200/201/404/409/422; committer/author need both `name` and `email` or 422. [fetched] https://docs.github.com/en/rest/repos/contents
- Fine-grained PAT for that endpoint needs "Contents" repository permission (write); GET needs Contents (read). [fetched] https://docs.github.com/en/rest/repos/contents
- The Color API: `GET /scheme?hex=..&mode=..&count=..` (modes monochrome, monochrome-dark, monochrome-light, analogic, complement, analogic-complement, triad, quad; default count 5); 400 when no colour param is given. [fetched] https://www.thecolorapi.com/docs
