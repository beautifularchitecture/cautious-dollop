/** Start Kuya on this computer: loads the products and builds the website the first time, then serves both. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (...p) => join(root, ...p);
if (Number(process.versions.node.split('.')[0]) < 22) { console.error('Kuya needs Node.js 22 or newer. Get it from https://nodejs.org'); process.exit(1); }
const tsx = at('node_modules', 'tsx', 'dist', 'cli.mjs');
const expo = at('node_modules', 'expo', 'bin', 'cli');
if (!existsSync(tsx) || !existsSync(expo)) { console.error('Run "npm install" first.'); process.exit(1); }

const run = (args, cwd = root, env = {}) => {
  const r = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status) process.exit(r.status);
  if (r.signal) process.exit(1);
};

const done = at('apps', 'api', '.data', 'loaded');
const db = at('apps', 'api', '.data', 'db');
if (!existsSync(done)) {
  // No marker means an earlier load never finished, so start it again. Loading keeps products you added.
  const food = at('data', 'food.csv.gz');
  const beauty = at('data', 'beauty.csv.gz');
  const packed = existsSync(food) && existsSync(beauty);
  console.log(packed ? 'First start: loading products. This takes about a minute.' : 'First start: downloading products (about 1.6 GB). This can take a while.');
  run([tsx, at('apps', 'api', 'src', 'import.ts'), ...(packed ? ['--food', food, '--beauty', beauty] : [])], root, { DATABASE_URL: '', KUYA_DATA: db });
  mkdirSync(at('apps', 'api', '.data'), { recursive: true });
  writeFileSync(done, new Date().toISOString());
}

const newest = (dir) => Math.max(...readdirSync(dir, { recursive: true }).map((f) => statSync(join(dir, f)).mtimeMs));
const page = at('apps', 'mobile', 'dist', 'index.html');
const sources = [at('apps', 'mobile', 'src'), at('apps', 'mobile', 'public'), at('packages', 'core', 'src'), at('packages', 'core', 'data')];
if (!existsSync(page) || statSync(page).mtimeMs < Math.max(...sources.map(newest))) {
  console.log('Building the website.');
  rmSync(at('apps', 'mobile', 'dist'), { recursive: true, force: true });
  run([expo, 'export', '--platform', 'web', '--output-dir', 'dist'], at('apps', 'mobile'), { CI: '1', EXPO_NO_TELEMETRY: '1' });
}
run([tsx, at('apps', 'api', 'src', 'local.ts'), ...process.argv.slice(2)], root, { KUYA_DATA: db });
