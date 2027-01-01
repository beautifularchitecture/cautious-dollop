import { describeAdditive, dedupeAdditives, findAdditives } from './additives';
import { readAllergens, splitTraces } from './allergens';
import { readCosmeticIngredients } from './cosmetics';
import { METHOD_VERSION, bandFor, missingNutrients, nutrientLevel, scoreCosmetic, scoreFood } from './scoring';
import { completeStaple, findStaple, isPlain } from './staples';
import type { Nutrition, ProductRecord, ProductSummary, ProductView, Score, ScoreGroup, Tier } from './types';

const has = (p: ProductRecord, ...tags: string[]) => tags.some((t) => p.categories.includes(t));

const EXCLUDED: [reason: string, tags: string[], name: RegExp][] = [
  ['We don’t score alcohol. Here are the facts we have.', ['alcoholic-beverages', 'beers', 'wines', 'spirits'], /\b(whisk(?:e)?y|vodka|gin|rum|tequila|lager|pale ale|ipa|prosecco|champagne|shiraz|merlot|chardonnay|sauvignon|pinot|cabernet)\b(?!.*\b(vinegar|sauce|flavou?red|gravy|ball|cake|raisin|marinade)\b)/i],
  ['We don’t score infant formula or baby food. Talk to your child’s doctor or nurse.', ['baby-foods', 'infant-formulas', 'baby-milks', 'follow-on-milks'], /\b(infant formula|follow-on formula|toddler formula|cerelac|nan pro|lactogen)\b/i],
  ['We don’t score supplements or medical foods.', ['dietary-supplements', 'bodybuilding-supplements', 'food-supplements', 'protein-powders', 'vitamins'], /\b(whey protein|protein powder|creatine|multivitamin|pre-?workout|bcaa|mass gainer|(?:capsules|tablets)$)/i],
];

const WATER_NAME = /^(?:natural |pure |still |sparkling |spring |mineral |drinking |alkaline |packaged )*water$/i;
const DRINK_NAME = /\b(juice|cola|soda|soft drink|lemonade|cordial|energy drink|sports drink|iced tea|kombucha|milk ?shake|smoothie|(?:soy|almond|oat|coconut|full cream|skim|lite|light|toned|whole|a2|flavou?red|chocolate) milk|lassi|buttermilk|ginger beer|tonic water|drink)\b/i;
const NOT_DRINK = /\b(powder|mix|chocolate bar|bar|biscuit|cookie|cake|ice ?cream|yogh?urt|sauce|concentrate|condensed|evaporated|block|chips|gummies|lollies)\b/i;

export interface Classification { group: ScoreGroup; reason?: string; assumed: boolean }

export function classify(p: ProductRecord): Classification {
  for (const [reason, tags, name] of EXCLUDED) {
    if (has(p, ...tags) || (p.categories.length === 0 && name.test(p.name))) return { group: 'excluded', reason, assumed: false };
  }
  const n = p.nutrition ?? {};
  const sweet = (n.sugars ?? 0) > 0.5 || (n.energyKj ?? 0) > 20;
  if (!sweet && (has(p, 'waters', 'spring-waters', 'mineral-waters') || WATER_NAME.test(p.name.trim()))) return { group: 'water', assumed: false };
  if (p.categories.length) {
    const dry = has(p, 'beverage-preparations', 'dried-products-to-be-rehydrated', 'coffees', 'teas', 'instant-beverages', 'milk-powders', 'cocoa-and-chocolate-powders');
    if (!dry && has(p, 'beverages', 'milks', 'plant-based-milk-alternatives', 'milk-substitutes', 'dairy-drinks')) return { group: 'beverage', assumed: false };
    if (has(p, 'fats', 'vegetable-oils', 'butters', 'margarines', 'nuts', 'seeds', 'nut-butters', 'peanut-butters', 'creams') && !has(p, 'legumes', 'cereal-grains', 'cereals-and-their-products')) return { group: 'fat', assumed: false };
    return { group: 'general', assumed: false };
  }
  if (DRINK_NAME.test(p.name) && !NOT_DRINK.test(p.name)) return { group: 'beverage', assumed: true };
  if (/\b(oil|butter|ghee|margarine)\b$/i.test(p.name.trim()) && (n.fat ?? 0) > 40) return { group: 'fat', assumed: true };
  return { group: 'general', assumed: true };
}

const SWEETENERS = new Set(['e950', 'e951', 'e952', 'e954', 'e955', 'e957', 'e959', 'e960', 'e961', 'e962', 'e969']);

/** Reject figures that cannot be true, rather than score them. */
export function implausible(n: Nutrition): string | null {
  const grams = [n.fat, n.saturates, n.carbohydrate, n.sugars, n.fibre, n.protein, n.salt];
  if (grams.some((v) => v !== undefined && (v < 0 || v > 100))) return 'A nutrient is above 100 g per 100 g.';
  if (n.energyKj !== undefined && (n.energyKj < 0 || n.energyKj > 3800)) return 'The energy figure is not possible.';
  if (n.saturates !== undefined && n.fat !== undefined && n.saturates > n.fat + 0.5) return 'Saturated fat is higher than total fat.';
  if (n.sugars !== undefined && n.carbohydrate !== undefined && n.sugars > n.carbohydrate + 0.5) return 'Sugars are higher than total carbohydrate.';
  const known = (n.fat ?? 0) * 37 + (n.carbohydrate ?? n.sugars ?? 0) * 17 + (n.protein ?? 0) * 17;
  if (n.energyKj !== undefined && known > 400 && n.energyKj < known * 0.6) return 'The energy figure does not match the nutrients.';
  return null;
}

const blank = (state: Score['state'], notes: string[]): Score => ({
  state, value: null, band: null, method: METHOD_VERSION, contributions: [], additiveDeduction: 0, capped: false, notes,
});

export function evaluate(p: ProductRecord): ProductView {
  const text = p.ingredientsText?.trim() || undefined;
  return p.kind === 'cosmetic' ? evaluateCosmetic(p, text) : evaluateFood(p, text);
}

function evaluateFood(p: ProductRecord, text?: string): ProductView {
  const found = text ? findAdditives(splitTraces(text).ingredients) : [];
  const additives = dedupeAdditives([...p.additives, ...found]);
  const additiveDetails = additives.map(describeAdditive).sort((a, b) => (b.tier ?? -1) - (a.tier ?? -1));
  const { group, reason, assumed } = classify(p);
  const drink = group === 'beverage' || group === 'water';
  const notes: string[] = [];
  let n: Nutrition = { ...p.nutrition };
  // Plain sugar, salt and the like need no ingredient list to be understood.
  const match = group === 'general' ? findStaple(p) : undefined;
  const staple = match && isPlain(match, text) ? match : undefined;
  if (staple) {
    const done = completeStaple(staple, n);
    n = done.nutrition;
    if (done.note) notes.push(done.note);
    if (staple.typical) notes.push('The score is for 100 g. Most people use far less at a time.');
    if (!text) notes.push(`We have no ingredient list. We scored it as plain ${staple.label}, so check the pack for allergens.`);
  }

  const levels: ProductView['levels'] = {};
  for (const key of ['fat', 'saturates', 'sugars', 'salt'] as const) {
    const v = n[key];
    if (v !== undefined) levels[key] = nutrientLevel(key, v, drink);
  }

  let score: Score;
  const problem = implausible(n);
  const missing = missingNutrients(group, n);
  const noNutrition = Object.keys(n).length === 0;
  if (group === 'excluded') score = blank('not_rated', [reason!]);
  else if (problem) score = blank('no_data', [`The nutrition figures look wrong, so there is no score. ${problem}`]);
  else if (missing.length) {
    score = blank(text ? 'ingredients_only' : 'no_data', [noNutrition ? 'We have no nutrition figures for this product.' : `We are missing ${missing.join(', ')}.`]);
  } else {
    if (group !== 'water') {
      if (n.fvl === undefined) {
        const plant = has(p, 'fruit-juices', 'fruits', 'vegetables', 'legumes', 'canned-vegetables', 'frozen-vegetables', 'canned-legumes', 'dried-fruits', 'olive-oils')
          || /\b(100% .*juice|chick ?peas|lentils|kidney beans|extra virgin olive oil)\b/i.test(p.name);
        if (plant) { n.fvl = 90; notes.push('The share of fruit, vegetables or legumes is our estimate from the product type.'); }
      }
      if (n.fibre === undefined) notes.push('Fibre is not given, so it counts as zero.');
      if (assumed && !staple) notes.push(`The product type is not recorded. We treated it as a ${group === 'beverage' ? 'drink' : group === 'fat' ? 'fat or oil' : 'general food'}.`);
    }
    const tiers = additiveDetails.map((a) => a.tier);
    const r = scoreFood({
      group, nutrition: n, cheese: has(p, 'cheeses'),
      redMeat: has(p, 'beef', 'pork', 'hams', 'sausages', 'lamb-meat', 'beef-meat', 'bacon'),
      sweeteners: additives.some((a) => SWEETENERS.has(a)), additiveTiers: tiers,
    });
    const complete = Boolean(text) || group === 'water' || Boolean(staple);
    if (tiers.includes(null)) notes.push('Some additives are not rated yet and did not change the score.');
    if (additives.length) notes.push('Packs do not say how much of each additive is used.');
    score = {
      state: complete ? 'scored' : 'nutrition_only',
      value: complete ? r.value : null,
      band: complete ? bandFor(r.value) : null,
      method: METHOD_VERSION, nutritionValue: r.nutritionValue, points: r.points ?? undefined,
      contributions: r.contributions, additiveDeduction: r.additiveDeduction, capped: r.capped,
      notes: complete ? notes : ['We have no ingredient list, so additives and allergens are unknown.', ...notes],
    };
  }
  return {
    ...p, ...(staple ? { nutrition: n } : {}), additives, score, levels, additiveDetails, cosmeticIngredients: [],
    allergenInfo: readAllergens(text, [...p.allergens, ...(staple?.allergens ?? [])], p.traces), basis: drink ? '100 ml' : '100 g',
  };
}

function evaluateCosmetic(p: ProductRecord, text?: string): ProductView {
  const items = text ? readCosmeticIngredients(text) : [];
  const known = items.filter((i) => i.tier !== null);
  const share = items.length ? known.length / items.length : 0;
  let score: Score;
  if (!items.length) score = blank('no_data', ['We have no ingredient list for this product.']);
  else if (share < 0.6) score = blank('ingredients_only', [`We recognised only ${known.length} of ${items.length} ingredients, which is too few to score.`]);
  else {
    const value = scoreCosmetic(known.map((i) => i.tier as Tier));
    const notes = ['Packs do not say how much of each ingredient is used.', 'The score does not say how well a product works. Keep using sunscreen whatever it scores.'];
    if (known.length < items.length) notes.unshift(`${items.length - known.length} of ${items.length} ingredients are not on our list and were not assessed.`);
    score = { ...blank('scored', notes), value, band: bandFor(value) };
  }
  return {
    ...p, score, levels: {}, additiveDetails: [], cosmeticIngredients: items,
    allergenInfo: { dataAvailable: items.length > 0, contains: [], mayContain: [] }, basis: '100 g',
  };
}

export function summarise(v: ProductView): ProductSummary {
  return { gtin: v.gtin, kind: v.kind, name: v.name, brand: v.brand, quantity: v.quantity, imageUrl: v.imageUrl, score: v.score.value, band: v.score.band };
}
