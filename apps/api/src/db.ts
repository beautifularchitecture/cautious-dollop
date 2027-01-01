import { METHOD_VERSION, evaluate, summarise, type ProductRecord, type ProductSummary } from '@kuya/core';

export interface Db { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> }

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export interface Row {
  gtin: string; kind: string; name: string; search: string; category: string | null; countries: string[];
  popularity: number; score: number | null; method: string; record: ProductRecord; edited: boolean;
}

export function toRow(record: ProductRecord, popularity = 0, edited = false): Row {
  const view = evaluate(record);
  return {
    gtin: record.gtin, kind: record.kind, name: record.name, search: ` ${fold(`${record.brand ?? ''} ${record.name}`)}`,
    category: record.categories.at(-1) ?? null, countries: record.countries, popularity,
    score: view.score.value, method: METHOD_VERSION, record, edited,
  };
}

/** Insert or refresh many rows with one statement. Rows we edited ourselves are left alone unless `force`. */
export async function saveRows(db: Db, rows: Row[], force = false): Promise<void> {
  if (!rows.length) return;
  await db.query(
    `insert into product (gtin, kind, name, search, category, countries, popularity, score, method, record, edited)
     select x.gtin, x.kind, x.name, x.search, x.category, coalesce(x.countries, '{}'), x.popularity, x.score, x.method, x.record, x.edited
     from jsonb_to_recordset($1::jsonb) as x(gtin text, kind text, name text, search text, category text, countries text[],
       popularity int, score int, method text, record jsonb, edited boolean)
     on conflict (gtin) do update set kind = excluded.kind, name = excluded.name, search = excluded.search,
       category = excluded.category, countries = excluded.countries, popularity = greatest(product.popularity, excluded.popularity),
       score = excluded.score, method = excluded.method, record = excluded.record, edited = excluded.edited, updated_at = now()
     ${force ? '' : 'where not product.edited'}`,
    [JSON.stringify(rows)],
  );
}

export async function getProduct(db: Db, gtin: string): Promise<{ record: ProductRecord; edited: boolean; category: string | null } | null> {
  const [row] = await db.query<{ record: ProductRecord; edited: boolean; category: string | null }>('select record, edited, category from product where gtin = $1', [gtin]);
  return row ?? null;
}

const summaries = (rows: { record: ProductRecord }[]): ProductSummary[] => rows.map((r) => summarise(evaluate(r.record)));
const likeSafe = (s: string) => s.replace(/[\\%_]/g, '\\$&');

export interface SearchOptions { kind?: string; country?: string; limit: number; offset: number }

/** Every typed word must begin a word in the brand or name, in any order. If nothing matches, tolerate spelling mistakes. */
export async function search(db: Db, text: string, o: SearchOptions): Promise<{ items: ProductSummary[]; corrected: boolean }> {
  const q = fold(text);
  const words = [...new Set(q.split(' ').filter(Boolean))].slice(0, 8);
  if (!words.length) return { items: [], corrected: false };
  const params: unknown[] = [o.limit, o.offset];
  const use = (v: unknown) => `$${params.push(v)}`;
  const filters = () => `${o.kind ? ` and kind = ${use(o.kind)}` : ''}${o.country ? ` and ${use(o.country)} = any(countries)` : ''}`;

  const where = words.map((w) => `search like ${use(`% ${likeSafe(w)}%`)}`).join(' and ') + filters();
  const phrase = use(`% ${likeSafe(q)}%`);
  const exact = use(` ${q}`);
  const exactName = use(q);
  const rows = await db.query<{ record: ProductRecord }>(
    `select record from product where ${where}
     order by (search = ${exact} or lower(name) = ${exactName}) desc, (search like ${phrase}) desc, (countries && '{australia,india}') desc, (score is not null) desc, popularity desc, length(search), gtin
     limit $1 offset $2`, params);
  if (rows.length >= Math.min(3, o.limit) || o.offset > 0 || q.length < 4) return { items: summaries(rows), corrected: false };

  // Each word may be misspelled, but must still resemble a word in the name.
  params.length = 2;
  const terms = words.filter((w) => w.length >= 3).map((w) => `word_similarity(${use(w)}, search)`);
  if (!terms.length) return { items: summaries(rows), corrected: false };
  const fuzzy = await db.query<{ record: ProductRecord }>(
    `select record from product where ${terms.map((t) => `${t} >= 0.4`).join(' and ')} ${filters()}
     order by ${terms.join(' + ')} desc, popularity desc, gtin limit $1 offset $2`, params);
  const seen = new Set(rows.map((r) => r.record.gtin));
  const extra = fuzzy.filter((r) => !seen.has(r.record.gtin));
  return { items: summaries([...rows, ...extra]).slice(0, o.limit), corrected: rows.length === 0 && extra.length > 0 };
}

export async function alternatives(db: Db, record: ProductRecord, score: number, country?: string): Promise<ProductSummary[]> {
  const category = record.categories.at(-1);
  if (!category) return [];
  const rows = await db.query<{ record: ProductRecord }>(
    `select record from product where category = $1 and kind = $2 and score >= $3 and gtin <> $4
     and ($5::text is null or $5 = any(countries)) order by popularity desc, score desc, gtin limit 12`,
    [category, record.kind, Math.min(100, score + 15), record.gtin, country ?? null]);
  const seen = new Set<string>();
  return summaries(rows).filter((s) => { const k = fold(s.name); return seen.has(k) ? false : (seen.add(k), true); }).slice(0, 5);
}
