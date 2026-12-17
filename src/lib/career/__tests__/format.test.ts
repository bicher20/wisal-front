import { describe, expect, it } from 'vitest';
import { formatSalary, label } from '../format';

const nb = (s: string | null) => s?.replace(/\u202f|\u00a0/g, ' ');

describe('formatSalary', () => {
  it('fourchette mensuelle avec espaces des milliers (comme le reste du site)', () => {
    expect(nb(formatSalary({ price: 5000, priceUnit: 'month' }, 7000))).toBe('5 000 à 7 000 MAD / mois');
  });
  it('montant unique, journalier', () => {
    expect(nb(formatSalary({ price: 1200, priceUnit: 'day' }))).toBe('1 200 MAD / jour');
  });
  it('pourcentage des honoraires pour les remplacements', () => {
    expect(formatSalary({ price: 30, priceUnit: 'percent' })).toBe('30 % des honoraires');
  });
  it('salaire masqué → null', () => {
    expect(formatSalary({ price: null, priceUnit: 'month' })).toBeNull();
  });
  it('maximum seul ou maximum inférieur au minimum → un seul montant', () => {
    expect(nb(formatSalary({ price: null, priceUnit: 'month' }, 8000))).toBe('8 000 MAD / mois');
    expect(nb(formatSalary({ price: 9000, priceUnit: 'month' }, 8000))).toBe('9 000 MAD / mois');
  });
});

describe('label', () => {
  it('libellé connu, clé brute sinon, vide si absent', () => {
    expect(label({ cdi: 'CDI' }, 'cdi')).toBe('CDI');
    expect(label({}, 'inconnu')).toBe('inconnu');
    expect(label({}, null)).toBe('');
  });
});
