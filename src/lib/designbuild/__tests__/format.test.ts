import { describe, expect, it } from 'vitest';
import { mad, priceRange } from '../format';

const units = { per_m2: 'MAD / m²', per_project: 'MAD par projet', per_day: 'MAD par jour' };

describe('format Design + Build', () => {
  it('montants avec espaces comme le reste du site', () => {
    expect(mad(280000)).toBe('280 000 MAD');
  });
  it('fourchette de prix avec unité', () => {
    expect(priceRange({ priceMinMad: 1500, priceMaxMad: 4000, priceUnit: 'per_m2' }, units)).toBe('1 500 – 4 000 MAD / m²');
    expect(priceRange({ priceMinMad: 1500, priceMaxMad: null, priceUnit: 'per_project' }, units)).toBe('À partir de 1 500 MAD par projet');
    expect(priceRange({ priceMinMad: null, priceMaxMad: null, priceUnit: null }, units)).toBeNull();
  });
});
