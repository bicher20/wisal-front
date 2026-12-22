import { describe, expect, it } from 'vitest';
import type { SiteInfo } from '../site/types';
import { contextFromPath, floatingVisible, matchesPrefix, whatsappHref } from '../site/whatsapp';

/** Bouton WhatsApp et paiement sur demande (décision du 21/12/2026) : pages, contexte et lien wa.me. */
const wa: NonNullable<SiteInfo['whatsapp']> = {
  number: '212661943127',
  floating: true,
  paymentButton: true,
  include: ['/'],
  exclude: ['/connexion', '/inscription', '/conditions/accepter'],
  messages: {
    page: 'Bonjour Wisal.ma, j’ai une question ({lien}).',
    listing: 'Bonjour Wisal.ma, je vous contacte au sujet de « {titre} » : {lien}',
    order: 'Bonjour Wisal.ma, j’ai une question sur ma commande {reference}.',
    payment: 'Bonjour Wisal.ma, je souhaite régler {titre} : pouvez-vous m’envoyer les coordonnées bancaires ou répondre à ma question sur le paiement ?',
  },
};
const text = (href: string) => {
  const u = new URL(href);
  expect(u.origin + u.pathname).toBe('https://wa.me/212661943127');
  return u.searchParams.get('text');
};

describe('pages où le bouton flottant s’affiche', () => {
  it('préfixes par segment ; exclusions ; bouton coupé dans l’admin', () => {
    expect(matchesPrefix('/supply/panier', '/supply')).toBe(true);
    expect(matchesPrefix('/supplyx', '/supply')).toBe(false);
    expect(matchesPrefix('/importe-quoi', '/')).toBe(true);
    expect(floatingVisible(wa, '/immo')).toBe(true);
    expect(floatingVisible(wa, '/connexion')).toBe(false);
    expect(floatingVisible(wa, '/conditions/accepter')).toBe(false);
    expect(floatingVisible(wa, '/conditions')).toBe(true);
    expect(floatingVisible({ ...wa, include: ['/immo', '/supply'] }, '/career')).toBe(false);
    expect(floatingVisible({ ...wa, floating: false }, '/immo')).toBe(false);
    expect(floatingVisible(null, '/immo')).toBe(false);
  });
});

describe('message prérempli selon le contexte', () => {
  it('fiche : titre et lien ; commande : référence ; sinon message général', () => {
    expect(contextFromPath('/immo/annonce/local-casablanca-12').kind).toBe('listing');
    expect(contextFromPath('/career/assistante-dentaire-rabat').kind).toBe('listing');
    expect(contextFromPath('/supply/panier').kind).toBe('page');
    expect(contextFromPath('/equip/comparer').kind).toBe('page');
    expect(contextFromPath('/immo').kind).toBe('page');
    expect(contextFromPath('/supply/commande/W-ABC123')).toEqual({ kind: 'order', reference: 'W-ABC123' });
    expect(contextFromPath('/paiement/echec', '?ref=PAY123')).toEqual({ kind: 'order', reference: 'PAY123' });
    expect(text(whatsappHref(wa, { kind: 'listing', titre: 'Local 80 m²', lien: 'https://wisal.ma/immo/annonce/x' }))).toBe('Bonjour Wisal.ma, je vous contacte au sujet de « Local 80 m² » : https://wisal.ma/immo/annonce/x');
    expect(text(whatsappHref(wa, { kind: 'order', reference: 'W-ABC123' }))).toBe('Bonjour Wisal.ma, j’ai une question sur ma commande W-ABC123.');
    expect(text(whatsappHref(wa, { kind: 'payment', titre: 'le pack Pro (50 crédits · 1 190 MAD)' }))).toContain('je souhaite régler le pack Pro');
    // Variable principale absente → message général, sans parenthèses vides
    expect(text(whatsappHref(wa, { kind: 'listing' }))).toBe('Bonjour Wisal.ma, j’ai une question.');
    expect(text(whatsappHref(wa, { kind: 'page', lien: 'https://wisal.ma/' }))).toBe('Bonjour Wisal.ma, j’ai une question (https://wisal.ma/).');
  });
});
