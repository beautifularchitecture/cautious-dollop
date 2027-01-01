import type { Band, Contribution, Level, Nutrition, ScoreGroup, Tier } from './types';

export const METHOD_VERSION = '0.1.0-draft';

// Point tables: 2023 revision of the Nutri-Score algorithm. See doc/scoring.md.
const range = (n: number, step: number) => Array.from({ length: n }, (_, i) => Math.round((i + 1) * step * 10) / 10);
const TABLES = {
  energy: range(10, 335),
  energyDrink: [30, 90, 150, 210, 240, 270, 300, 330, 360, 390],
  energyFromSaturates: range(10, 120),
  sugars: [3.4, 6.8, 10, 14, 17, 20, 24, 27, 31, 34, 37, 41, 44, 48, 51],
  sugarsDrink: [0.5, 2, 3.5, 5, 6, 7, 8, 9, 10, 11],
  saturates: range(10, 1),
  saturatesShare: [10, 16, 22, 28, 34, 40, 46, 52, 58, 64],
  salt: range(20, 0.2),
  fibre: [3, 4.1, 5.2, 6.3, 7.4],
  protein: [2.4, 4.8, 7.2, 9.6, 12, 14, 17],
  proteinDrink: [1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3],
};
const ANCHORS: Record<'general' | 'fat' | 'beverage', [number, number][]> = {
  general: [[-6, 100], [0, 80], [2, 65], [10, 45], [18, 25], [40, 0]],
  fat: [[-10, 100], [-6, 80], [2, 65], [10, 45], [18, 25], [30, 0]],
  beverage: [[-4, 79], [2, 65], [6, 45], [9, 25], [18, 0]],
};
export const ADDITIVE_DEDUCTION: Record<Tier, number> = { 0: 0, 1: 2, 2: 8, 3: 20 };
const MAX_ADDITIVE_DEDUCTION = 40;
const HIGH_CONCERN_CAP = 49;

const over = (v: number, table: number[]) => table.filter((t) => v > t).length;
const atLeast = (v: number, table: number[]) => table.filter((t) => v >= t).length;

function interpolate(x: number, anchors: [number, number][]): number {
  const first = anchors[0]!;
  if (x <= first[0]) return first[1];
  for (let i = 1; i < anchors.length; i++) {
    const [x1, y1] = anchors[i]!;
    const [x0, y0] = anchors[i - 1]!;
    if (x <= x1) return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  }
  return anchors[anchors.length - 1]![1];
}

export function bandFor(score: number): Band {
  return score >= 75 ? 'great' : score >= 50 ? 'good' : score >= 25 ? 'limited' : 'poor';
}

export interface FoodInput {
  group: Exclude<ScoreGroup, 'excluded'>;
  nutrition: Nutrition;
  cheese?: boolean;
  redMeat?: boolean;
  sweeteners?: boolean;
  additiveTiers: (Tier | null)[];
}

export interface FoodScore {
  value: number;
  nutritionValue: number;
  points: number | null;
  additiveDeduction: number;
  capped: boolean;
  contributions: Contribution[];
}

/** Nutrients that must be known before a score is allowed. */
export function missingNutrients(group: ScoreGroup, n: Nutrition): string[] {
  if (group === 'water' || group === 'excluded') return [];
  const required: [keyof Nutrition, string][] = [
    ['energyKj', 'energy'], ['sugars', 'sugars'], ['saturates', 'saturated fat'], ['salt', 'salt'],
  ];
  if (group === 'fat') required.push(['fat', 'fat']);
  return required.filter(([key]) => n[key] === undefined).map(([, label]) => label);
}

export function scoreFood(input: FoodInput): FoodScore {
  const { group, nutrition: n } = input;
  let nutritionValue = 100;
  let points: number | null = null;
  const contributions: Contribution[] = [];

  if (group !== 'water') {
    const drink = group === 'beverage';
    const saturates = n.saturates!;
    const add = (direction: Contribution['direction'], id: string, label: string, p: number, value?: number, unit?: string) => {
      contributions.push({ id, label, points: p, direction, value, unit });
      return p;
    };
    let bad = 0;
    if (group === 'fat') {
      bad += add('unfavourable', 'energy', 'Energy from saturated fat', over(saturates * 37, TABLES.energyFromSaturates), Math.round(saturates * 37), 'kJ');
      const share = n.fat! > 0 ? (saturates / n.fat!) * 100 : 0;
      bad += add('unfavourable', 'saturates', 'Saturated share of fat', atLeast(share, TABLES.saturatesShare), Math.round(share), '%');
    } else {
      bad += add('unfavourable', 'energy', 'Energy', over(n.energyKj!, drink ? TABLES.energyDrink : TABLES.energy), n.energyKj, 'kJ');
      bad += add('unfavourable', 'saturates', 'Saturated fat', over(saturates, TABLES.saturates), saturates, 'g');
    }
    bad += add('unfavourable', 'sugars', 'Sugars', over(n.sugars!, drink ? TABLES.sugarsDrink : TABLES.sugars), n.sugars, 'g');
    bad += add('unfavourable', 'salt', 'Salt', over(n.salt!, TABLES.salt), n.salt, 'g');
    if (drink && input.sweeteners) bad += add('unfavourable', 'sweeteners', 'Contains sweeteners', 4);

    const fvl = n.fvl ?? 0;
    const fvlPoints = drink
      ? (fvl > 80 ? 6 : fvl > 60 ? 4 : fvl > 40 ? 2 : 0)
      : (fvl > 80 ? 5 : fvl > 60 ? 2 : fvl > 40 ? 1 : 0);
    let good = add('favourable', 'fvl', 'Fruit, vegetables, legumes', fvlPoints, n.fvl === undefined ? undefined : Math.round(fvl), '%');
    good += add('favourable', 'fibre', 'Fibre', over(n.fibre ?? 0, TABLES.fibre), n.fibre, 'g');
    const proteinCounts = drink || input.cheese || (group === 'fat' ? bad < 7 : bad < 11);
    if (proteinCounts) {
      let p = over(n.protein ?? 0, drink ? TABLES.proteinDrink : TABLES.protein);
      if (input.redMeat) p = Math.min(2, p);
      good += add('favourable', 'protein', 'Protein', p, n.protein, 'g');
    }
    points = bad - good;
    nutritionValue = Math.round(interpolate(points, ANCHORS[group]));
  }

  const additiveDeduction = Math.min(
    MAX_ADDITIVE_DEDUCTION,
    input.additiveTiers.reduce<number>((sum, t) => sum + (t === null ? 0 : ADDITIVE_DEDUCTION[t]), 0),
  );
  let value = Math.max(0, nutritionValue - additiveDeduction);
  const capped = input.additiveTiers.includes(3) && value > HIGH_CONCERN_CAP;
  if (capped) value = HIGH_CONCERN_CAP;
  return { value, nutritionValue, points, additiveDeduction, capped, contributions };
}

const COSMETIC_START: Record<Tier, number> = { 0: 100, 1: 85, 2: 60, 3: 35 };
const COSMETIC_FLOOR: Record<Tier, number> = { 0: 100, 1: 60, 2: 30, 3: 0 };
const COSMETIC_EXTRA: Record<Tier, number> = { 0: 0, 1: 2, 2: 6, 3: 10 };

/** The highest-rated ingredient sets the start and the floor; every other one deducts. */
export function scoreCosmetic(tiers: Tier[]): number {
  const worst = Math.max(0, ...tiers) as Tier;
  const total = tiers.reduce<number>((sum, t) => sum + COSMETIC_EXTRA[t], 0) - COSMETIC_EXTRA[worst];
  return Math.max(COSMETIC_FLOOR[worst], COSMETIC_START[worst] - total);
}

// UK front-of-pack guidance, per 100 g / 100 ml: [low up to, high above].
const LEVELS = {
  fat: { food: [3, 17.5], drink: [1.5, 8.75] },
  saturates: { food: [1.5, 5], drink: [0.75, 2.5] },
  sugars: { food: [5, 22.5], drink: [2.5, 11.25] },
  salt: { food: [0.3, 1.5], drink: [0.3, 0.75] },
} as const;

export function nutrientLevel(id: keyof typeof LEVELS, value: number, drink: boolean): Level {
  const [low, high] = LEVELS[id][drink ? 'drink' : 'food'];
  return value <= low ? 'low' : value > high ? 'high' : 'medium';
}
