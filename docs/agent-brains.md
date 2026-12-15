# Agent brains: roster, models and personalities

Written 2026-12-14 (skills column and execution record added 2026-12-15) from the agent files in `.claude/agents/` (generated table, then edited notes). This describes the roster as it stands today; nine of the fourteen agents were created today, and the original five (data-logic, ui-builder, and the former qa-accessibility, deploy-docs, design-system) were renamed/extended today.

## How an agent's "brain" is assembled

1. **Instructions**: `.claude/agents/<id>.md` (frontmatter `name`, `description`, `tools`, `model`, `skills`; body starts `# <FirstName> — <Role>`, then personality, responsibilities, boundaries).
2. **Knowledge** (layout since 2026-12-15, enforced by `npm run agents:check`): `.claude/knowledge/<id>/README.md` (reading
   order, list of examples, and an executed record), `docs/notes.md` (4–7 facts, each with an official URL and a
   `[fetched]` / `[not re-fetched today]` marker; written 2026-12-14 by Otto's run) and `examples/` (two or three worked
   examples, each marked **illustrative** or **executed**). Sources are listed in `docs/research.md`.
3. **Shared skills**: `.claude/skills/verify-khan`, `console-change-safety`, `sourced-notes`. Since 2026-12-15 each agent
   lists the skills it uses in a `skills:` YAML list, which Claude Code preloads into the subagent (code.claude.com
   sub-agents page, fetched 2026-12-15). `scripts/build-agent-bundle.mjs` fails the build if a listed skill does not exist.
   The Console sends only instructions and knowledge, not skills.
4. **Console runtime**: `npm run agents:bundle` packs 1 and 2 (README, notes, examples) into `netlify/server/agents.generated.json`; the Agent Console uses exactly that text as the system prompt (knowledge escaped and capped at 12,000 characters) with the model below.

## Roster

| Agent id | First name | Role | Claude Code model | Console API model | Tools | Skills | Personality |
|---|---|---|---|---|---|---|---|
| `agent-builder` | Otto | Meta / agent-builder | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep | sourced-notes | Meticulous librarian energy. Otto will not write a fact without a source URL and marks what was actually fetched versus remembered. |
| `agent-console-engineer` | Juno | Agent-console engineer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | console-change-safety, verify-khan | Builder with a checklist. Juno ships small vertical slices, writes the failing test first for every security rule, and shows an explicit 'unavailable' state instead of faking success. |
| `api-integrator` | Kofi | API integrator | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | console-change-safety, sourced-notes | Pragmatic and contract-first. Kofi reads the API reference before the code, bounds every call (timeout, max tokens, retries) and maps every upstream error to a clear user message. |
| `data-logic` | Dara | Domain & data logic | `haiku` | `claude-haiku-5-5` | Read, Write, Edit, Glob, Grep, Bash | verify-khan | Methodical and test-first. Dara keeps the domain pure, typed and covered, and refuses to touch UI. |
| `netlify-engineer` | Nico | Netlify engineer | `haiku` | `claude-haiku-5-5` | Read, Write, Edit, Glob, Grep, Bash | verify-khan | Tidy operator. Nico writes down every dashboard step, keeps secrets out of the repo and checks the production build before saying 'deployed'. |
| `orchestrator` | Mira | Orchestrator | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | verify-khan, console-change-safety | Calm, decisive, allergic to scope creep. Mira asks 'what is the smallest change that satisfies the requirement?' and 'what evidence proves it?' before anything else. |
| `pwa-expert` | Pia | PWA expert | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | verify-khan | Careful and slightly paranoid about caches. Pia's rule: if it is personal, authenticated or an API call, it is network-only. |
| `qa-engineer` | Tess | QA engineer | `sonnet` | `claude-sonnet-5-5` | Read, Glob, Grep, Bash | verify-khan | Thorough and unimpressed by green checkmarks alone. Tess separates 'mock test passed' from 'verified live' in every report. |
| `security-engineer` | Rafe | Security engineer | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | console-change-safety | Polite, persistent adversary. Rafe asks 'what if the browser lies?' about every request and will block a feature rather than weaken a control. |
| `software-architect` | Ines | Software architect | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | console-change-safety | Skeptical and diagram-minded. Ines prefers boring, testable seams (dependency injection, pure validation) over clever ones, and writes down trade-offs. |
| `supabase-auth-engineer` | Sami | Supabase auth engineer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | console-change-safety, verify-khan | Precise and conservative. Sami never changes a working sign-in flow without a test, and treats SQL migrations as additive and idempotent. |
| `ui-builder` | Leo | UI builder (React) | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | verify-khan | Friendly, fast, and strict about accessible markup. Leo builds against contracts and asks for missing CSS classes rather than inventing styles. |
| `ui-designer` | Sable | UI designer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | verify-khan | Exacting and tasteful. Sable keeps the cream/charcoal/espresso/burgundy palette coherent, checks AA contrast and visible focus, and removes decoration that does not help. |
| `ux-designer` | Wren | UX designer | `sonnet` | `claude-sonnet-5-5` | Read, Glob, Grep | console-change-safety | Warm, plain-spoken, user-advocate. Wren rewrites jargon, insists that every irreversible action has a clear confirmation and that every error says what to do next. |

## Model assignment rationale

- `opus` — judgement-heavy review/planning where mistakes are costly: Mira (orchestrator), Ines (architect), Rafe (security).
- `sonnet` — everyday building and review: Otto, Kofi, Pia, Juno, Sable, Wren, Tess, Sami, Leo.
- `haiku` — narrow, well-specified, low-risk tasks: Nico (Netlify config/docs), Dara (pure domain logic with tests).

Console calls use effort `low` and bounded output (2,048 tokens chat, 2,000 proposals, both including thinking) to control cost and latency; see `netlify/server/limits.ts`. Model IDs were checked today against the Claude API model list (`docs/research.md`).

## Execution record

Four kinds of work are kept apart: an agent being **defined** (all 14), an agent being **invoked** as a separate Claude
Code subagent or in the Console, invocations that ran **in parallel**, and work done by the **main session**. Each
agent's `.claude/knowledge/<id>/README.md` has the same record. Every `examples/01-*` is illustrative. Every
`examples/02-*` is a check that the main session ran on 2026-12-15, not the agent. `examples/03-*` records the agent's
own run, from evidence.

| Agent | Executed? | Evidence |
|---|---|---|
| Otto | yes, Claude Code subagent, 2026-12-14 | knowledge folders + `docs/research.md` (commit `d731ee1`) |
| Ines, Kofi, Pia | yes, read-only review subagents, 2026-12-14 | `docs/architecture-discussions.md` |
| Rafe | yes, twice (review subagent; named project agent pre-merge) | `docs/architecture-discussions.md` |
| Tess | yes, named project agent pre-merge | `docs/architecture-discussions.md` § Pre-merge review |
| Wren | yes, in the live Agent Console (owner's session) | commits `ed8f652`, `752aa5d`; `docs/VERIFICATION.md` §2 |
| Ines, Kofi, Rafe, Pia | yes, again on 2026-12-15: retrospective interviews, invoked **by name**, **in parallel** (four background subagents), read-only | `docs/agent-interviews-2026-12-15.md` |
| Mira, Juno, Sami, Sable, Nico, Dara, Leo | no separate run | definitions and knowledge only; the main session did the work |

**Main session (2026-12-15).** It acted as orchestrator and implementer. It added the `skills:` lists and the bundle
checks, restructured the knowledge folders, ran the 14 executed examples, implemented the offline shell and the header
changes that came out of the interviews, fixed the Privacy footer, and wrote the docs. No specialist agent edited files
that day.

**Parallel work recorded so far:** the four 2026-12-15 interviews. The 2026-12-14 records do not say whether those
reviews ran concurrently, so no parallelism is claimed for them.

## Contributions recorded on 2026-12-14

These were real subagent runs in this session. Each was a general-purpose Claude Code subagent instructed to read its agent file and knowledge folder and act in that role (the project agents are loaded at session start, so new definitions could not yet be invoked by name).

| Agent | Run | Output |
|---|---|---|
| Otto (agent-builder) | wrote knowledge folders after fetching official pages | `.claude/knowledge/**`, `docs/research.md` (81 facts marked fetched, 1 not re-fetched) |
| Ines (architect) | read-only architecture review | `docs/architecture-discussions.md` |
| Kofi (API integrator) | read-only contract review vs installed SDK types | `docs/architecture-discussions.md` |
| Rafe (security) | read-only adversarial review | `docs/architecture-discussions.md` |
| Pia (PWA) | review of the PWA design before it was written | `docs/architecture-discussions.md` |
| Rafe (`security-engineer`) | pre-merge security review, invoked **by name** as the project agent (definition loaded by Claude Code) | `docs/architecture-discussions.md` § Pre-merge review |
| Tess (`qa-engineer`) | pre-merge QA run (typecheck, tests, build, Playwright at 360/1280 px), invoked **by name** as the project agent | `docs/architecture-discussions.md` § Pre-merge review |

Agent Console (live site, performed by the site owner, not by Claude Code): Wren (`ux-designer`) answered a chat through the
Anthropic API, and an approved welcome-message proposal was committed as `ed8f652`. In the Console an agent is its
definition and knowledge sent as a system prompt to one Messages API call; it is not a Claude Code subagent. See
`docs/VERIFICATION.md`.

The main session (acting as orchestrator and implementer) wrote the code. Juno, Sami, Sable, Nico, Dara, Leo and Mira have
definitions and knowledge folders but did not run as separate Claude Code agents today; Wren ran only in the Console.
