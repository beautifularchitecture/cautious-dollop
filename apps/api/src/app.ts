import { displayBarcode, evaluate, implausible, parseBarcode, type Nutrition, type ProductRecord } from '@kuya/core';
import { Hono, type Context } from 'hono';
import { alternatives, getProduct, saveRows, search, toRow, type Db } from './db';
import { readLabel, type Ask } from './label';
import { lookUpstream } from './upstream';

export type LogEntry = { event: 'open'; ip: string } | {
  event: 'lookup'; ip: string; item: string; result: 'found' | 'not_found';
  name?: string; brand?: string; quantity?: string; kind?: string; category?: string; score?: number | null; rating?: string | null; additives?: number; allergens?: string;
};

export interface Config {
  db: Db;
  /** One code per person. Empty is allowed only when `open` is set. */
  codes: string[];
  /** Anyone may use it without a code. */
  open?: boolean;
  /** Strangers may add: only gaps can be filled, nothing overwritten, and with a daily limit. */
  guarded?: boolean;
  userAgent: string;
  /** Reads label photos. Left out where no reader is available. */
  ask?: Ask;
  /** False when this visitor has sent too many photos in the last minute. */
  mayRead?: (visitor: string) => Promise<boolean>;
  /** Notes each opening and lookup for the owner. */
  log?: (entry: LogEntry) => void;
  fetcher?: typeof fetch;
}

async function sameCode(a: string, b: string): Promise<boolean> {
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((diff, v, i) => diff | (v ^ y[i]!), 0) === 0;
}

const COUNTRIES = new Set(['australia', 'india', 'new-zealand']);
const ADDS_PER_DAY = 200;
/** About 15 of the 10,000 free units each, so this stays within the free allowance. */
const PHOTOS_PER_DAY = 400;
const MAX_IMAGE = 2_000_000;
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const NUTRIENTS = ['energyKj', 'fat', 'saturates', 'carbohydrate', 'sugars', 'fibre', 'protein', 'salt'] as const;

export function createApp(config: (env: unknown) => Config) {
  const app = new Hono<{ Variables: { config: Config } }>();
  const fail = (code: string, title: string) => ({ code, title });

  app.onError((err, c) => {
    console.error(err);
    return c.json(fail('unavailable', 'Something went wrong. Try again in a moment.'), 503);
  });
  app.notFound((c) => c.json(fail('not_found', 'No such address.'), 404));

  app.use('/v1/*', async (c, next) => {
    const cfg = config(c.env);
    c.set('config', cfg);
    c.header('Cache-Control', 'no-store');
    if (!cfg.open) {
      const given = c.req.header('Authorization')?.replace(/^Bearer /, '') ?? '';
      const checks = await Promise.all(cfg.codes.map((code) => sameCode(code, given)));
      if (!given || !checks.includes(true)) return c.json(fail('bad_invite', 'That invite code is not right.'), 401);
    }
    await next();
  });

  const visitor = (c: Context) => c.req.header('CF-Connecting-IP') ?? 'unknown';
  app.get('/v1/session', (c) => {
    c.get('config').log?.({ event: 'open', ip: visitor(c) });
    return c.json({ ok: true });
  });

  app.get('/v1/products/:code', async (c) => {
    const { db, userAgent, fetcher, log } = c.get('config');
    const code = parseBarcode(c.req.param('code'), c.req.query('format'));
    if (!code.ok) {
      return code.reason === 'in_store_code'
        ? c.json(fail('in_store_code', 'This code was printed by the shop, so it can’t be looked up.'), 422)
        : c.json(fail('invalid_barcode', 'That barcode is not complete. Check the numbers.'), 400);
    }
    const seen = { event: 'lookup', ip: visitor(c), item: displayBarcode(code.gtin) } as const;
    const show = (record: ProductRecord) => {
      const v = evaluate(record);
      log?.({
        ...seen, result: 'found', name: v.name, brand: v.brand, quantity: v.quantity, kind: v.kind, category: v.categories.at(-1),
        score: v.score.value, rating: v.score.band, additives: v.additives.length, allergens: v.allergenInfo.contains.join(', '),
      });
      return c.json(v);
    };
    const stored = await getProduct(db, code.gtin);
    if (stored) return show(stored.record);
    const result = await lookUpstream(db, code.gtin, userAgent, fetcher);
    if (result.status === 'found') {
      await saveRows(db, [toRow(result.record)]);
      return show(result.record);
    }
    if (result.status === 'busy') {
      c.header('Retry-After', '10');
      return c.json(fail('still_looking', 'Still looking. Try again in a few seconds.'), 202);
    }
    log?.({ ...seen, result: 'not_found' });
    return c.json({ ...fail('product_not_found', 'We don’t have this product yet.'), gtin: code.gtin }, 404);
  });

  app.get('/v1/products/:code/alternatives', async (c) => {
    const { db } = c.get('config');
    const code = parseBarcode(c.req.param('code'));
    const stored = code.ok ? await getProduct(db, code.gtin) : null;
    const score = stored ? evaluate(stored.record).score.value : null;
    const country = c.req.query('country');
    return c.json({ items: stored && score !== null ? await alternatives(db, stored.record, score, country && COUNTRIES.has(country) ? country : undefined) : [] });
  });

  app.get('/v1/search', async (c) => {
    const { db } = c.get('config');
    const kind = c.req.query('kind');
    const country = c.req.query('country');
    const whole = (v: string | undefined, fallback: number, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(v ?? fallback)) || 0));
    const limit = whole(c.req.query('limit'), 20, 50) || 20;
    const offset = whole(c.req.query('offset'), 0, 1000);
    return c.json(await search(db, (c.req.query('q') ?? '').slice(0, 100), {
      kind: kind === 'food' || kind === 'cosmetic' ? kind : undefined,
      country: country && COUNTRIES.has(country) ? country : undefined, limit, offset,
    }));
  });

  /** Read one part of a label from a photo. The photo is passed on to be read and is not kept. */
  app.post('/v1/labels', async (c) => {
    const { db, ask, mayRead } = c.get('config');
    if (!ask) return c.json(fail('no_reader', 'Reading photos works only on the online version of Kuya.'), 501);
    if (Number(c.req.header('Content-Length') ?? 0) > MAX_IMAGE) return c.json(fail('too_large', 'That photo is too large.'), 413);
    const body = (await c.req.json().catch(() => null)) as { part?: unknown; image?: unknown } | null;
    const { part, image } = body ?? {};
    if ((part !== 'ingredients' && part !== 'nutrition') || typeof image !== 'string' || image.length > MAX_IMAGE || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,}$/.test(image)) return c.json(fail('invalid_photo', 'That photo could not be read.'), 400);
    if (mayRead && !(await mayRead(c.req.header('CF-Connecting-IP') ?? ''))) return c.json(fail('slow_down', 'That was a lot of photos at once. Wait a minute, then try again.'), 429);
    const [day] = await db.query<{ used: number }>(
      `insert into daily_use (day, what, used) values (current_date, 'photo', 1)
       on conflict (day, what) do update set used = daily_use.used + 1 returning used`);
    if ((day?.used ?? 0) > PHOTOS_PER_DAY) return c.json(fail('daily_limit', 'Kuya has read as many photos as it can today. Please type the details, or try tomorrow.'), 429);
    return c.json(await readLabel(ask, part, image));
  });

  /** Add a product nobody has, or fill in what is missing from one we have. */
  app.post('/v1/products', async (c) => {
    const { db, guarded } = c.get('config');
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    const code = parseBarcode(String(body?.gtin ?? ''));
    const name = text(body?.name, 200);
    if (!body || !code.ok || !name || (body.kind !== 'food' && body.kind !== 'cosmetic')) return c.json(fail('invalid_product', 'A barcode, a name and a type are needed.'), 400);
    const nutrition: Nutrition = {};
    const given = (body.nutrition ?? {}) as Record<string, unknown>;
    for (const k of NUTRIENTS) {
      const v = given[k];
      if (v === undefined || v === null || v === '') continue;
      if (typeof v !== 'number' || !Number.isFinite(v)) return c.json(fail('invalid_product', 'Nutrition figures must be numbers.'), 400);
      nutrition[k] = v;
    }
    const problem = implausible(nutrition);
    if (problem) return c.json(fail('implausible', problem), 400);

    const old = await getProduct(db, code.gtin);
    if (old && (guarded || !old.edited) && evaluate(old.record).score.state === 'scored') return c.json(fail('already_complete', 'We already have full details for this product.'), 409);
    const before = old?.record;
    if (guarded) {
      const [day] = await db.query<{ n: number }>("select count(*)::int as n from product where edited and updated_at > now() - interval '1 day'");
      if ((day?.n ?? 0) >= ADDS_PER_DAY) return c.json(fail('too_many', 'Too many products were added today. Try again tomorrow.'), 429);
    }
    const keep = guarded ? before : undefined;
    const record: ProductRecord = {
      categories: [], additives: [], allergens: [], traces: [], labels: [], countries: [],
      ...before,
      gtin: code.gtin, kind: keep?.kind ?? body.kind, name: keep?.name ?? name, source: 'manual', updatedAt: new Date().toISOString().slice(0, 10),
      brand: keep?.brand ?? text(body.brand, 100) ?? before?.brand,
      quantity: keep?.quantity ?? text(body.quantity, 50) ?? before?.quantity,
      ingredientsText: keep?.ingredientsText ?? text(body.ingredientsText, 8000) ?? before?.ingredientsText,
      nutrition: Object.keys(nutrition).length ? { ...before?.nutrition, ...nutrition, ...keep?.nutrition } : before?.nutrition,
    };
    await saveRows(db, [toRow(record, 1, true)], true);
    await db.query('delete from missing where gtin = $1', [code.gtin]);
    return c.json(evaluate(record), 201);
  });

  return app;
}
