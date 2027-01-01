/** Run the whole service on this computer: no Cloudflare or Neon account needed. */
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createServer } from 'node:https';
import { createApp } from './app';
import { certificate } from './local-cert';
import type { Ask } from './label';
import { openLocal } from './local-db';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const wifi = process.argv.includes('--wifi');
const port = Number(process.env.PORT ?? 8787);
const codes = (process.env.INVITE_CODES ?? '').split(',').filter(Boolean);

// Only this computer can connect by default. Over Wi-Fi others could too, so that needs a code.
if (wifi && !codes.length) {
  const file = path('../.data/wifi-code.txt');
  if (!existsSync(file)) {
    mkdirSync(path('../.data'), { recursive: true });
    const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
    writeFileSync(file, Array.from({ length: 10 }, () => letters[randomInt(letters.length)]).join(''));
  }
  codes.push(readFileSync(file, 'utf8').trim());
}

// Optional: read label photos through your own Cloudflare account.
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
const ask: Ask | undefined = account && token ? async (model, input) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  if (!r.ok) throw new Error(`Reader: ${r.status}`);
  return ((await r.json()) as { result: unknown }).result;
} : undefined;

const db = await openLocal(process.env.KUYA_DATA ?? path('../.data/db'));
const server = new Hono();
const web = path('../../mobile/dist');
if (existsSync(web)) server.use('*', async (c, next) => (c.req.path.startsWith('/v1/') ? next() : serveStatic({ root: web })(c, next)));
server.route('/', createApp(() => ({ db, codes, ask, open: codes.length === 0, userAgent: 'Kuya/0.1 (local development)' })));

type Listener = ReturnType<typeof serve>;
const ready = (start: (done: () => void) => Listener) => new Promise<void>((done) => {
  start(done).on('error', (e: NodeJS.ErrnoException) => {
    console.error(e.code === 'EADDRINUSE' ? 'Kuya may already be running: its port is in use.' : e.message);
    process.exit(1);
  });
});

await ready((done) => serve({ fetch: server.fetch, port, hostname: '127.0.0.1' }, done));
console.log(`\nKuya is running. On this computer, open http://localhost:${port}`);
if (wifi) {
  const ips = Object.values(networkInterfaces()).flat().flatMap((a) => (a && a.family === 'IPv4' && !a.internal ? [a.address] : []));
  const pair = await certificate(path('../.data/wifi-certificate.json'), ips);
  await ready((done) => serve({ fetch: server.fetch, port: port + 1, hostname: '0.0.0.0', createServer, serverOptions: pair }, done));
  for (const ip of ips) console.log(`On your phone, on the same Wi-Fi, open https://${ip}:${port + 1}`);
  console.log(`Invite code: ${codes[0]}`);
  console.log('The phone warns that the connection is not private, because this computer made its own certificate. For this address only, choose to continue.');
}
console.log('Press Ctrl+C to stop.');
