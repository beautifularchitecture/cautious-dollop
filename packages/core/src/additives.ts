import raw from '../data/additives.json';
import { ADDITIVE_RATINGS } from './additive-ratings';
import { ADDITIVE_DEDUCTION } from './scoring';
import type { AdditiveResult, Tier } from './types';

interface Entry { code: string; name: string; also?: string[]; purpose?: string[]; risk?: string; efsa?: { title: string; year: string; url?: string } }
const DATA = raw as Record<string, Entry>;

/** `E 322(i)`, `INS-322i`, `en:e322i` -> `e322i` */
export function normaliseAdditive(input: string): string | null {
  const m = input.toLowerCase().replace(/^en:/, '').match(/^(?:e|ins)?[\s.-]*(\d{3,4}|14xx)[\s-]*([a-h])?[\s-]*\(?(x{0,1}(?:ix|iv|v?i{0,3}))\)?$/);
  return m ? `e${m[1]}${m[2] ?? ''}${m[3] ?? ''}` : null;
}

const parentOf = (id: string) => id.replace(/(?<=\d[a-h]?)(x?(?:ix|iv|v?i{1,3}|v))$/, '');

function lookup(id: string): Entry | undefined {
  const sub = id.match(/^(e\d+[a-h]?)([ivx]+)$/);
  return DATA[id] ?? (sub ? DATA[`${sub[1]}(${sub[2]})`] : undefined) ?? DATA[parentOf(id)];
}

export function describeAdditive(id: string): AdditiveResult {
  const entry = lookup(id);
  const parent = parentOf(id);
  const base = DATA[parent] ?? entry;
  const rating = ADDITIVE_RATINGS[id] ?? ADDITIVE_RATINGS[parent] ?? ADDITIVE_RATINGS[parent.replace(/[a-h]$/, '')];
  const risk = entry?.risk ?? base?.risk;
  let tier: Tier | null = rating?.tier ?? null;
  let reason = rating?.reason ?? 'We have not rated this additive yet, so it does not change the score.';
  if (!rating && risk) {
    tier = risk === 'high' ? 2 : risk === 'moderate' ? 1 : 0;
    reason = risk === 'high' ? 'EFSA estimated that several groups of people exceed its guideline intake.'
      : risk === 'moderate' ? 'EFSA estimated that some high consumers may exceed its guideline intake.'
      : 'EFSA estimated that people are unlikely to exceed its guideline intake.';
  }
  const efsa = entry?.efsa ?? base?.efsa;
  const name = entry?.name ?? id.toUpperCase();
  return {
    id,
    code: id.toUpperCase().replace(/(?<=\d[A-H]?)([IVX]+)$/, (s) => s.toLowerCase()),
    name: name.charAt(0).toUpperCase() + name.slice(1),
    purpose: entry?.purpose ?? base?.purpose ?? [],
    tier,
    deduction: tier === null ? 0 : ADDITIVE_DEDUCTION[tier],
    reason,
    source: efsa?.url ? { title: `EFSA${efsa.year ? ` ${efsa.year}` : ''}: ${efsa.title}`, url: efsa.url } : undefined,
  };
}

/** Sources list both `e322` and `e322i` for one ingredient; keep the specific one so nothing is deducted twice. */
export function dedupeAdditives(ids: string[]): string[] {
  const unique = [...new Set(ids.map(normaliseAdditive).filter((x): x is string => x !== null))];
  return unique.filter((id) => !unique.some((other) => other !== id && parentOf(other) === id));
}

const NAMES = new Map<string, string>();
// Everyday foods that share a name with an additive, or words too general to be one.
const NOT_ADDITIVES = new Set(['gelatin', 'gelatine', 'salt', 'sugar', 'water', 'starch', 'caramel', 'charcoal', 'talc', 'gold', 'silver', 'air', 'oxygen', 'turmeric', 'paprika', 'saffron', 'vitamin c', 'vitamin e']);
for (const [key, e] of Object.entries(DATA)) {
  const id = normaliseAdditive(key);
  if (!id) continue;
  for (const n of [e.name, ...(e.also ?? [])]) {
    const k = n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (k.length >= 5 && !NOT_ADDITIVES.has(k) && !NAMES.has(k)) NAMES.set(k, id);
  }
}
const ALIASES: [string, string][] = [
  ['soy lecithin', 'e322'], ['soya lecithin', 'e322'], ['sunflower lecithin', 'e322'], ['msg', 'e621'], ['monosodium glutamate', 'e621'],
  ['baking soda', 'e500'], ['sodium bicarbonate', 'e500'], ['mono and diglycerides', 'e471'], ['caramel color', 'e150a'],
];
ALIASES.forEach(([n, id]) => NAMES.set(n, id));

/** Exact codes and exact names only. Never fuzzy: a wrong match is worse than a missed one. */
export function findAdditives(text: string): string[] {
  const found: string[] = [];
  const lower = text.toLowerCase();
  for (const m of lower.matchAll(/\b(?:e|ins)[\s-]?(\d{3,4})\s?([a-h](?![a-z]))?\s?(?:\(([ivx]{1,4})\)|([ivx]{1,4})\b)?/g)) {
    const id = normaliseAdditive(`e${m[1]}${m[2] ?? ''}${m[3] ?? m[4] ?? ''}`);
    if (id && lookup(id)) found.push(id);
  }
  // Australian and Indian labels: "Emulsifier (322, 471)", "Acidity regulator [330]".
  for (const m of lower.matchAll(/(?:colou?rs?|emulsifiers?|stabili[sz]ers?|thickeners?|preservatives?|antioxidants?|regulators?|acids?|enhancers?|sweeteners?|agents?|humectants?|gums?|salts?|improvers?|leavening|raising)[^()[\]]{0,25}[([]([^)\]]*(?:\([ivx]+\)[^)\]]*)*)[)\]]/g)) {
    for (const n of m[1]!.matchAll(/(?<![\d.])(\d{3,4})([a-h](?![a-z]))?\s?(?:\(([ivx]{1,4})\))?(?![\d.%])/g)) {
      const id = normaliseAdditive(`e${n[1]}${n[2] ?? ''}${n[3] ?? ''}`);
      if (id && lookup(id)) found.push(id);
    }
  }
  for (const part of lower.split(/[,;:()[\].\n]+/)) {
    const id = NAMES.get(part.replace(/[^\p{L}\p{N}]+/gu, ' ').trim());
    if (id) found.push(id);
  }
  return dedupeAdditives(found);
}
