import { describe, expect, it } from 'vitest';
import { joinIngredientLabel, readNutritionTable } from '../src/index';

const rows = (o: Record<string, string[]>) => Object.entries(o).map(([name, cells]) => ({ name, cells }));
describe('nutrition labels', () => {
  it('reads the 100 g column of an Australian panel', () => {
    const r = readNutritionTable({ headings: ['Avg Qty Per Serving', '% Daily Intake per serving', 'Avg Qty Per 100 g'], rows: rows({ Energy: ['400 kJ (96 Cal)', '5%', '2,190 kJ (523 Cal)'], Protein: ['0.9 g', '2%', '4.7 g'], 'Fat, total': ['4.8g', '7%', '26.4g'], '- saturated': ['2.8g', '', '15.2g'], '- trans': ['0g', '', '0.1g'], Carbohydrate: ['11.9g', '', '64.8g'], '- sugars': ['8.4g', '', '46.0g'], Sodium: ['30mg', '', '166mg'] }) });
    expect(r).toEqual({ nutrition: { energyKj: 2190, protein: 4.7, fat: 26.4, saturates: 15.2, carbohydrate: 64.8, sugars: 46, salt: 0.415 }, warning: undefined });
  });
  it('reads an Indian panel with units in the row names and added sugars', () => {
    const r = readNutritionTable({ title: 'Nutritional Information per 100 g', headings: [], rows: rows({ 'Energy (kcal)': ['454'], 'Protein (g)': ['7.0'], 'Carbohydrate (g)': ['77.0'], 'Added Sugars (g)': ['24.0'], 'Total Sugars (g)': ['25.5'], 'Total Fat (g)': ['13.0'], 'Sodium (mg)': ['281'] }) });
    expect(r.nutrition).toEqual({ energyKj: 1900, protein: 7, carbohydrate: 77, sugars: 25.5, fat: 13, salt: 0.703 });
  });
  it('leaves out anything doubtful', () => {
    const headings = ['Per serve', 'Per 100g'];
    expect(readNutritionTable({ headings, rows: rows({ Energy: ['400kJ'], Fat: ['2g', '?'], Sugars: ['5g', '1?.2g'], Protein: ['1g', '999g'], Sodium: ['1', '20'], Fibre: ['1g', 'less than 1 g'] }) }).nutrition).toEqual({ fibre: 1 });
    expect(readNutritionTable({ title: 'Serving size 100 g', headings: ['Per serving'], rows: rows({ Fat: ['2g'] }) }).problem).toBe('no_100g');
    expect(readNutritionTable({ headings: [], rows: [] }).problem).toBe('nothing');
  });
  it('notices when the columns were swapped', () => {
    const cells = { 'Energy (kcal)': ['900', '122.85'], 'Fat (g)': ['100', '13.65'] };
    const headings = ['Per serving', 'Per 100 g'];
    expect(readNutritionTable({ serving: '15 ml/13.65 g', headings, rows: rows(cells) }).problem).toBe('no_100g');
    expect(readNutritionTable({ headings, rows: rows({ ...cells, 'Fat (g)': ['100', '13.65 (20%)'] }) }).problem).toBe('no_100g');
    expect(readNutritionTable({ serving: '15 ml/13.65 g', headings: [...headings].reverse(), rows: rows(cells) }).nutrition.fat).toBe(100);
  });
  it('ignores a heading above the row names', () => {
    expect(readNutritionTable({ headings: ['Nutrients', 'Per 100g', 'Per Serve'], rows: rows({ 'Protein (g)': ['8', '6'] }) }).nutrition).toEqual({ protein: 8 });
  });
  it('warns when the figures do not add up', () => {
    expect(readNutritionTable({ headings: ['per 100g'], rows: rows({ Energy: ['209 kJ'], Fat: ['20 g'], Carbohydrate: ['50 g'], Protein: ['5 g'] }) }).warning).toBeTruthy();
  });
});
describe('ingredient labels', () => {
  it('joins the allergen statement once and counts unclear words', () => {
    expect(joinIngredientLabel('INGREDIENTS: Sugar, [?], cocoa', 'May contain milk.')).toEqual({ text: 'Sugar, [?], cocoa. May contain milk.', unclear: 1 });
    expect(joinIngredientLabel('Sugar. Contains milk.', 'contains milk.')?.text).toBe('Sugar. Contains milk.');
    expect(joinIngredientLabel(`Sugar ${'[?], '.repeat(9)}`, '')).toBeNull();
    expect(joinIngredientLabel('', 'May contain milk')).toBeNull();
  });
});
