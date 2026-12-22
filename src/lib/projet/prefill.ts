/**
 * Préremplissage des pages cibles du bloc « Étapes suivantes de votre projet » (lot L-ETAPES, 22/12/2026).
 * Le contexte passe uniquement par des paramètres d'URL lisibles et modifiables par le visiteur : montant, type de projet,
 * ville, surface. Aucune donnée personnelle. Chaque page cible valide ce qu'elle lit et ignore une valeur hors bornes.
 */

/** Bornes du curseur « Montant du projet » du simulateur /finance (un prix hors bornes n'est pas prérempli). */
export const MONTANT_SIMULATEUR = { min: 50_000, max: 5_000_000 } as const;

/** Types de projet du financement (mêmes clés que `objet` de /finance/demande et de l'API). */
export const OBJETS_FINANCEMENT = ['premises', 'transfer', 'equipment', 'works', 'cash'] as const;
export type ObjetFinancement = (typeof OBJETS_FINANCEMENT)[number];

/** Bornes de la surface du formulaire de projet /design/projet (mêmes que le champ). */
export const SURFACE_PROJET = { min: 10, max: 5000 } as const;

type Lecteur = { get(name: string): string | null } | Record<string, string | string[] | undefined>;

function lire(sp: Lecteur, name: string): string | null {
  if (typeof (sp as { get?: unknown }).get === 'function') return (sp as { get(n: string): string | null }).get(name);
  const v = (sp as Record<string, string | string[] | undefined>)[name];
  return typeof v === 'string' ? v : null;
}

function entier(v: string | null, min: number, max: number): number | undefined {
  if (v === null || !/^\d{1,10}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= min && n <= max ? n : undefined;
}

/** Simulateur /finance : `montant` (entier dans les bornes du curseur) et `objet` (type de projet connu). */
export function lirePrefillFinance(sp: Lecteur): { montant?: number; objet?: ObjetFinancement } {
  const montant = entier(lire(sp, 'montant'), MONTANT_SIMULATEUR.min, MONTANT_SIMULATEUR.max);
  const o = lire(sp, 'objet');
  const objet = OBJETS_FINANCEMENT.find((k) => k === o);
  return { ...(montant !== undefined ? { montant } : {}), ...(objet ? { objet } : {}) };
}

/** Ville passée en paramètre : texte court, sans caractère de contrôle (la page cible la confronte à sa liste de villes). */
function ville(v: string | null): string | undefined {
  const s = v?.trim();
  return s && s.length <= 60 && !/[<>]/.test(s) && ![...s].some((c) => c.charCodeAt(0) < 32) ? s : undefined;
}

/** Formulaire de projet /design/projet (et /build/projet) : `ville` et `surface`. */
export function lirePrefillProjet(sp: Lecteur): { ville?: string; surface?: number } {
  const v = ville(lire(sp, 'ville'));
  const surface = entier(lire(sp, 'surface'), SURFACE_PROJET.min, SURFACE_PROJET.max);
  return { ...(v ? { ville: v } : {}), ...(surface !== undefined ? { surface } : {}) };
}

/** Formulaire d'offre d'emploi /espace/career/offres/nouvelle : `ville`. */
export function lirePrefillOffre(sp: Lecteur): { ville?: string } {
  const v = ville(lire(sp, 'ville'));
  return v ? { ville: v } : {};
}

/** Ville retenue seulement si elle figure dans la liste proposée par le formulaire (liste du dictionnaire). */
export const villeConnue = (v: string | undefined, villes: readonly string[]): string | null => (v && villes.includes(v) ? v : null);
