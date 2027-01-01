import { implausible } from './evaluate';
import type { Nutrition } from './types';

/**
 * Turn a transcript of a pack photo into form fields. A person always checks the result,
 * so anything doubtful is left out: an empty box gets noticed, a wrong number may not.
 */
export interface LabelTable { title?: string; serving?: string; headings: string[]; rows: { name: string; cells: string[] }[] }

const NAMES: [keyof Nutrition, RegExp][] = [
  ['saturates', /satur/i], ['sugars', /sugar/i], ['fibre', /fib(?:re|er)/i], ['protein', /protein/i],
  ['carbohydrate', /carbohydrate/i], ['salt', /sodium|\bsalt\b/i], ['fat', /\bfats?\b/i], ['energyKj', /energy|calories/i],
];
const SKIP = /trans\b|added|mono|poly|cholesterol|alcohol|unsatur|omega|starch|% ?energy/i;
const HUNDRED = /\b100\s*(?:g|ml|gm|grams?|millilit)/i;

/** Printed values of one cell with their units, e.g. "1,630 kJ (389 Cal)". Empty when any part is unclear. */
function values(cell: string, row: string): { n: number; unit: string }[] {
  if (cell.includes('?')) return [];
  const clean = cell.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2');
  const fallback = /\(\s*(kj|kcal|cal|mg|g)\s*\)/i.exec(row)?.[1] ?? '';
  return [...clean.matchAll(/(\d+(?:\.\d+)?)\s*(kj|kcal|cal|mg|g|%)?/gi)].map((m) => ({ n: Number(m[1]), unit: (m[2] ?? fallback).toLowerCase() })).filter((v) => v.unit !== '%');
}

export interface LabelNutrition { nutrition: Nutrition; problem?: 'no_100g' | 'nothing'; warning?: string }

export function readNutritionTable(table: LabelTable): LabelNutrition {
  if (!table.rows.length) return { nutrition: {}, problem: 'nothing' };
  let headings = table.headings;
  // The heading above the row names ("Nutrients") is sometimes listed as well.
  if (headings.length > 1 && !/per\b|serv|\d/i.test(headings[0]!) && table.rows.every((r) => r.cells.length < headings.length)) headings = headings.slice(1);
  let column = headings.findIndex((h) => HUNDRED.test(h) && !/%|daily|rda|\bdi\b/i.test(h));
  if (column < 0) {
    // "Per 100 g" can be printed above a table with a single column of amounts.
    const amounts = headings.filter((h) => h && !/%|daily|rda|\bdi\b/i.test(h));
    const perServe = /serv|portion/i.test(headings.join(' '));
    if (HUNDRED.test(`${table.title ?? ''} ${table.rows[0]!.name}`) && amounts.length <= 1 && !perServe) column = Math.max(0, headings.findIndex((h) => h === amounts[0]));
    else return { nutrition: {}, problem: 'no_100g' };
  }
  if (!rightColumn({ ...table, headings }, column)) return { nutrition: {}, problem: 'no_100g' };
  const nutrition: Nutrition = {};
  for (const row of table.rows) {
    // A row with fewer cells than headings has shifted, so its columns can't be trusted.
    if (SKIP.test(row.name) || (headings.length > 1 && row.cells.length !== headings.length)) continue;
    const key = NAMES.find(([, r]) => r.test(row.name))?.[0];
    if (!key || nutrition[key] !== undefined) continue;
    const found = values(row.cells[column] ?? '', row.name);
    if (!found.length) continue;
    let n: number | undefined;
    if (key === 'energyKj') {
      const kj = found.find((v) => v.unit === 'kj');
      const kcal = found.find((v) => /cal/.test(v.unit)) ?? (/calories/i.test(row.name) ? found[0] : undefined);
      n = kj?.n ?? (kcal ? Math.round(kcal.n * 4.184) : undefined);
    } else if (key === 'salt') {
      const { n: amount, unit } = found[0]!;
      if (unit) n = (unit === 'mg' ? amount / 1000 : amount) * (/sodium/i.test(row.name) ? 2.5 : 1);
      if (n !== undefined) n = Math.round(n * 1000) / 1000;
    } else if (found[0]!.unit !== 'mg') n = found[0]!.n;
    if (n !== undefined && n <= (key === 'energyKj' ? 3800 : 100)) nutrition[key] = n;
  }
  if (!Object.keys(nutrition).length) return { nutrition, problem: 'nothing' };
  return { nutrition, warning: doubt(nutrition) ?? undefined };
}

/** Headings can be misread or swapped, which would give figures for a serving. Cross-check with what else is printed. */
function rightColumn({ headings, rows, serving }: LabelTable, column: number): boolean {
  // Percentages of a daily amount are given per serving, never per 100 g.
  if (rows.some((r) => r.cells[column]?.includes('%'))) return false;
  const size = /(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/i.exec(serving ?? '');
  const grams = size ? Number(size[1]!.replace(',', '.')) : 0;
  const other = headings.findIndex((h, i) => i !== column && /serv|portion/i.test(h) && !/^\W*%/.test(h));
  if (!grams || other < 0) return true;
  let fits = 0;
  let clashes = 0;
  for (const r of rows) {
    const [a] = values(r.cells[column] ?? '', r.name);
    const [b] = values(r.cells[other] ?? '', r.name);
    // Small and "less than" figures are too rounded to compare.
    if (!a || !b || a.unit !== b.unit || Math.min(a.n, b.n) < 2 || /<|less/i.test(`${r.cells[column]} ${r.cells[other]}`)) continue;
    const ratio = (b.n / a.n) / (grams / 100);
    if (ratio > 0.7 && ratio < 1.4) fits++; else clashes++;
  }
  return clashes === 0 || fits > clashes;
}

/** The main nutrients should add up to roughly the printed energy. */
function doubt(n: Nutrition): string | null {
  const wrong = implausible(n);
  if (wrong) return wrong;
  if (n.energyKj === undefined || n.fat === undefined || n.carbohydrate === undefined || n.protein === undefined) return null;
  const sum = n.fat * 37 + (n.carbohydrate + n.protein) * 17 + (n.fibre ?? 0) * 8;
  return Math.abs(sum - n.energyKj) > Math.max(150, n.energyKj * 0.2) ? 'The energy figure does not match the nutrients.' : null;
}

/** More unclear words than this, and retaking the photo is better than repairing the text. */
const MAX_UNCLEAR = 5;

/** Ingredients and the allergen statement as one text, or null when there is nothing useful. */
export function joinIngredientLabel(ingredients: string, allergens: string): { text: string; unclear: number } | null {
  const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
  const list = tidy(ingredients).replace(/^ingredients?\s*[:.\-]?\s*/i, '').slice(0, 7000);
  if ((list.match(/\p{L}{3,}/gu)?.length ?? 0) < 1) return null;
  const extra = tidy(allergens).slice(0, 900);
  const text = extra && !list.toLowerCase().includes(extra.toLowerCase()) ? `${list.replace(/[.\s]*$/, '.')} ${extra}` : list;
  const unclear = text.split('[?]').length - 1;
  return unclear > MAX_UNCLEAR ? null : { text, unclear };
}
