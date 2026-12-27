import { ct } from '@/lib/content/current';
import { fuseauMaroc } from '@/lib/fuseau';
const nf = new Intl.NumberFormat('fr-FR');

/** 18 000 MAD / mois ; prix masqué → « Prix sur demande ». */
export function formatPrice(price: number | null, unit?: string | null): string {
  if (price === null || price === undefined) return ct('site.commun.prix_sur_demande', 'Prix sur demande');
  const suffix = unit === 'month' ? ct('site.commun.unite_mois', ' / mois') : unit === 'half_day' ? ct('site.commun.unite_demi_journee', ' / demi-journée') : '';
  return ct('site.commun.montant_madsuffix', '{montant} MAD{suffix}', { montant: nf.format(price), suffix });
}

export const formatNumber = (n: number) => nf.format(n);

export function formatDate(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: fuseauMaroc(new Date(d)) }).format(new Date(d));
}

/** Heure limite : « lundi 28 décembre à 11:00 », heure du Maroc. */
export function formatDeadline(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: fuseauMaroc(new Date(d)) }).format(new Date(d));
}

export function citySlug(city: string): string {
  return city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Téléphone marocain affiché comme ailleurs sur le site (« 06 12 34 56 78 ») : +212 / 00212 ramenés au format national.
 * Numéro étranger ou incomplet : rendu tel quel.
 */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  const m = /^(?:\+212|00212|0)([5-7]\d{8})$/.exec(digits);
  if (!m) return raw;
  return `0${m[1]}`.replace(/(\d{2})(?=\d)/g, '$1 ');
}
