export type Kind = 'food' | 'cosmetic';
export type Tier = 0 | 1 | 2 | 3;
export type ScoreGroup = 'general' | 'fat' | 'beverage' | 'water' | 'excluded';
export type Band = 'great' | 'good' | 'limited' | 'poor';
export type ScoreState = 'scored' | 'nutrition_only' | 'ingredients_only' | 'not_rated' | 'no_data';

/** Per 100 g, or per 100 ml for drinks. Missing means unknown, never zero. */
export interface Nutrition {
  energyKj?: number;
  fat?: number;
  saturates?: number;
  carbohydrate?: number;
  sugars?: number;
  fibre?: number;
  protein?: number;
  salt?: number;
  /** Fruit, vegetables and legumes, percent. */
  fvl?: number;
}

/** A product as stored. Everything shown to a person is derived from this by `evaluate`. */
export interface ProductRecord {
  gtin: string;
  kind: Kind;
  name: string;
  brand?: string;
  quantity?: string;
  categories: string[];
  ingredientsText?: string;
  /** Additive ids such as `e322`, already recognised by the source. */
  additives: string[];
  allergens: string[];
  traces: string[];
  labels: string[];
  nova?: number;
  nutrition?: Nutrition;
  imageUrl?: string;
  countries: string[];
  source: 'off' | 'obf' | 'manual';
  updatedAt?: string;
}

export interface Contribution {
  id: string;
  label: string;
  value?: number;
  unit?: string;
  points: number;
  direction: 'unfavourable' | 'favourable';
}

export interface AdditiveResult {
  id: string;
  code: string;
  name: string;
  purpose: string[];
  tier: Tier | null;
  deduction: number;
  reason: string;
  source?: { title: string; url: string };
}

export interface CosmeticIngredientResult {
  name: string;
  tier: Tier | null;
  purpose?: string;
  concern?: string;
  reason?: string;
}

export interface Score {
  state: ScoreState;
  value: number | null;
  band: Band | null;
  method: string;
  nutritionValue?: number;
  points?: number;
  contributions: Contribution[];
  additiveDeduction: number;
  capped: boolean;
  notes: string[];
}

export type Level = 'low' | 'medium' | 'high';

export interface AllergenInfo {
  /** False when there is no ingredient data. Read this before reading an empty list. */
  dataAvailable: boolean;
  contains: string[];
  mayContain: string[];
}

export interface ProductView extends ProductRecord {
  score: Score;
  levels: Partial<Record<'fat' | 'saturates' | 'sugars' | 'salt', Level>>;
  additiveDetails: AdditiveResult[];
  cosmeticIngredients: CosmeticIngredientResult[];
  allergenInfo: AllergenInfo;
  basis: '100 g' | '100 ml';
}

export interface ProductSummary {
  gtin: string;
  kind: Kind;
  name: string;
  brand?: string;
  quantity?: string;
  imageUrl?: string;
  score: number | null;
  band: Band | null;
}
