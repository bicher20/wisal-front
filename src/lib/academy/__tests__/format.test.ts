import { describe, expect, it } from 'vitest';
import { formatPriceMad, fromLocalInput, toLocalInput } from '../format';

describe('dates Academy (heure du Maroc)', () => {
  it('aller-retour saisie locale ↔ ISO sans décalage', () => {
    for (const v of ['2026-03-10T09:00', '2026-07-15T14:30', '2026-12-01T08:00']) {
      expect(toLocalInput(fromLocalInput(v)!)).toBe(v);
    }
  });
  it('vide → null', () => expect(fromLocalInput('')).toBeNull());
  it('prix', () => {
    expect(formatPriceMad(0)).toBe('Gratuit');
    expect(formatPriceMad(null)).toBe('Prix non communiqué');
    expect(formatPriceMad(3500)).toMatch(/3\s?500 MAD/);
  });
});
