/** Run the whole service on this computer: no Cloudflare or Neon account needed. */
import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApp } from './app';
import { openLocal } from './local-db';

const dir = process.env.KUYA_DATA ?? new URL('../.data/db', import.meta.url).pathname;
const db = await openLocal(dir);
const codes = (process.env.INVITE_CODES ?? '').split(',').filter(Boolean);
const app = new Hono();
app.route('/', createApp(() => ({ db, codes, open: codes.length === 0, userAgent: 'Kuya/0.1 (local development)' })));
const web = new URL('../../mobile/dist', import.meta.url).pathname;
const server = new Hono();
if (existsSync(web)) server.use('*', async (c, next) => (c.req.path.startsWith('/v1/') ? next() : serveStatic({ root: web })(c, next)));
server.route('/', app);
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: server.fetch, port });
console.log(`Kuya is running at http://localhost:${port}`);
