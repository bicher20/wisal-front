import { describe, expect, it } from 'vitest';
import { safeNext } from '../auth';

describe('safeNext (redirection après connexion)', () => {
  it('accepte un chemin interne', () => {
    expect(safeNext('/immo/annonce/abc?x=1')).toBe('/immo/annonce/abc?x=1');
  });
  it('refuse les URL externes et les chemins ambigus', () => {
    for (const v of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)', '']) expect(safeNext(v)).toBe('/espace');
  });
  it('refuse les contournements par caractères de contrôle et barres obliques inverses (audit sécurité)', () => {
    for (const v of ['/\t/evil.test', '/\n/evil.test', '/\r\n/evil.test', '/x\\..\\/evil.test', '/%09/evil.test'.replace('%09', '\t')]) expect(safeNext(v)).toBe('/espace');
    expect(safeNext('/espace/career?ville=Rabat#offres')).toBe('/espace/career?ville=Rabat#offres');
  });
  it('utilise la valeur par défaut fournie', () => {
    expect(safeNext(null, '/')).toBe('/');
  });
});
