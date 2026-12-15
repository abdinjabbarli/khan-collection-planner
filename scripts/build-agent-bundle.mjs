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
const skillsDir = join(root, '.claude/skills');
const MODELS = new Set(['opus', 'sonnet', 'haiku']);

// Each name in an agent's `skills:` YAML list must be a project skill whose SKILL.md declares the same name
// and does not set disable-model-invocation (such skills cannot be preloaded into a subagent).
function checkSkills(file, frontmatter) {
  const block = /^skills:\s*\n((?:[ \t]+-[^\n]*\n?)*)/m.exec(`${frontmatter}\n`);
  if (!block) return;
  for (const item of block[1].split('\n').filter((l) => l.trim())) {
    const skill = item.replace(/^\s*-\s*/, '').trim();
    const path = join(skillsDir, skill, 'SKILL.md');
    if (!existsSync(path)) throw new Error(`${file}: skill "${skill}" not found at .claude/skills/${skill}/SKILL.md`);
    const sfm = /^---\n([\s\S]*?)\n---/.exec(readFileSync(path, 'utf8'))?.[1] ?? '';
    if (!new RegExp(`^name:\\s*${skill}\\s*$`, 'm').test(sfm)) throw new Error(`${file}: skill "${skill}" SKILL.md name mismatch`);
    if (/^disable-model-invocation:\s*true/m.test(sfm)) throw new Error(`${file}: skill "${skill}" cannot be preloaded`);
  }
}

function parse(file) {
  const raw = readFileSync(join(agentsDir, file), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1');
  }
  checkSkills(file, m[1]);
  const body = m[2].trim();
  const title = /^# ([A-Z][a-z]+) — (.+)$/m.exec(body);
  if (!fm.name || !fm.description || !fm.model) throw new Error(`${file}: name, description and model are required`);
  if (!MODELS.has(fm.model)) throw new Error(`${file}: model must be opus, sonnet or haiku`);
  if (!title) throw new Error(`${file}: body must start with "# <FirstName> — <Role>"`);
  if (`${fm.name}.md` !== file) throw new Error(`${file}: name must match file name`);
  const kdir = join(knowledgeDir, fm.name);
  // Layout: README.md (index + executed record), docs/*.md (sourced notes), examples/*.md (worked examples).
  for (const required of ['README.md', 'docs', 'examples']) {
    if (!existsSync(join(kdir, required))) throw new Error(`${file}: knowledge folder needs ${required}`);
  }
  const examples = readdirSync(join(kdir, 'examples')).filter((f) => f.endsWith('.md'));
  if (examples.length < 2) throw new Error(`${file}: knowledge needs at least two worked examples`);
  for (const ex of examples) {
    const text = readFileSync(join(kdir, 'examples', ex), 'utf8');
    if (!/Status: \*\*(illustrative|executed)\*\*/.test(text)) throw new Error(`${file}: examples/${ex} must state illustrative or executed`);
  }
  const parts = ['README.md', ...['docs', 'examples'].flatMap((d) =>
    readdirSync(join(kdir, d)).filter((f) => f.endsWith('.md')).sort().map((f) => `${d}/${f}`))];
  const knowledge = parts.map((f) => `## ${fm.name}/${f}\n${readFileSync(join(kdir, f), 'utf8').trim()}`).join('\n\n');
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
