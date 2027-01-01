import { describe, expect, it } from 'vitest';
import { evaluate } from '../src';
import type { Nutrition, ProductRecord } from '../src';

const food = (name: string, nutrition: Nutrition = {}, more: Partial<ProductRecord> = {}) => evaluate({
  gtin: '09300000000000', kind: 'food', name, categories: [], additives: [], allergens: [], traces: [], countries: [], nutrition, ...more,
} as unknown as ProductRecord);

describe('plain basics', () => {
  it('scores sugar, salt and honey without an ingredient list', () => {
    for (const name of ['Sugar', 'CSR Raw Sugar 1kg', 'Iodised Table Salt', 'Pure Honey']) {
      const v = food(name, {}, { brand: 'CSR' });
      expect(v.score.state, name).toBe('scored');
      expect(v.score.value, name).toBeLessThan(30);
      expect(v.allergenInfo.dataAvailable).toBe(false);
    }
  });
  it('replaces figures that cannot be right, and says so', () => {
    const v = food('Tata Salt', { energyKj: 0, sugars: 0, saturates: 0, salt: 0 }, { brand: 'Tata', ingredientsText: 'Edible common salt, INS 536' });
    expect(v.nutrition!.salt).toBe(98);
    expect(v.score.value).toBeLessThan(30);
    expect(v.score.notes.join(' ')).toContain('can’t be right');
  });
  it('fills gaps without contradicting the printed figures', () => {
    const v = food('Sugar', { fat: 0, protein: 0, carbohydrate: 99.4 }, { ingredientsText: 'Refined crystal sugar' });
    expect(v.score.state).toBe('scored');
    expect(v.nutrition!.sugars).toBe(99.4);
  });
  it('leaves mixtures and flavoured products alone', () => {
    for (const name of ['Sugar Free Cola', 'Honey Mustard', 'Cinnamon Sugar', 'Salt and Vinegar Chips', 'Lite Salt', 'Rice Crackers']) expect(food(name).score.value, name).toBeNull();
    expect(food('Honey', {}, { ingredientsText: 'Honey, glucose syrup' }).score.value).toBeNull();
  });
  it('is not fooled by other foods with the same name and no ingredient list', () => {
    expect(food('Coca Cola Zero Sugar', {}, { brand: 'Coca Cola Zero' }).score.value).toBeNull();
    expect(food('Sea Salt', { energyKj: 2100, fat: 25, carbohydrate: 60 }).score.value).toBeNull();
    expect(food('Sea Salt', {}, { categories: ['snacks'] }).score.value).toBeNull();
  });
  it('never invents figures for foods that vary, and names their allergens', () => {
    expect(food('Basmati Rice').score.value).toBeNull();
    expect(food('Free Range Eggs').allergenInfo.contains.length).toBe(1);
    expect(food('Plain Flour').allergenInfo.contains.length).toBeGreaterThan(0);
  });
});
