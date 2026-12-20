import { describe, expect, it } from 'vitest';
import { DEFAULT_UPLOAD_LIMITS, mb } from '../limits';

describe('limites d’envoi', () => {
  it('valeurs par défaut identiques à celles de l’API (storage.limits) ; conversion en octets', () => {
    expect(DEFAULT_UPLOAD_LIMITS).toEqual({ imageMb: 10, documentMb: 25, cvMb: 5, labFileMb: 50, videoMb: 80 });
    expect(mb(5)).toBe(5 * 1024 * 1024);
  });
});
