import { allergenFromTag } from './allergens';
import { parseBarcode } from './barcode';
import type { Kind, Nutrition, ProductRecord } from './types';

const bare = (t: string) => t.trim().replace(/^en:/, '');
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',') : []).filter(Boolean);
const num = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : undefined;
};
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** `get` reads a nutrient by its Open Food Facts name, e.g. `saturated-fat`. */
export function readNutrition(get: (name: string) => unknown): Nutrition | undefined {
  const sodium = num(get('sodium'));
  const kcal = num(get('energy-kcal'));
  const n: Nutrition = {
    energyKj: num(get('energy-kj')) ?? num(get('energy')) ?? (kcal === undefined ? undefined : Math.round(kcal * 4.184)),
    fat: num(get('fat')), saturates: num(get('saturated-fat')), carbohydrate: num(get('carbohydrates')),
    sugars: num(get('sugars')), fibre: num(get('fiber')), protein: num(get('proteins')),
    salt: num(get('salt')) ?? (sodium === undefined ? undefined : Math.round(sodium * 2500) / 1000),
    fvl: num(get('fruits-vegetables-legumes')) ?? num(get('fruits-vegetables-legumes-estimate-from-ingredients')),
  };
  for (const k of Object.keys(n) as (keyof Nutrition)[]) if (n[k] === undefined) delete n[k];
  return Object.keys(n).length ? n : undefined;
}

/** One product from the Open Food Facts or Open Beauty Facts API or CSV export. Null when it has no usable name or barcode. */
export function fromOpenFacts(row: Record<string, unknown>, kind: Kind): ProductRecord | null {
  const code = parseBarcode(String(row.code ?? '').padStart(8, '0'));
  const name = str(row.product_name_en) ?? str(row.product_name) ?? str(row.generic_name);
  if (!code.ok || !name) return null;
  const nutriments = (row.nutriments ?? {}) as Record<string, unknown>;
  const ids = (v: unknown) => [...new Set(list(v).map(allergenFromTag).filter((x): x is string => x !== null))];
  const modified = num(row.last_modified_t);
  return {
    gtin: code.gtin, kind, name,
    brand: str(row.brands)?.split(',')[0]?.trim() ?? str(row.brands_en)?.split(',')[0]?.trim(),
    quantity: str(row.quantity),
    categories: list(row.categories_tags).map(bare),
    ingredientsText: str(row.ingredients_text_en) ?? str(row.ingredients_text),
    additives: list(row.additives_tags).map(bare),
    allergens: ids(row.allergens_tags), traces: ids(row.traces_tags),
    labels: list(row.labels_tags).map(bare).slice(0, 12),
    nova: num(row.nova_group) ?? num(row.nova_groups),
    nutrition: kind === 'food' ? readNutrition((k) => nutriments[`${k}_100g`] ?? row[`${k}_100g`]) : undefined,
    imageUrl: str(row.image_front_small_url) ?? str(row.image_small_url),
    countries: list(row.countries_tags).map(bare),
    source: kind === 'food' ? 'off' : 'obf',
    updatedAt: modified ? new Date(modified * 1000).toISOString().slice(0, 10) : undefined,
  };
}
