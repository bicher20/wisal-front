import { describe, expect, it } from 'vitest';
import { safeNext } from '../auth';

describe('safeNext (redirection après connexion)', () => {
  it('accepte un chemin interne', () => {
    expect(safeNext('/immo/annonce/abc?x=1')).toBe('/immo/annonce/abc?x=1');
  });
  it('refuse les URL externes et les chemins ambigus', () => {
    for (const v of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)', '']) expect(safeNext(v)).toBe('/espace');
  });
  it('utilise la valeur par défaut fournie', () => {
    expect(safeNext(null, '/')).toBe('/');
  });
});
