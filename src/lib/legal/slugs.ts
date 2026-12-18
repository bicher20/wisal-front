/** Adresses des textes légaux (sans dépendance : utilisées aussi par le proxy, avant le rendu). */
export const LEGAL_SLUGS = ['mentions-legales', 'confidentialite', 'conditions', 'cookies', 'cgv'] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];
