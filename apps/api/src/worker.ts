import { neon } from '@neondatabase/serverless';
import { createApp } from './app';
import type { Db } from './db';

interface Env { AI?: { run(model: string, input: unknown): Promise<unknown> }; PHOTO_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> }; DATABASE_URL: string; /** "yes": anyone may use it, no invite code. */ OPEN?: string; INVITE_CODES?: string; CONTACT?: string }

const app = createApp((raw) => {
  const env = raw as Env;
  const sql = neon(env.DATABASE_URL);
  const db: Db = { query: async <T>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[] };
  return {
    db,
    ask: env.AI ? (model, input) => env.AI!.run(model, input) : undefined,
    mayRead: env.PHOTO_LIMIT ? async (visitor) => (await env.PHOTO_LIMIT!.limit({ key: visitor })).success : undefined,
    // Shown in the Cloudflare dashboard under the Worker's logs, and deleted there by Cloudflare.
    log: (entry) => console.log(entry),
    open: env.OPEN === 'yes',
    guarded: env.OPEN === 'yes',
    codes: (env.INVITE_CODES ?? '').split(',').map((s) => s.trim()).filter((s) => s.length >= 8),
    // Open Food Facts asks apps to identify themselves. CONTACT is optional and never guessed.
    userAgent: `Kuya/0.1 (private app${env.CONTACT ? `; ${env.CONTACT}` : ''})`,
  };
});

export default app;
