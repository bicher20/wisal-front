import { describe, expect, it } from 'vitest';
import { safeNext } from '../auth';
import { loginHref, loginHrefFrom, pathWithSearch } from '../session';

describe('retour après connexion avec les paramètres (bloc « Étapes suivantes »)', () => {
  it('garde ?ville= de /espace/career/offres/nouvelle jusqu’au retour', () => {
    const here = pathWithSearch('/espace/career/offres/nouvelle', 'ville=Rabat');
    expect(here).toBe('/espace/career/offres/nouvelle?ville=Rabat');
    const suite = new URL(loginHref(here), 'http://site.test').searchParams.get('suite');
    expect(safeNext(suite)).toBe('/espace/career/offres/nouvelle?ville=Rabat');
  });
  it('garde ville, surface et annonce de /design/projet', () => {
    expect(pathWithSearch('/design/projet', 'ville=Rabat&surface=120')).toBe('/design/projet?ville=Rabat&surface=120');
  });
  it('sans paramètre : le chemin seul', () => {
    expect(pathWithSearch('/espace/favoris', '')).toBe('/espace/favoris');
  });
});

describe('loginHrefFrom', () => {
  it('revient à la page consultée', () => {
    expect(loginHrefFrom('/immo/annonce/local-casablanca')).toBe('/connexion?suite=%2Fimmo%2Fannonce%2Flocal-casablanca');
    expect(loginHrefFrom('/supply/gants')).toBe('/connexion?suite=%2Fsupply%2Fgants');
    expect(loginHrefFrom('/immo?ville=Rabat')).toBe('/connexion?suite=%2Fimmo%3Fville%3DRabat');
  });
  it('pas de retour depuis l’accueil ou les pages de connexion', () => {
    for (const p of ['/', '/connexion', '/connexion?suite=%2Fx', '/inscription', '/mot-de-passe-oublie', null]) expect(loginHrefFrom(p)).toBe('/connexion');
  });
});
