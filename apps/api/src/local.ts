/** Run the whole service on this computer: no Cloudflare or Neon account needed. */
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApp } from './app';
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

const db = await openLocal(process.env.KUYA_DATA ?? path('../.data/db'));
const server = new Hono();
const web = path('../../mobile/dist');
if (existsSync(web)) server.use('*', async (c, next) => (c.req.path.startsWith('/v1/') ? next() : serveStatic({ root: web })(c, next)));
server.route('/', createApp(() => ({ db, codes, open: codes.length === 0, userAgent: 'Kuya/0.1 (local development)' })));

const http = serve({ fetch: server.fetch, port, hostname: wifi ? '0.0.0.0' : '127.0.0.1' }, () => {
  console.log(`\nKuya is running. On this computer, open http://localhost:${port}`);
  if (wifi) {
    const addresses = Object.values(networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal);
    for (const a of addresses) console.log(`On your phone, on the same Wi-Fi, open http://${a!.address}:${port}`);
    console.log(`Invite code: ${codes[0]}`);
  }
  console.log('Press Ctrl+C to stop.');
});
http.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Kuya may already be running.` : e.message);
  process.exit(1);
});
