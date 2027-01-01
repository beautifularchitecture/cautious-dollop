import type { AllergenInfo } from './types';

export interface Allergen { id: string; label: string; words: string[] }

/**
 * Union of the lists used in Australia, New Zealand, India and the EU.
 * `words` are matched as whole words in ingredient text and must be unambiguous:
 * "butter" is absent because of cocoa butter, and "nut" because of coconut and nutmeg.
 */
export const ALLERGENS: Allergen[] = [
  { id: 'milk', label: 'Milk', words: ['milk', 'whey', 'casein', 'caseinate', 'lactose', 'cheese', 'yoghurt', 'yogurt', 'buttermilk', 'butterfat', 'ghee', 'paneer', 'curd', 'dahi', 'cream powder', 'milk solids', 'skimmed milk', 'dairy'] },
  { id: 'gluten', label: 'Gluten or wheat', words: ['wheat', 'barley', 'rye', 'oats', 'oat', 'spelt', 'gluten', 'semolina', 'maida', 'atta', 'suji', 'sooji', 'triticale', 'malt extract'] },
  { id: 'eggs', label: 'Egg', words: ['egg', 'eggs', 'albumen', 'egg white', 'egg yolk'] },
  { id: 'peanuts', label: 'Peanut', words: ['peanut', 'peanuts', 'groundnut', 'groundnuts'] },
  { id: 'nuts', label: 'Tree nuts', words: ['almond', 'almonds', 'hazelnut', 'hazelnuts', 'cashew', 'cashews', 'walnut', 'walnuts', 'pistachio', 'pistachios', 'pecan', 'pecans', 'macadamia', 'macadamias', 'brazil nut', 'brazil nuts', 'tree nut', 'tree nuts', 'pine nut', 'pine nuts'] },
  { id: 'soybeans', label: 'Soy', words: ['soy', 'soya', 'soybean', 'soybeans', 'soyabean', 'soja', 'tofu', 'edamame'] },
  { id: 'sesame', label: 'Sesame', words: ['sesame', 'tahini', 'gingelly'] },
  { id: 'fish', label: 'Fish', words: ['fish', 'anchovy', 'anchovies', 'tuna', 'salmon', 'cod', 'sardine', 'sardines', 'mackerel'] },
  { id: 'crustaceans', label: 'Crustaceans', words: ['prawn', 'prawns', 'shrimp', 'shrimps', 'crab', 'lobster', 'crustacean', 'crustaceans', 'crustacea'] },
  { id: 'molluscs', label: 'Molluscs', words: ['mollusc', 'molluscs', 'mollusk', 'mollusks', 'squid', 'oyster', 'oysters', 'mussel', 'mussels', 'clam', 'clams', 'scallop', 'scallops', 'octopus'] },
  { id: 'celery', label: 'Celery', words: ['celery', 'celeriac'] },
  { id: 'mustard', label: 'Mustard', words: ['mustard'] },
  { id: 'lupin', label: 'Lupin', words: ['lupin', 'lupine'] },
  { id: 'sulphites', label: 'Sulphites', words: ['sulphite', 'sulphites', 'sulfite', 'sulfites', 'metabisulphite', 'metabisulfite', 'sulphur dioxide', 'sulfur dioxide'] },
];

const TAG_TO_ID: Record<string, string> = { 'sulphur-dioxide-and-sulphites': 'sulphites', 'sesame-seeds': 'sesame' };
const KNOWN = new Set(ALLERGENS.map((a) => a.id));

/** Open Food Facts tag (`en:milk`) to our id; null when it is not one of ours. */
export function allergenFromTag(tag: string): string | null {
  const bare = tag.trim().toLowerCase().replace(/^en:/, '');
  const id = TAG_TO_ID[bare] ?? bare;
  return KNOWN.has(id) ? id : null;
}

export const allergenLabel = (id: string) => ALLERGENS.find((a) => a.id === id)?.label ?? id;

const PLANT_MILK = /\b(coconut|almond|soy|soya|oat|rice|cashew|peanut|hazelnut)\s+(milk|cream|yoghurt|yogurt|cheese)\b/g;
const FREE_FROM = /\b(gluten|dairy|milk|lactose|egg|nut|peanut|soy|soya|wheat|fish|sesame)[\s-]free\b/g;
const TRACE_START = /\b(may (?:also )?(?:contain|be present)|traces? of|made (?:in|on) (?:a |the )?(?:facility|factory|equipment|premises|line)|processed (?:in|on)|packed (?:in|on)|manufactured (?:in|on)|produced (?:in|on) (?:a |the )?(?:facility|factory|equipment|premises|line))\b/;

function findIn(text: string): string[] {
  const words = ` ${text.replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return ALLERGENS.filter((a) => a.words.some((w) => words.includes(` ${w} `))).map((a) => a.id);
}

/** Separate "may contain" statements so that they never count as ingredients. */
export function splitTraces(text: string): { ingredients: string; traces: string } {
  const ingredients: string[] = [];
  const traces: string[] = [];
  for (const sentence of text.toLowerCase().split(/(?<=[.;\n])\s*/)) {
    const at = sentence.search(TRACE_START);
    if (at < 0) { ingredients.push(sentence); continue; }
    ingredients.push(sentence.slice(0, at));
    traces.push(sentence.slice(at));
  }
  return { ingredients: ingredients.join(' '), traces: traces.join(' ') };
}

/** Union of what the source declares and what we read in the text. If either finds one, it is reported. */
export function readAllergens(text: string | undefined, declared: string[], declaredTraces: string[]): AllergenInfo {
  const contains = new Set(declared.filter((id) => KNOWN.has(id)));
  const may = new Set(declaredTraces.filter((id) => KNOWN.has(id)));
  if (text?.trim()) {
    const clean = text.toLowerCase().replace(FREE_FROM, ' ').replace(PLANT_MILK, '$1');
    const parts = splitTraces(clean);
    findIn(parts.ingredients).forEach((id) => contains.add(id));
    findIn(parts.traces).forEach((id) => may.add(id));
  }
  contains.forEach((id) => may.delete(id));
  const order = (s: Set<string>) => ALLERGENS.filter((a) => s.has(a.id)).map((a) => a.id);
  return { dataAvailable: Boolean(text?.trim()), contains: order(contains), mayContain: order(may) };
}

export interface Profile { allergens: string[]; diet: ('vegetarian' | 'vegan')[] }
export type PersonalAlert =
  | { kind: 'contains' | 'may_contain'; allergens: string[] }
  | { kind: 'none_listed' }
  | { kind: 'no_data' };

/** Runs on the phone. An absent allergen is reported as "none listed", never as safe. */
export function matchProfile(info: AllergenInfo, selected: string[]): PersonalAlert[] {
  if (selected.length === 0) return [];
  const alerts: PersonalAlert[] = [];
  const contains = info.contains.filter((id) => selected.includes(id));
  const may = info.mayContain.filter((id) => selected.includes(id));
  if (contains.length) alerts.push({ kind: 'contains', allergens: contains });
  if (may.length) alerts.push({ kind: 'may_contain', allergens: may });
  if (!info.dataAvailable) alerts.push({ kind: 'no_data' });
  else if (!alerts.length) alerts.push({ kind: 'none_listed' });
  return alerts;
}
