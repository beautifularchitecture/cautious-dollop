import { describe, expect, it } from 'vitest';
import { describeAdditive, dedupeAdditives, evaluate, expandUpcE, findAdditives, fromOpenFacts, implausible, matchProfile, parseBarcode, readAllergens, readCosmeticIngredients, scoreCosmetic, scoreFood, type FoodInput, type ProductRecord, type Tier } from '../src';

const food = (o: Partial<ProductRecord> = {}): ProductRecord => ({ gtin: '00000000000000', kind: 'food', name: 'Test', categories: ['snacks'], additives: [], allergens: [], traces: [], labels: [], countries: [], source: 'manual', ...o });

describe('barcodes', () => {
  it('normalises every format to 14 digits', () => {
    expect(parseBarcode('9300675024235')).toEqual({ ok: true, gtin: '09300675024235' });
    expect(parseBarcode('036000291452')).toEqual({ ok: true, gtin: '00036000291452' });
    expect(parseBarcode('96385074')).toEqual({ ok: true, gtin: '00000096385074' });
    expect(expandUpcE('04252614')).toBe('042100005264');
    expect(parseBarcode('04252614', 'upc_e')).toEqual({ ok: true, gtin: '00042100005264' });
  });
  it('rejects wrong check digits and letters', () => {
    expect(parseBarcode('9300675024236')).toEqual({ ok: false, reason: 'invalid_barcode' });
    expect(parseBarcode('abc')).toEqual({ ok: false, reason: 'invalid_barcode' });
  });
  it('recognises codes printed in the shop', () => {
    expect(parseBarcode('2000000000008')).toEqual({ ok: false, reason: 'in_store_code' });
  });
});

describe('food score: examples in doc/scoring.md', () => {
  const n = (energyKj: number, sugars: number, fat: number, saturates: number, salt: number, fibre: number, protein: number, fvl = 0) => ({ energyKj, sugars, fat, saturates, salt, fibre, protein, fvl });
  const rows: [string, Partial<FoodInput>, number][] = [
    ['oats', { nutrition: n(1550, 1, 7, 1.2, 0.02, 9, 13) }, 97],
    ['yoghurt', { nutrition: n(270, 4.5, 3.5, 2.3, 0.12, 0, 4) }, 65],
    ['bread', { nutrition: n(980, 3.5, 2.5, 0.5, 1, 7, 10), additiveTiers: [1] }, 81],
    ['hazelnut spread', { nutrition: n(2250, 56, 31, 10.6, 0.1, 0, 6.3), additiveTiers: [1] }, 8],
    ['cola', { group: 'beverage', nutrition: n(180, 10.6, 0, 0, 0, 0, 0), additiveTiers: [1, 2] }, 7],
    ['diet cola', { group: 'beverage', nutrition: n(2, 0, 0, 0, 0.02, 0, 0), sweeteners: true, additiveTiers: [1, 1, 2] }, 43],
    ['orange juice', { group: 'beverage', nutrition: n(180, 8.5, 0, 0, 0, 0.5, 0.7, 100) }, 55],
    ['olive oil', { group: 'fat', nutrition: n(3700, 0, 100, 14, 0, 0, 0, 100) }, 69],
    ['butter', { group: 'fat', nutrition: n(3060, 0.6, 82, 52, 0.03, 0, 0.7) }, 23],
    ['ham', { nutrition: n(450, 0.8, 3, 1.1, 1.9, 0, 20), redMeat: true, additiveTiers: [3, 1] }, 21],
    ['cheddar', { nutrition: n(1720, 0.1, 34.9, 21.7, 1.8, 0, 25), cheese: true }, 30],
    ['sugar', { nutrition: n(1700, 100, 0, 0, 0, 0, 0) }, 23],
    ['chickpeas', { nutrition: n(500, 0.5, 2.5, 0.3, 0.4, 6.5, 7, 100) }, 100],
    ['water', { group: 'water', nutrition: {} }, 100],
  ];
  it.each(rows)('%s', (_, input, expected) => {
    expect(scoreFood({ group: 'general', additiveTiers: [], nutrition: {}, ...input }).value).toBe(expected);
  });
});

it('food score properties hold for random products', () => {
  let seed = 7;
  const r = (m: number) => ((seed = (seed * 48271) % 2147483647) / 2147483647) * m;
  for (let i = 0; i < 20000; i++) {
    const fat = r(100);
    const base: FoodInput = {
      group: (['general', 'fat', 'beverage'] as const)[i % 3]!, cheese: i % 7 === 0, redMeat: i % 5 === 0,
      nutrition: { energyKj: r(3700), sugars: r(60), fat, saturates: r(fat), salt: r(4), fibre: r(9), protein: r(20), fvl: r(100) },
      additiveTiers: Array.from({ length: i % 5 }, () => Math.floor(r(4)) as Tier),
    };
    const s = scoreFood(base).value;
    expect(Number.isInteger(s) && s >= 0 && s <= 100).toBe(true);
    if (base.additiveTiers.includes(3)) expect(s).toBeLessThanOrEqual(49);
    expect(scoreFood({ ...base, nutrition: { ...base.nutrition, sugars: base.nutrition.sugars! + r(10) } }).value).toBeLessThanOrEqual(s);
    expect(scoreFood({ ...base, nutrition: { ...base.nutrition, salt: base.nutrition.salt! + r(1) } }).value).toBeLessThanOrEqual(s);
    expect(scoreFood({ ...base, additiveTiers: [...base.additiveTiers, Math.floor(r(4)) as Tier] }).value).toBeLessThanOrEqual(s);
  }
});

it('cosmetic score examples', () => {
  const cases: [Tier[], number][] = [[[0, 0], 100], [[1], 85], [[1, 1, 1, 0], 81], [[2, 1, 1], 56], [[2, 2, 2, 1, 1], 44], [[3], 35], [[3, 2, 2, 1], 21], [[3, 3, 3, 2], 9]];
  for (const [tiers, want] of cases) expect(scoreCosmetic(tiers)).toBe(want);
});

describe('additives', () => {
  it('reads codes as printed in Australia, India and Europe', () => {
    expect(findAdditives('Sugar, Emulsifiers (Soy Lecithin, 476), Colour (102, 150d)').sort()).toEqual(['e102', 'e150d', 'e322', 'e476']);
    expect(findAdditives('Refined wheat flour, Raising agents [INS 503(ii), INS 500(ii)], Acidity regulator (INS 330)').sort()).toEqual(['e330', 'e500ii', 'e503ii']);
    expect(findAdditives('Water, E 250, e471.').sort()).toEqual(['e250', 'e471']);
  });
  it('does not turn ordinary numbers or foods into additives', () => {
    expect(findAdditives('Tomatoes (100%), water, sugar, salt, 250 g beans, vitamin C')).toEqual([]);
    expect(findAdditives('Vegetable gum (from 400 g of guar), milk 12.5%')).not.toContain('e125');
  });
  it('never deducts twice for a parent and its sub-type', () => {
    expect(dedupeAdditives(['e322', 'e322i', 'en:e500', 'e500ii'])).toEqual(['e322i', 'e500ii']);
    expect(describeAdditive('e322i').tier).toBe(0);
    expect(describeAdditive('e450i').tier).toBe(2);
    expect(describeAdditive('e9999').tier).toBeNull();
  });
});

describe('allergens', () => {
  it('separates ingredients from traces', () => {
    const a = readAllergens('Sugar, milk solids, cocoa butter. May contain hazelnuts, peanuts and wheat.', [], []);
    expect(a).toEqual({ dataAvailable: true, contains: ['milk'], mayContain: ['gluten', 'peanuts', 'nuts'] });
  });
  it('does not invent allergens', () => {
    expect(readAllergens('Coconut milk, cocoa butter, nutmeg, eggplant, buckwheat, butternut pumpkin', [], []).contains).toEqual([]);
    expect(readAllergens('Gluten-free corn flour', [], []).contains).toEqual([]);
  });
  it('keeps the plant in plant milks', () => {
    expect(readAllergens('Water, almond milk, soy milk', [], []).contains).toEqual(['nuts', 'soybeans']);
  });
  it('joins what the source declares with what we read', () => {
    expect(readAllergens('Sugar, whey powder', ['soybeans'], ['milk']).contains).toEqual(['milk', 'soybeans']);
  });
  it('never reassures when ingredients are missing', () => {
    expect(matchProfile(readAllergens(undefined, [], []), ['milk'])).toEqual([{ kind: 'no_data' }]);
    expect(matchProfile(readAllergens(undefined, ['milk'], []), ['milk'])).toEqual([{ kind: 'contains', allergens: ['milk'] }, { kind: 'no_data' }]);
    expect(matchProfile(readAllergens('Sugar', [], []), ['milk'])).toEqual([{ kind: 'none_listed' }]);
    expect(matchProfile(readAllergens('Milk', [], []), [])).toEqual([]);
  });
});

describe('evaluate', () => {
  const nutrition = { energyKj: 2230, fat: 30, saturates: 18, carbohydrate: 57, sugars: 56, protein: 7, salt: 0.2 };
  it('scores only when ingredients are known', () => {
    expect(evaluate(food({ nutrition, ingredientsText: 'Sugar, milk, cocoa' })).score.state).toBe('scored');
    const v = evaluate(food({ nutrition }));
    expect(v.score.state).toBe('nutrition_only');
    expect(v.score.value).toBeNull();
    expect(v.score.nutritionValue).toBeGreaterThan(0);
  });
  it('does not score alcohol, missing or impossible data', () => {
    expect(evaluate(food({ categories: ['beers'], nutrition })).score.state).toBe('not_rated');
    expect(evaluate(food({ ingredientsText: 'Sugar' })).score.state).toBe('ingredients_only');
    expect(evaluate(food()).score.state).toBe('no_data');
    expect(implausible({ fat: 5, saturates: 9 })).toBeTruthy();
    expect(evaluate(food({ nutrition: { ...nutrition, sugars: 80 }, ingredientsText: 'Sugar' })).score.value).toBeNull();
  });
  it('treats cola as a drink even without a category', () => {
    expect(evaluate(food({ categories: [], name: 'Cola soft drink', nutrition: { energyKj: 180, saturates: 0, sugars: 10.6, salt: 0 }, ingredientsText: 'Water, sugar' })).basis).toBe('100 ml');
  });
  it('reads an INCI list', () => {
    const items = readCosmeticIngredients('Ingredients: Aqua/Water, Glycerin, 1,2-Hexanediol, Parfum (Fragrance), Methylisothiazolinone, CI 77891 (Titanium Dioxide).');
    expect(items.map((i) => i.tier)).toEqual([0, 0, 0, 1, 2, 1]);
  });
  it('converts an Open Food Facts record', () => {
    const p = fromOpenFacts({ code: '9300675024235', product_name: 'Cola', allergens_tags: ['en:milk', 'en:orange'], categories_tags: 'en:beverages', nutriments: { 'energy-kcal_100g': 43, sodium_100g: 0.01 } }, 'food')!;
    expect(p).toMatchObject({ gtin: '09300675024235', allergens: ['milk'], categories: ['beverages'], nutrition: { energyKj: 180, salt: 0.025 } });
  });
});
