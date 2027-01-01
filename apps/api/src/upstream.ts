import { displayBarcode, fromOpenFacts, type Kind, type ProductRecord } from '@kuya/core';
import type { Db } from './db';

const FIELDS = 'code,product_type,product_name,product_name_en,generic_name,brands,quantity,categories_tags,ingredients_text,ingredients_text_en,additives_tags,allergens_tags,traces_tags,labels_tags,nova_group,nutriments,image_front_small_url,countries_tags,last_modified_t';
const PER_MINUTE = 12;

export type Lookup = { status: 'found'; record: ProductRecord } | { status: 'unknown' } | { status: 'busy' };

/** Ask Open Food Facts and its sister sites for one barcode, staying under their limit of 15 a minute. */
export async function lookUpstream(db: Db, gtin: string, userAgent: string, fetcher: typeof fetch = fetch): Promise<Lookup> {
  const [known] = await db.query("select 1 from missing where gtin = $1 and checked_at > now() - interval '1 day'", [gtin]);
  if (known) return { status: 'unknown' };
  const [use] = await db.query<{ used: number }>(
    `insert into upstream_use (minute, used) values (date_trunc('minute', now()), 1)
     on conflict (minute) do update set used = upstream_use.used + 1 returning used`);
  if ((use?.used ?? 0) > PER_MINUTE) return { status: 'busy' };

  let body: { status?: number | string; product?: Record<string, unknown> };
  try {
    const res = await fetcher(`https://world.openfoodfacts.org/api/v2/product/${displayBarcode(gtin)}.json?product_type=all&fields=${FIELDS}`, {
      headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(6000),
    });
    if (res.status !== 404 && !res.ok) return { status: 'busy' };
    body = (await res.json()) as typeof body;
  } catch {
    return { status: 'busy' };
  }
  const type = body.product?.product_type;
  const kind: Kind | null = type === 'beauty' ? 'cosmetic' : type === undefined || type === 'food' ? 'food' : null;
  const record = body.product && kind ? fromOpenFacts({ ...body.product, code: displayBarcode(gtin) }, kind) : null;
  if (record) return { status: 'found', record: { ...record, gtin } };
  await db.query('insert into missing (gtin) values ($1) on conflict (gtin) do update set checked_at = now()', [gtin]);
  return { status: 'unknown' };
}
