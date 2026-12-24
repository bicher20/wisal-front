import { describe, expect, it } from 'vitest';
import { safeNext } from '../auth';

describe('safeNext (redirection après connexion)', () => {
  it('refuse une adresse qui sort du site une fois résolue ou décodée (M1, G2)', () => {
    const out = ['/.//evil.test', '/x/..//evil.test', '/./\\evil.test', '/%2e//evil.test', '/x/%2e%2e//evil.test', '/%2F%2Fevil.test', '/%2Fevil.test', '/%5Cevil.test', '/%5c%5cevil.test', '/%252F%252Fevil.test', '/.%2F%2Fevil.test', '/%09/evil.test', '/%0A/evil.test', '/x/%2e%2e%2f%2fevil.test', '/%E0%A4%A', '/%252F%252Fevil.test%25-x'];
    expect(out.filter((v) => safeNext(v) !== '/espace')).toEqual([]);
  });
  it('garde les adresses du site, paramètres et accents compris', () => {
    const ok = ['/', '/espace', '/connexion?suite=%2F%2Fexemple.test', '/finance/demande?type=leasing&montant=300000', '/immo/ville/sal%C3%A9', '/immo/ville/salé', '/espace/annonces?q=100%25', '/career/offre#postuler', '/a//b', '/media/100%25-local'];
    expect(ok.filter((v) => safeNext(v, '/repli') !== v)).toEqual([]);
  });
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
