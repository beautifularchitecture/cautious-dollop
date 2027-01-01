/** Cut exports down to the rows and columns the import uses: tsx tools/pack-data.mts food|cosmetic in.csv.gz out.csv.gz */
import { createReadStream, createWriteStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import { fromOpenFacts, type Kind } from '../packages/core/src/index';

const [kind, from, to] = process.argv.slice(2) as [Kind, string, string];
const KEEP = ['code', 'product_name', 'product_name_en', 'generic_name', 'brands', 'brands_en', 'quantity', 'categories_tags', 'ingredients_text', 'ingredients_text_en', 'additives_tags', 'allergens', 'allergens_tags', 'traces_tags', 'labels_tags', 'nova_group', 'image_small_url', 'image_front_small_url', 'countries_tags', 'last_modified_t', 'unique_scans_n',
  ...['energy-kj', 'energy-kcal', 'energy', 'fat', 'saturated-fat', 'carbohydrates', 'sugars', 'fiber', 'proteins', 'salt', 'sodium', 'fruits-vegetables-legumes', 'fruits-vegetables-legumes-estimate-from-ingredients'].map((n) => `${n}_100g`)];

async function* trimmed() {
  let header: string[] | null = null;
  let keep: number[] = [];
  for await (const line of createInterface({ input: createReadStream(from).pipe(createGunzip()), crlfDelay: Infinity })) {
    const cells = line.split('\t');
    if (!header) { header = cells; keep = header.flatMap((h, i) => (KEEP.includes(h) ? [i] : [])); yield `${keep.map((i) => header![i]).join('\t')}\n`; continue; }
    if (cells.length !== header.length) continue;
    const row = Object.fromEntries(header.map((h, i) => [h, cells[i]]));
    if (kind === 'food' && !/en:(australia|india)(,|$)/.test(row.countries_tags ?? '')) continue;
    const record = fromOpenFacts(row, kind);
    if (!record || (!record.ingredientsText && !record.nutrition)) continue;
    yield `${keep.map((i) => cells[i]).join('\t')}\n`;
  }
}
await pipeline(Readable.from(trimmed()), createGzip({ level: 9 }), createWriteStream(to));
