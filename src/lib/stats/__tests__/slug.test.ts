import { describe, expect, it } from 'vitest';
import { slugOf } from '@/components/stats/stats-page';

describe('propriétés des fiches', () => {
  it('valeurs réduites à un identifiant public (slug)', () => {
    expect(slugOf('Casablanca')).toBe('casablanca');
    expect(slugOf('Maârif – Centre')).toBe('maarif-centre');
    expect(slugOf(true)).toBeUndefined();
    expect(slugOf('')).toBeUndefined();
    expect(slugOf(42)).toBe('42');
  });
});
