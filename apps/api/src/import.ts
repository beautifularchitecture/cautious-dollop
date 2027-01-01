/**
 * Load products from the Open Food Facts and Open Beauty Facts CSV exports.
 *   npm run import -w @kuya/api -- [--food file.csv.gz] [--beauty file.csv.gz] [--all]
 * Without files it streams the live exports (about 1.6 GB, nothing is kept on disk).
 * Writes to DATABASE_URL (Neon) when set, otherwise to the local database.
 * Only products sold in Australia or India are kept, unless --all is given.
 */
import { createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';
import { neon } from '@neondatabase/serverless';
import { fromOpenFacts, type Kind } from '@kuya/core';
import { saveRows, toRow, type Db, type Row } from './db';
import { SCHEMA, openLocal } from './local-db';

const BASE = 'https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com';
const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
const all = process.argv.includes('--all');

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url) return openLocal(process.env.KUYA_DATA ?? fileURLToPath(new URL('../.data/db', import.meta.url)));
  const sql = neon(url);
  for (const s of SCHEMA.replace(/--.*$/gm, '').split(';').map((x) => x.trim()).filter(Boolean)) await sql.query(s);
  return { query: async <T>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[] };
}

export async function* readExport(source: NodeJS.ReadableStream): AsyncGenerator<Record<string, string>> {
  const lines = createInterface({ input: source.pipe(createGunzip()), crlfDelay: Infinity });
  let header: string[] | null = null;
  for await (const line of lines) {
    const cells = line.split('\t');
    if (!header) { header = cells; continue; }
    if (cells.length !== header.length) continue;
    const row: Record<string, string> = {};
    header.forEach((h, i) => { if (cells[i]) row[h] = cells[i]!; });
    yield row;
  }
}

async function source(kind: Kind): Promise<NodeJS.ReadableStream> {
  const file = arg(kind === 'food' ? 'food' : 'beauty');
  if (file) return createReadStream(file);
  const res = await fetch(`${BASE}/en.${kind === 'food' ? 'openfoodfacts' : 'openbeautyfacts'}.org.products.csv.gz`);
  if (!res.ok || !res.body) throw new Error(`Download failed: ${res.status}`);
  return Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]);
}

const db = await open();
for (const kind of ['food', 'cosmetic'] as const) {
  let batch = new Map<string, Row>();
  let kept = 0;
  const flush = async () => { await saveRows(db, [...batch.values()]); kept += batch.size; batch = new Map(); };
  for await (const row of readExport(await source(kind))) {
    // Cosmetics are few enough to keep them all; that also finds imported brands.
    if (kind === 'food' && !all && !/en:(australia|india)(,|$)/.test(row.countries_tags ?? '')) continue;
    const record = fromOpenFacts(row, kind);
    if (!record) continue;
    if (!record.ingredientsText && !record.nutrition) continue; // nothing to show
    batch.set(record.gtin, toRow(record, Number(row.unique_scans_n ?? 0) || 0));
    if (batch.size >= 500) await flush();
  }
  await flush();
  console.log(`${kind}: ${kept} products`);
}
const [size] = await db.query<{ size: string }>("select pg_size_pretty(pg_database_size(current_database())) as size");
console.log('database size', size?.size);
process.exit(0);
