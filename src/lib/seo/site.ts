import { env } from '../env';

/**
 * Identité de l'entité « Wisal.ma » (moteurs de recherche et moteurs génératifs).
 * Mêmes nom, éditeur et ville partout (NAP constant) : c'est ce qui permet aux IA de relier les mentions à une seule entité.
 * Aucune donnée personnelle du gérant (ni CIN ni date de naissance) : seulement la société éditrice.
 */
export const SITE = {
  name: 'Wisal.ma',
  alternateName: 'Wisal',
  tagline: 'L’écosystème dentaire au Maroc',
  description:
    'Wisal.ma est la plateforme marocaine du dentaire : locaux pour cabinet, cession de cabinets, financement, équipement, consommables, emploi, formations, laboratoires de prothèse, conception et travaux de cabinets, et actualités du secteur.',
  locale: 'fr_MA',
  language: 'fr-MA',
  publisher: {
    legalName: 'ALL MEDICAL SARL AU',
    city: 'Meknès',
    country: 'MA',
    /** Registre de commerce public (figure aussi dans les mentions légales). */
    registry: 'RC Meknès 39985',
  },
  /** Profils officiels (réseaux sociaux…) à renseigner dès leur création : renforcent l'entité (sameAs). */
  sameAs: [] as string[],
} as const;

export const siteUrl = (path = '/') => new URL(path, env.NEXT_PUBLIC_SITE_URL).toString().replace(/\/$/, path === '/' ? '/' : '');

/** Adresse de ville stable et sans accents : « Fès » → « fes », « Béni Mellal » → « beni-mellal ». */
export const citySlug = (city: string) =>
  city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Villes connues (libellé avec accents) pour retrouver le nom depuis l'adresse. */
export const KNOWN_CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan', 'Salé', 'Témara', 'Mohammédia', 'El Jadida', 'Béni Mellal', 'Nador', 'Safi', 'Laâyoune'];
