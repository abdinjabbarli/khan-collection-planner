#!/usr/bin/env node
// Builds netlify/server/agents.generated.json from .claude/agents/*.md and .claude/knowledge/<id>/*.md
// so the Agent Console functions use the SAME instructions and knowledge as the project's Claude Code agents.
// Usage: node scripts/build-agent-bundle.mjs [--check]   (--check fails if the committed bundle is stale)
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const agentsDir = join(root, '.claude/agents');
const knowledgeDir = join(root, '.claude/knowledge');
const out = join(root, 'netlify/server/agents.generated.json');
const MODELS = new Set(['opus', 'sonnet', 'haiku']);

function parse(file) {
  const raw = readFileSync(join(agentsDir, file), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1');
  }
  const body = m[2].trim();
  const title = /^# ([A-Z][a-z]+) — (.+)$/m.exec(body);
  if (!fm.name || !fm.description || !fm.model) throw new Error(`${file}: name, description and model are required`);
  if (!MODELS.has(fm.model)) throw new Error(`${file}: model must be opus, sonnet or haiku`);
  if (!title) throw new Error(`${file}: body must start with "# <FirstName> — <Role>"`);
  if (`${fm.name}.md` !== file) throw new Error(`${file}: name must match file name`);
  const kdir = join(knowledgeDir, fm.name);
  const knowledge = existsSync(kdir)
    ? readdirSync(kdir).filter((f) => f.endsWith('.md')).sort()
        .map((f) => `## ${fm.name}/${f}\n${readFileSync(join(kdir, f), 'utf8').trim()}`).join('\n\n')
    : '';
  return { id: fm.name, firstName: title[1], role: title[2], description: fm.description, model: fm.model, instructions: body, knowledge };
}

const agents = readdirSync(agentsDir).filter((f) => f.endsWith('.md')).sort().map(parse);
const text = `${JSON.stringify(agents, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (current !== text) {
    console.error('agents.generated.json is stale: run `npm run agents:bundle`');
    process.exit(1);
  }
  console.log(`agent bundle up to date (${agents.length} agents)`);
} else {
  writeFileSync(out, text);
  console.log(`wrote ${agents.length} agents to netlify/server/agents.generated.json`);
}
