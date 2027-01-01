import { evaluate, implausible, parseBarcode, summarise, type ProductRecord, type ProductView } from '@kuya/core';
import type { Api } from './api';

/** Preview build: the same scoring and screens, with a sample of products loaded from a file and no server. */
interface Entry { record: ProductRecord; search: string; view?: ProductView }
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const entry = (record: ProductRecord): Entry => ({ record, search: ` ${fold(`${record.brand ?? ''} ${record.name}`)}` });

let loading: Promise<Entry[]> | null = null;
const all = () => (loading ??= fetch('data/products.json').then((r) => r.json()).then((rows: Partial<ProductRecord>[]) =>
  rows.map((r) => entry({ categories: [], additives: [], allergens: [], traces: [], labels: [], countries: [], source: 'off', ...r } as ProductRecord))));
const view = (e: Entry) => (e.view ??= evaluate(e.record));

/** Smallest number of edits between `word` and any word beginning in `text`. */
function distance(word: string, text: string): number {
  let best = Infinity;
  for (const t of text.trim().split(' ')) {
    const target = t.slice(0, word.length + 1);
    let prev = Array.from({ length: target.length + 1 }, (_, i) => i);
    for (let i = 1; i <= word.length; i++) {
      const row = [i];
      for (let j = 1; j <= target.length; j++) row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (word[i - 1] === target[j - 1] ? 0 : 1));
      prev = row;
    }
    best = Math.min(best, ...prev.slice(-2));
  }
  return best;
}

export const demo: Api = {
  async signIn() { return 'ok'; },
  async lookup(code, format) {
    const parsed = parseBarcode(code, format);
    if (!parsed.ok) return { kind: parsed.reason === 'in_store_code' ? 'in_store' : 'invalid' };
    const hit = (await all()).find((e) => e.record.gtin === parsed.gtin);
    return hit ? { kind: 'found', view: view(hit) } : { kind: 'not_found' };
  },
  async search(q, o) {
    const text = fold(q);
    const words = text.split(' ').filter(Boolean);
    if (!words.length) return { items: [], corrected: false };
    const pool = (await all()).filter((e) => (!o.kind || e.record.kind === o.kind) && (!o.country || o.country === 'all' || e.record.countries.includes(o.country)));
    const limit = o.limit ?? 20;
    const rank = (e: Entry) => (e.search === ` ${text}` || fold(e.record.name) === text ? 0 : e.search.includes(` ${text}`) ? 1 : 2);
    const hits = pool.filter((e) => words.every((w) => e.search.includes(` ${w}`)));
    hits.sort((a, b) => rank(a) - rank(b)); // the file is already in order of popularity
    if (hits.length || text.length < 4) return { items: hits.slice(0, limit).map((e) => summarise(view(e))), corrected: false };
    const near = pool.filter((e) => words.every((w) => e.search.includes(` ${w}`) || (w.length >= 4 && distance(w, e.search) <= (w.length > 7 ? 2 : 1))));
    return { items: near.slice(0, limit).map((e) => summarise(view(e))), corrected: near.length > 0 };
  },
  async alternatives(gtin, country) {
    const list = await all();
    const me = list.find((e) => e.record.gtin === gtin);
    const category = me?.record.categories.at(-1);
    const score = me && view(me).score.value;
    if (!me || !category || score === null || score === undefined) return [];
    const seen = new Set<string>();
    return list.filter((e) => e !== me && e.record.categories.at(-1) === category && (!country || country === 'all' || e.record.countries.includes(country)))
      .map((e) => summarise(view(e))).filter((s) => (s.score ?? 0) >= score + 15 && !seen.has(fold(s.name)) && seen.add(fold(s.name))).slice(0, 5);
  },
  async readLabel() { throw new Error('Not in the preview.'); },
  async add(p) {
    const code = parseBarcode(p.gtin);
    const problem = p.nutrition && implausible(p.nutrition);
    if (!code.ok) return { error: 'That barcode is not complete. Check the numbers.' };
    if (problem) return { error: problem };
    const list = await all();
    const at = list.findIndex((e) => e.record.gtin === code.gtin);
    const e = entry({ categories: [], additives: [], allergens: [], traces: [], labels: [], countries: [], ...list[at]?.record, ...p, gtin: code.gtin, source: 'manual' });
    if (at >= 0) list[at] = e; else list.unshift(e);
    return { view: view(e) };
  },
};
