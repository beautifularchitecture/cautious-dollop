import type { Nutrition, ProductRecord } from './types';

interface Staple {
  label: string;
  /** The whole name, once the brand and describing words are removed. */
  name: RegExp;
  /** What the food itself is made of, per 100 g. Fills gaps and replaces impossible figures. */
  typical?: Nutrition;
  /** Figures of a different food that happens to share the name, such as "Sea Salt" chips. */
  other?: (n: Nutrition) => boolean;
  /** Allergens the food always is or contains. */
  allergens?: string[];
  wrong?: (n: Nutrition) => boolean;
}

const STAPLES: Staple[] = [
  {
    label: 'sugar', name: /^(?:sugar|jaggery|sugar crystals)$/,
    typical: { energyKj: 1700, fat: 0, saturates: 0, carbohydrate: 100, sugars: 100, fibre: 0, protein: 0, salt: 0 },
    other: (n) => (n.fat ?? 0) > 5 || (n.protein ?? 0) > 5,
    wrong: (n) => (n.sugars ?? 100) < 75 || (n.salt ?? 0) > 1 || (n.fat ?? 0) > 2 || (n.protein ?? 0) > 3 || (n.energyKj ?? 1700) < 1300 || (n.carbohydrate ?? 100) < 75 || (n.energyKj ?? 1700) > 1900,
  },
  {
    label: 'salt', name: /^salt(?: flakes| crystals)?$/,
    typical: { energyKj: 0, fat: 0, saturates: 0, carbohydrate: 0, sugars: 0, fibre: 0, protein: 0, salt: 98 },
    other: (n) => (n.fat ?? 0) > 3 || (n.carbohydrate ?? 0) > 10 || (n.energyKj ?? 0) > 200,
    wrong: (n) => (n.salt ?? 98) < 80 || (n.energyKj ?? 0) > 100,
  },
  {
    label: 'honey', name: /^honey$/,
    typical: { energyKj: 1380, fat: 0, saturates: 0, carbohydrate: 82, sugars: 80, fibre: 0, protein: 0.3, salt: 0.03 },
    other: (n) => (n.fat ?? 0) > 5,
    wrong: (n) => (n.sugars ?? 80) < 60 || (n.salt ?? 0) > 1 || (n.fat ?? 0) > 2 || (n.energyKj ?? 1380) < 1100 || (n.carbohydrate ?? 82) < 60 || (n.energyKj ?? 1380) > 1600,
  },
  // These vary, so their own figures are needed; only the ingredient list can be left out.
  { label: 'rice', name: /^rice$/ },
  { label: 'oats', name: /^oats$/, allergens: ['gluten'] },
  { label: 'wheat flour', name: /^(?:plain|wheat|wholemeal|whole wheat) flour$/, allergens: ['gluten'] },
  { label: 'flour', name: /^(?:rice|corn|chickpea|gram) flour$/ },
  { label: 'eggs', name: /^eggs?$/, allergens: ['eggs'] },
];

const DESCRIBING = /\b(?:organic|pure|natural|raw|white|brown|dark|light|soft|caster|castor|granulated|icing|demerara|muscovado|cane|refined|crystal|fine|extra|coarse|ground|sea|rock|table|cooking|iodi[sz]ed|himalayan|pink|kosher|australian|indian|low gi|basmati|jasmine|long grain|medium grain|sona masoori|arborio|sushi|rolled|traditional|quick|steel cut|free range|cage free|barn laid|large|jumbo|x-large|premium|essentials?|value|\d+(?:\.\d+)?\s?(?:kg|g|gm|pack|pk))\b/g;

const NOT_PLAIN = /\b(?:zero|free from|no|less|reduced|sugar[- ]free|salt[- ]free|without|low sugar|low salt|diet|flavou?red?)\b/i;
const OTHER_KIND = ['snacks', 'salty-snacks', 'sweet-snacks', 'beverages', 'chocolates', 'confectioneries', 'biscuits', 'cereals-with-honey', 'sauces', 'desserts', 'dairies', 'meals', 'chips-and-fries'];

export function findStaple(p: ProductRecord): Staple | undefined {
  if (NOT_PLAIN.test(p.name) || p.categories.some((c) => OTHER_KIND.includes(c))) return undefined;
  const tidy = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ®™]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9. -]+/g, ' ').replace(/\s+/g, ' ').trim();
  let name = tidy(p.name);
  for (const b of (p.brand ?? '').split(',').map(tidy)) if (b && !STAPLES.some((s) => s.name.test(b))) name = name.replace(b, ' ');
  // "Brown" and "white" describe sugar and rice; "plain" stays, because it names a flour.
  name = name.replace(DESCRIBING, ' ').replace(/[\s-]+/g, ' ').trim();
  const found = STAPLES.find((s) => s.name.test(name));
  // The category settles it when it names the food; then odd figures are only bad data.
  const sure = p.categories.some((c) => ['sugars', 'honeys', 'salts', 'table-salts'].includes(c));
  return !sure && found?.other?.(p.nutrition ?? {}) ? undefined : found;
}

/** A printed ingredient list decides: a second main ingredient means it is not the plain food. */
export function isPlain(staple: Staple, text: string | undefined): boolean {
  if (!text) return true;
  const first = text.toLowerCase().split(/[.;\n]/)[0]!;
  const parts = first.split(',').map((x) => x.trim()).filter(Boolean);
  const same: Record<string, RegExp> = { sugar: /sugar|molasses|jaggery|cane/, salt: /salt|iod|sodium|potassium|anti|ins|agent|\d{3}|magnesium|calcium/, honey: /honey/ };
  const own = same[staple.label];
  return own ? parts.every((x) => own.test(x)) : true;
}

export function completeStaple(staple: Staple, n: Nutrition): { nutrition: Nutrition; note?: string } {
  if (!staple.typical) return { nutrition: n };
  if (staple.wrong!(n)) return { nutrition: { ...staple.typical }, note: `The recorded figures can’t be right for ${staple.label}, so we used typical ones.` };
  const gaps = (['energyKj', 'sugars', 'saturates', 'salt'] as const).some((k) => n[k] === undefined);
  const nutrition = { ...staple.typical, ...n };
  // A filled-in figure must not contradict a printed one.
  if (n.sugars === undefined) nutrition.sugars = Math.min(nutrition.sugars!, nutrition.carbohydrate!);
  else if (n.carbohydrate === undefined) nutrition.carbohydrate = Math.max(nutrition.carbohydrate!, n.sugars);
  if (n.saturates === undefined) nutrition.saturates = Math.min(nutrition.saturates!, nutrition.fat!);
  else if (n.fat === undefined) nutrition.fat = Math.max(nutrition.fat!, n.saturates);
  return { nutrition, note: gaps ? `Some figures are missing, so we used typical ones for ${staple.label}.` : undefined };
}
