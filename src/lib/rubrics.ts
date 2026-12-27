/**
 * Les 12 rubriques Wisal (libellés d'interface ; les textes marketing viennent du CMS).
 * Libellés en français depuis le 18/12/2026 (choix de Marouane) ; les adresses (/immo, /transfer…) ne changent pas.
 * `short` : libellé du menu principal sur ordinateur, quand le libellé complet est trop long pour la barre.
 */
export type Rubric = { key: string; label: string; short?: string; href: string; description: string };

/** Valeurs par défaut ; noms et descriptions modifiables dans l'admin (liste « rubriques », voir src/lib/content/rubrics.ts). */
export const RUBRICS: readonly Rubric[] = [
  { key: 'immo', label: 'Immobilier', href: '/immo', description: 'Locaux et cabinets à louer ou à vendre' },
  { key: 'transfer', label: 'Cession de cabinets', short: 'Cession', href: '/transfer', description: 'Reprendre ou céder un cabinet' },
  { key: 'finance', label: 'Financement', href: '/finance', description: 'Crédit et leasing' },
  { key: 'equip', label: 'Équipement', href: '/equip', description: 'Matériel dentaire neuf et d’occasion' },
  { key: 'career', label: 'Emploi', href: '/career', description: 'Offres d’emploi et remplacements' },
  { key: 'academy', label: 'Formation', href: '/academy', description: 'Formation continue' },
  { key: 'design', label: 'Aménagement', href: '/design', description: 'Architectes et designers de cabinet' },
  { key: 'build', label: 'Travaux', href: '/build', description: 'Entreprises de travaux de cabinet' },
  { key: 'supply', label: 'Fournitures', href: '/supply', description: 'Consommables livrés au cabinet' },
  { key: 'campus', label: 'Campus', href: '/campus', description: 'Étudiants et jeunes diplômés' },
  { key: 'lab', label: 'Laboratoires', href: '/lab', description: 'Prothèse dentaire' },
  { key: 'media', label: 'Actualités', href: '/media', description: 'Actualités et guides' },
] as const;

/** Libellé d'une rubrique par sa clé (« immo » → « Immobilier »). */
export const rubricLabel = (key: string) => RUBRICS.find((r) => r.key === key)?.label ?? key;

/** Page publique « Mon projet de cabinet » : son lien est mis en avant dans la barre, en tête du menu mobile et à l'accueil. */
export const PROJECT_PATH = '/mon-projet';
/** Choix du type d'annonce, avant le bon formulaire. */
export const PUBLISH_PATH = '/publier';
export const PRICING_PATH = '/tarifs';
export const ABOUT_PATH = '/qui-sommes-nous';
