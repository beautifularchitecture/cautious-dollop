/** Turn the preview build into a page that works from any folder, with a sample of products. Run after `npm run build:demo`. */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openLocal } from '../apps/api/src/local-db';

const root = fileURLToPath(new URL('..', import.meta.url));
const from = `${root}apps/mobile/dist-demo/`;
const out = `${root}apps/mobile/dist-preview/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}data`, { recursive: true });
mkdirSync(`${out}app`, { recursive: true });

const relative = (s: string) => s.replaceAll('/_expo/static/js/web/', 'app/').replace(/(["'`])\/assets\/[^"'`]*/g, '$1assets');
for (const f of readdirSync(`${from}_expo/static/js/web`)) if (f.endsWith('.js')) writeFileSync(`${out}app/${f}`, relative(readFileSync(`${from}_expo/static/js/web/${f}`, 'utf8')));
cpSync(`${from}zxing_reader.wasm`, `${out}zxing_reader.wasm`);
const about = 'Kuya is a product scanner for food and cosmetics, similar to Yuka. Type a name or barcode, or choose a photo of a barcode, to see a score out of 100, the reasons, nutrients, additives and allergens. This preview holds a sample of products sold in Australia and India. Light phone-style screens with teal buttons and coloured score rings.';
writeFileSync(`${out}index.html`, relative(readFileSync(`${from}index.html`, 'utf8'))
  .replace(/<link rel="(?:manifest|apple-touch-icon|icon|shortcut icon)"[^>]*>/g, '').replace(', viewport-fit=cover', '')
  .replace('<title>Kuya</title>', `<title>Kuya preview</title><meta name="claude:search" content="${about}">`));

const db = await openLocal(process.env.KUYA_DATA ?? `${root}apps/api/.data/db`);
const pick = (where: string, limit: number) => db.query<{ record: Record<string, unknown> }>(`select record from product where ${where} and countries && '{australia,india}' order by popularity desc, gtin limit ${limit}`);
const rows = [
  ...(await pick("kind = 'food' and score is not null and 'australia' = any(countries)", 3000)),
  ...(await pick("kind = 'food' and score is not null and 'india' = any(countries)", 1800)),
  ...(await pick("kind = 'food' and score is null and record ? 'nutrition'", 700)),
  ...(await pick("kind = 'cosmetic' and score is not null", 1400)),
];
const seen = new Set<unknown>();
const slim = rows.map((r) => r.record).filter((r) => !seen.has(r.gtin) && seen.add(r.gtin)).map(({ imageUrl, ...r }) => {
  for (const k of Object.keys(r)) if (Array.isArray(r[k]) && !(r[k] as unknown[]).length) delete r[k];
  if (Array.isArray(r.countries)) r.countries = (r.countries as string[]).filter((c) => c === 'australia' || c === 'india');
  delete r.labels;
  return r;
});
writeFileSync(`${out}data/products.json`, `[\n${slim.map((r) => JSON.stringify(r)).join(',\n')}\n]`);
console.log(slim.length, 'products');
process.exit(0);
