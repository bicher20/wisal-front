import { describe, expect, it } from 'vitest';
import { loginHrefFrom } from '../session';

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
