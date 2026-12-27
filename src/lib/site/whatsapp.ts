import { fill } from '../content/shared';
import type { SiteInfo, WhatsAppKind } from './types';

/** Préfixe d'adresse « /supply » : couvre /supply et /supply/…, pas /supplyx. « / » couvre tout le site. */
export function matchesPrefix(pathname: string, prefix: string): boolean {
  if (prefix === '/') return true;
  const p = prefix.replace(/\/+$/, '');
  return pathname === p || pathname.startsWith(`${p}/`);
}

/**
 * Pages où la personne remplit, choisit ou paie : jamais de bouton flottant, quel que soit le réglage de l'admin (qui ne peut qu'en
 * retirer d'autres). Le contact y reste : pied de page, aide au paiement, « Besoin d'aide ? » dans l'espace. Une page ajoutée au site
 * doit être classée : voir lib/site/__tests__/whatsapp.test.ts.
 */
export const TASK_PATHS = [
  '/espace', '/mon-projet', '/publier', '/immo/publier', '/transfer/ceder', '/transfer/estimation', '/transfer/dossier', '/finance', '/design/projet', '/build/devis',
  '/equip/comparer', '/supply/panier', '/supply/commande', '/supply/suivi', '/paiement', '/connexion', '/inscription', '/mot-de-passe-oublie', '/conditions/accepter', '/invitation', '/accords', '/apercu',
];

/** Le bouton flottant s'affiche-t-il sur cette page (réglages « pages » de l'admin, hors parcours) ? */
export function floatingVisible(wa: SiteInfo['whatsapp'], pathname: string): boolean {
  if (!wa?.floating || TASK_PATHS.some((p) => matchesPrefix(pathname, p))) return false;
  return wa.include.some((p) => matchesPrefix(pathname, p)) && !wa.exclude.some((p) => matchesPrefix(pathname, p));
}

/** Fiches (annonce, offre, formation, produit, profil, événement, article) : le message cite leur titre et leur lien. */
const DETAIL = [
  /^\/(immo|transfer)\/annonce\/[^/]+$/,
  /^\/transfer\/dossier\/[^/]+$/,
  /^\/(design|build)\/pro\/[^/]+$/,
  /^\/campus\/evenements\/[^/]+$/,
  /^\/(equip|career|academy|supply|lab|media)\/(?!categorie$|comparer$|occasion$|metier$|ville$|theme$|panier$|suivi$|commande$|guides$|rss\.xml$)[^/]+$/,
];

export type WhatsAppContext = { kind?: WhatsAppKind; titre?: string; reference?: string; lien?: string };

/** Contexte déduit de l'adresse : fiche d'une rubrique, commande Fournitures, retour de paiement. */
export function contextFromPath(pathname: string, search = ''): WhatsAppContext {
  const order = /^\/supply\/commande\/([^/]+)$/.exec(pathname);
  if (order) return { kind: 'order', reference: decodeURIComponent(order[1]!) };
  if (pathname.startsWith('/paiement/')) {
    const ref = new URLSearchParams(search).get('ref') ?? new URLSearchParams(search).get('reference') ?? '';
    return ref ? { kind: 'order', reference: ref } : { kind: 'page' };
  }
  if (DETAIL.some((r) => r.test(pathname))) return { kind: 'listing' };
  return { kind: 'page' };
}

/** Titre lisible de la page (titre principal, sinon titre de l'onglet sans le nom du site). */
export function pageTitle(doc: Document): string {
  const h1 = doc.querySelector('main h1')?.textContent?.trim();
  if (h1) return h1.slice(0, 120);
  return doc.title.replace(/\s*[|—–-]\s*Wisal\.ma\s*$/i, '').trim().slice(0, 120);
}

/**
 * Lien wa.me avec le message prérempli du contexte. Un message dont la variable principale manque (annonce sans titre,
 * commande sans référence, paiement sans objet) retombe sur le message général de la page.
 */
export function whatsappHref(wa: NonNullable<SiteInfo['whatsapp']>, ctx: WhatsAppContext): string {
  let kind: WhatsAppKind = ctx.kind ?? 'page';
  if ((kind === 'listing' || kind === 'payment') && !ctx.titre) kind = 'page';
  if (kind === 'order' && !ctx.reference) kind = 'page';
  const text = fill(wa.messages[kind], { titre: ctx.titre ?? '', lien: ctx.lien ?? '', reference: ctx.reference ?? '' })
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,])/g, '$1')
    .trim();
  return `https://wa.me/${wa.number}?text=${encodeURIComponent(text)}`;
}
