import { describe, expect, it } from 'vitest';
import { formatMad, unitFor } from '../supply/format';

describe('Supply : montants et paliers', () => {
  it('formate des centimes en dirhams', () => {
    expect(formatMad(73000)).toBe('730,00 MAD');
    expect(formatMad(123456)).toBe('1 234,56 MAD');
    expect(formatMad(5)).toBe('0,05 MAD');
  });

  it('applique le meilleur palier atteint', () => {
    const v = { priceCents: 6500, tiers: [{ minQty: 10, unitPriceCents: 5900 }, { minQty: 50, unitPriceCents: 5400 }] };
    expect(unitFor(v, 1)).toBe(6500);
    expect(unitFor(v, 9)).toBe(6500);
    expect(unitFor(v, 10)).toBe(5900);
    expect(unitFor(v, 49)).toBe(5900);
    expect(unitFor(v, 50)).toBe(5400);
  });

  it('ignore un palier plus cher que le prix (vente flash en cours)', () => {
    expect(unitFor({ priceCents: 4000, tiers: [{ minQty: 5, unitPriceCents: 4500 }] }, 10)).toBe(4000);
  });
});
