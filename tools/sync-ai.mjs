/**
 * Copies the shared AI skills, agents and rules from .claude to where Copilot and OpenCode look.
 *   npm run sync:ai              write the copies
 *   npm run sync:ai -- --check   only report differences
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const list = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir), { recursive: true, withFileTypes: true }) : [])
  .filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(join(root, dir).length + 1).replaceAll('\\', '/')).sort();
const read = (path) => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');

// Claude Code's tool names, as Copilot calls them.
const COPILOT = { Read: 'read', Grep: 'search', Glob: 'search', Bash: 'execute', Edit: 'edit', Write: 'edit' };

function split(path) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(read(path));
  if (!m) throw new Error(`${path} needs a header between --- lines.`);
  const field = (name) => new RegExp(`^${name}: *(.+)$`, 'm').exec(m[1])?.[1];
  return { head: m[1], body: m[2], field };
}
const note = (from) => `<!-- Copy of ${from}. Edit that file, then run: npm run sync:ai -->\n`;

/** Every copy that should exist, by path. */
export function copies() {
  const out = new Map();
  for (const f of list('.claude/skills')) out.set(`.github/skills/${f}`, read(`.claude/skills/${f}`));
  for (const f of list('.claude/rules')) {
    const from = `.claude/rules/${f}`;
    const { head, body } = split(from);
    const paths = [...head.matchAll(/^ +- "(.+)"$/gm)].map((m) => m[1]);
    if (!paths.length) throw new Error(`${from} needs paths.`);
    out.set(`.github/instructions/${f.replace(/\.md$/, '.instructions.md')}`, `---\napplyTo: "${paths.join(',')}"\n---\n${note(from)}${body}`);
  }
  for (const f of list('.claude/agents')) {
    const from = `.claude/agents/${f}`;
    const { body, field } = split(from);
    const tools = (field('tools') ?? '').split(',').map((t) => t.trim()).filter(Boolean);
    const unknown = tools.filter((t) => !COPILOT[t]);
    if (!tools.length || unknown.length) throw new Error(`${from}: list its tools, using only ${Object.keys(COPILOT).join(', ')}.`);
    const names = [...new Set(tools.map((t) => COPILOT[t]))];
    out.set(`.github/agents/${f.replace(/\.md$/, '.agent.md')}`, `---\nname: ${field('name')}\ndescription: ${field('description')}\ntools: [${names.map((t) => `'${t}'`).join(', ')}]\n---\n${note(from)}${body}`);
    const can = (t) => (names.includes(t) ? 'allow' : 'deny');
    out.set(`.opencode/agents/${f}`, `---\ndescription: ${field('description')}\nmode: subagent\npermission:\n  edit: ${can('edit')}\n${names.includes('execute') ? '' : '  bash: deny\n'}---\n${note(from)}${body}`);
  }
  return out;
}

/** Copies that are missing, different, or left over. */
export function differences() {
  const want = copies();
  const have = ['.github/skills', '.github/instructions', '.github/agents', '.opencode/agents'].flatMap((d) => list(d).map((f) => `${d}/${f}`));
  return [...[...want].filter(([p, text]) => !existsSync(join(root, p)) || read(p) !== text).map(([p]) => p), ...have.filter((p) => !want.has(p))];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changed = differences();
  if (process.argv.includes('--check')) {
    if (changed.length) { console.error(`Out of date. Run "npm run sync:ai":\n${changed.join('\n')}`); process.exit(1); }
    console.log('All copies match.');
  } else {
    const want = copies();
    for (const p of changed) {
      if (!want.has(p)) { rmSync(join(root, p)); continue; }
      mkdirSync(dirname(join(root, p)), { recursive: true });
      writeFileSync(join(root, p), want.get(p));
    }
    console.log(changed.length ? `Updated:\n${changed.join('\n')}` : 'Already up to date.');
  }
}
