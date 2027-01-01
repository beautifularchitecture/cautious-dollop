import { beforeAll, describe, expect, it } from 'vitest';
import type { ProductRecord } from '@kuya/core';
import { createApp } from '../src/app';
import { saveRows, toRow, type Db } from '../src/db';
import { openLocal } from '../src/local-db';

let db: Db;
let upstream: (url: string) => Response | Promise<Response> = () => new Response('{}', { status: 404 });
let calls = 0;
const codes = ['friend-one-code', 'friend-two-code'];
const make = () => createApp(() => ({ db, codes, userAgent: 'test', fetcher: (async (u: string) => { calls++; return upstream(u); }) as unknown as typeof fetch }));
const call = (path: string, init: RequestInit = {}, code = codes[0]!) => make().request(path, { ...init, headers: { Authorization: `Bearer ${code}`, 'Content-Type': 'application/json' } });
const post = (body: unknown) => call('/v1/products', { method: 'POST', body: JSON.stringify(body) });
const product = (gtin: string, name: string, o: Partial<ProductRecord> = {}): ProductRecord => ({ gtin, kind: 'food', name, categories: ['hazelnut-spreads'], additives: [], allergens: [], traces: [], labels: [], countries: ['australia'], source: 'off', ingredientsText: 'Sugar, hazelnuts, skim milk powder', nutrition: { energyKj: 2250, fat: 31, saturates: 10, sugars: 56, salt: 0.1 }, ...o });

beforeAll(async () => {
  db = await openLocal();
  await saveRows(db, [
    toRow(product('09300675024235', 'Chocolate Hazelnut Spread', { brand: 'Acme' }), 50),
    toRow(product('00036000291452', 'Better Hazelnut Spread', { nutrition: { energyKj: 1000, fat: 10, saturates: 1, sugars: 3, salt: 0.1, protein: 12, fibre: 8 } }), 5),
    toRow(product('00000096385074', 'Café Crème Biscuits', { countries: ['india'], categories: ['biscuits'] }), 3),
  ]);
});

describe('access', () => {
  it('needs a valid invite code', async () => {
    expect((await call('/v1/session', {}, 'wrong')).status).toBe(401);
    expect((await call('/v1/session', {}, '')).status).toBe(401);
    expect((await call('/v1/session', {}, codes[1])).status).toBe(200);
  });
});

describe('search', () => {
  const names = async (q: string) => ((await (await call(`/v1/search?${q}`)).json()) as { items: { name: string }[] }).items.map((i) => i.name);
  it('finds by the first few letters, in any word order', async () => {
    expect(await names('q=cho')).toEqual(['Chocolate Hazelnut Spread']);
    expect(await names('q=haz%20acm')).toEqual(['Chocolate Hazelnut Spread']);
    expect(await names('q=spr')).toEqual(['Chocolate Hazelnut Spread', 'Better Hazelnut Spread']);
  });
  it('finds the exact name, ignoring accents and case', async () => {
    expect(await names('q=cafe%20creme%20BISCUITS')).toEqual(['Café Crème Biscuits']);
  });
  it('tolerates spelling mistakes', async () => {
    expect((await names('q=choclate'))[0]).toBe('Chocolate Hazelnut Spread');
  });
  it('filters by country and treats symbols as text', async () => {
    expect(await names('q=spread&country=india')).toEqual([]);
    expect(await names('q=%25%25')).toEqual([]);
    expect(await names("q='%3B%20drop%20table%20product")).toEqual([]);
  });
});

describe('lookup', () => {
  it('returns a stored product with its score', async () => {
    const r = await call('/v1/products/9300675024235');
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ name: 'Chocolate Hazelnut Spread', score: { state: 'scored', band: 'poor' }, allergenInfo: { contains: ['milk', 'nuts'] } });
  });
  it('explains bad and shop-printed codes', async () => {
    expect((await call('/v1/products/9300675024236')).status).toBe(400);
    expect((await call('/v1/products/2000000000008')).status).toBe(422);
  });
  it('asks Open Food Facts, then remembers the answer', async () => {
    upstream = () => Response.json({ product: { product_type: 'food', product_name: 'New Thing', ingredients_text: 'Milk' } });
    calls = 0;
    expect(await (await call('/v1/products/4006381333931')).json()).toMatchObject({ name: 'New Thing', gtin: '04006381333931' });
    await call('/v1/products/4006381333931');
    expect(calls).toBe(1);
  });
  it('says "not found" only when it really is', async () => {
    upstream = () => new Response('{"status":0}', { status: 404 });
    calls = 0;
    expect((await call('/v1/products/5901234123457')).status).toBe(404);
    expect((await call('/v1/products/5901234123457')).status).toBe(404);
    expect(calls).toBe(1);
    upstream = () => new Response('busy', { status: 503 });
    expect((await call('/v1/products/0012345678905')).status).toBe(202);
  });
  it('stays under the Open Food Facts limit', async () => {
    await db.query('update upstream_use set used = 12');
    calls = 0;
    expect((await call('/v1/products/0012345678905')).status).toBe(202);
    expect(calls).toBe(0);
    await db.query('delete from upstream_use');
  });
  it('suggests better products of the same type', async () => {
    const r = (await (await call('/v1/products/9300675024235/alternatives')).json()) as { items: { name: string }[] };
    expect(r.items.map((i) => i.name)).toEqual(['Better Hazelnut Spread']);
  });
});

describe('adding products', () => {
  const body = { gtin: '5901234123457', kind: 'food', name: 'Family Biscuits', ingredientsText: 'Wheat flour, sugar, butter', nutrition: { energyKj: 2000, fat: 20, saturates: 10, sugars: 25, salt: 0.5 } };
  it('saves, scores and finds a new product', async () => {
    expect((await post(body)).status).toBe(201);
    expect(await (await call('/v1/products/5901234123457')).json()).toMatchObject({ name: 'Family Biscuits', score: { state: 'scored' }, allergenInfo: { contains: ['gluten'] } });
  });
  it('is not overwritten by a later import', async () => {
    await saveRows(db, [toRow(product('05901234123457', 'Imported name'))]);
    expect(await (await call('/v1/products/5901234123457')).json()).toMatchObject({ name: 'Family Biscuits' });
  });
  it('refuses impossible figures, bad input and complete products', async () => {
    expect((await post({ ...body, nutrition: { fat: 5, saturates: 50 } })).status).toBe(400);
    expect((await post({ ...body, nutrition: { fat: 'lots' } })).status).toBe(400);
    expect((await post({ ...body, name: ' ' })).status).toBe(400);
    expect((await call('/v1/products', { method: 'POST', body: 'not json' })).status).toBe(400);
    expect((await post({ ...body, gtin: '9300675024235' })).status).toBe(409);
  });
  it('keeps allergens already declared when details are added', async () => {
    await saveRows(db, [toRow(product('00012345678905', 'Partial', { ingredientsText: undefined, allergens: ['milk'] }))]);
    const r = await (await post({ ...body, gtin: '0012345678905', ingredientsText: 'Sugar' })).json();
    expect(r).toMatchObject({ allergenInfo: { contains: ['milk'] } });
  });
});

describe('open to anyone', () => {
  const open = (path: string, init: RequestInit = {}) => createApp(() => ({ db, codes: [], open: true, guarded: true, userAgent: 'test' })).request(path, init);
  const add = (body: unknown) => open('/v1/products', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  it('needs no code', async () => {
    expect((await open('/v1/session')).status).toBe(200);
    expect((await open('/v1/search?q=hazel')).status).toBe(200);
  });
  it('lets a visitor fill gaps but not change what is there', async () => {
    await saveRows(db, [toRow(product('00012345678912', 'Real name', { brand: 'Real', ingredientsText: undefined, allergens: ['milk'] }))]);
    const r = await (await add({ gtin: '0012345678912', kind: 'cosmetic', name: 'Rude name', brand: 'Fake', ingredientsText: 'Sugar, skim milk powder', nutrition: { sugars: 1 } })).json();
    expect(r).toMatchObject({ kind: 'food', name: 'Real name', brand: 'Real', source: 'manual', nutrition: { sugars: 56 }, allergenInfo: { contains: ['milk'] } });
    expect((await add({ gtin: '0012345678912', kind: 'food', name: 'x', ingredientsText: 'Water' })).status).toBe(409);
  });
  it('stops after the daily limit', async () => {
    await db.query("insert into product (gtin, kind, name, search, method, record, edited) select lpad((900000 + n)::text, 14, '0'), 'food', 'x', ' x', 't', '{}', true from generate_series(1, 200) n");
    expect((await add({ gtin: '4006381333931', kind: 'food', name: 'One more' })).status).toBe(429);
    await db.query("delete from product where method = 't'");
  });
});

describe('log', () => {
  it('notes openings and lookups with the product, and nothing else', async () => {
    const seen: unknown[] = [];
    const app = createApp(() => ({ db, codes: [], open: true, userAgent: 'test', log: (e) => seen.push(e), fetcher: (async () => new Response('{}', { status: 404 })) as unknown as typeof fetch }));
    for (const path of ['session', 'products/9300675024235', 'products/9312345678907', 'search?q=cho', 'products/123']) await app.request(`/v1/${path}`, { headers: { 'CF-Connecting-IP': '203.0.113.7' } });
    expect(seen).toEqual([
      { event: 'open', ip: '203.0.113.7' },
      { event: 'lookup', ip: '203.0.113.7', item: '9300675024235', result: 'found', name: 'Chocolate Hazelnut Spread', brand: 'Acme', quantity: undefined, kind: 'food', category: 'hazelnut-spreads', score: expect.any(Number), rating: expect.any(String), additives: 0, allergens: 'milk, nuts' },
      { event: 'lookup', ip: '203.0.113.7', item: '9312345678907', result: 'not_found' },
    ]);
  });
});

describe('label photos', () => {
  const image = `data:image/jpeg;base64,${'A'.repeat(200)}`;
  const send = (body: unknown, o: Partial<Parameters<typeof createApp>[0] extends (e: unknown) => infer C ? C : never> = {}) =>
    createApp(() => ({ db, codes: [], open: true, userAgent: 'test', ...o })).request('/v1/labels', { method: 'POST', body: JSON.stringify(body) });
  const says = (content: string) => async () => ({ choices: [{ message: { content } }] });
  it('reads a table and an ingredient list, even inside a code block', async () => {
    const table = '```json\n{"headings":["Per serve","Per 100g"],"rows":[{"name":"Sugars","cells":["5g","20g"]}]}\n```';
    expect(await (await send({ part: 'nutrition', image }, { ask: says(table) })).json()).toEqual({ nutrition: { sugars: 20 } });
    expect(await (await send({ part: 'ingredients', image }, { ask: says('{"ingredients":"Sugar, salt","allergens":""}') })).json()).toEqual({ ingredients: { text: 'Sugar, salt', unclear: 0 }, cutOff: false });
    expect(await (await send({ part: 'ingredients', image }, { ask: says('Sorry, I cannot') })).json()).toEqual({ ingredients: null, cutOff: false });
    expect(await (await send({ part: 'ingredients', image }, { ask: says('{"ingredients":"Sugar, sa","allergens":"","cut_off":true}') })).json()).toMatchObject({ cutOff: true });
  });
  it('refuses other files, and limits use', async () => {
    const ask = says('{}');
    expect((await send({ part: 'nutrition', image })).status).toBe(501);
    for (const bad of ['https://example.com/a.jpg', 'data:text/html;base64,AAAA', `${image}"`]) expect((await send({ part: 'nutrition', image: bad }, { ask })).status).toBe(400);
    expect((await send({ part: 'nutrition', image }, { ask, mayRead: async () => false })).status).toBe(429);
    await db.query("update daily_use set used = 400 where what = 'photo'");
    expect((await send({ part: 'nutrition', image }, { ask })).status).toBe(429);
    await db.query('delete from daily_use');
  });
});
