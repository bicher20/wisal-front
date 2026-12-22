import { formatNumber, formatPrice } from '@/lib/format';
import { MONTANT_SIMULATEUR, SURFACE_PROJET, type ObjetFinancement } from './prefill';

/**
 * Bloc « Étapes suivantes de votre projet » (lot L-ETAPES, 22/12/2026) : depuis une fiche Immo ou une fiche de cession,
 * le besoin suivant (financer, aménager, équiper, recruter) en un clic, avec le contexte prérempli dans l'URL.
 *
 * Règle : chaque action est justifiée par une donnée réellement connue de l'annonce, affichée telle quelle.
 * Aucune recommandation inventée : sans donnée qui la justifie, l'action n'apparaît pas ; sans prix utilisable,
 * le lien de financement n'est pas prérempli. Aucune donnée personnelle dans les liens.
 */

export type Traduire = (key: string, fallback: string, vars?: Record<string, string | number>) => string;

export type EtapeCle = 'finance' | 'design' | 'equip' | 'career';

export type Etape = {
  cle: EtapeCle;
  /** Rubrique de destination (icône et ton). */
  rubrique: EtapeCle;
  titre: string;
  cta: string;
  /** Donnée de l'annonce qui justifie l'action. */
  raison: string;
  href: string;
  /** Vrai si le lien transporte des valeurs de l'annonce (montant, ville, surface…). */
  prerempli: boolean;
};

/** Annonce Immo : champs publics de la fiche. */
export type ContexteImmo = {
  source: 'immo';
  id: string;
  transaction: string;
  category: string;
  /** Libellé de la catégorie (taxonomie de l'API). */
  categoryLabel: string;
  city: string;
  price: number | null;
  priceUnit: string | null;
  surfaceM2: number | null;
};

/** Annonce de cession : champs publics, toujours anonymes. */
export type ContexteCession = {
  source: 'transfer';
  transaction: string;
  city: string;
  price: number | null;
  priceUnit: string | null;
  surfaceM2: number | null;
  chairs?: number;
  staffCount?: number;
  equipmentSummary?: string;
};

export type ContexteProjet = ContexteImmo | ContexteCession;

/** Transactions Immo dont le prix est un montant à financer (le loyer n'en est pas un). */
const IMMO_ACHAT: Record<string, ObjetFinancement> = { sale: 'premises', lease_transfer: 'premises' };
/** Catégorie Immo déjà équipée : pas d'action « Équiper », action « Recruter » (local de cabinet prêt). */
const CABINET_EQUIPE = 'equipped_cabinet';

const lien = (path: string, params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
};

const court = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function etapeFinance(c: ContexteProjet, t: Traduire): Etape {
  const titre = t('site.etapes.financer_titre', 'Financer');
  const cta = c.source === 'immo' ? t('site.etapes.financer_cta_local', 'Simuler le financement de ce local') : t('site.etapes.financer_cta_cabinet', 'Simuler le financement de ce cabinet');
  const base = { cle: 'finance', rubrique: 'finance', titre, cta } as const;
  const objet: ObjetFinancement | undefined = c.source === 'immo' ? IMMO_ACHAT[c.transaction] : 'transfer';
  const loyer = c.priceUnit === 'month' || c.priceUnit === 'half_day' || (c.source === 'immo' && !objet);
  if (c.price === null) return { ...base, raison: t('site.etapes.financer_prix_inconnu', 'Prix non communiqué : vous saisissez votre montant dans le simulateur.'), href: '/finance#simulateur', prerempli: false };
  if (loyer) return { ...base, raison: t('site.etapes.financer_loyer', 'Loyer de {prix} : le simulateur n’est pas prérempli.', { prix: formatPrice(c.price, c.priceUnit) }), href: '/finance#simulateur', prerempli: false };
  if (c.price < MONTANT_SIMULATEUR.min || c.price > MONTANT_SIMULATEUR.max)
    return { ...base, raison: t('site.etapes.financer_hors_plage', 'Prix de {prix}, hors de la plage du simulateur : vous saisissez votre montant.', { prix: formatPrice(c.price) }), href: '/finance#simulateur', prerempli: false };
  return { ...base, raison: t('site.etapes.financer_prix', 'Prix de l’annonce : {prix}', { prix: formatPrice(c.price) }), href: lien('/finance', { montant: c.price, objet }) + '#simulateur', prerempli: true };
}

function etapeDesign(c: ContexteProjet, t: Traduire): Etape | null {
  if (!c.city) return null;
  const surface = c.surfaceM2 !== null && Number.isInteger(c.surfaceM2) && c.surfaceM2 >= SURFACE_PROJET.min && c.surfaceM2 <= SURFACE_PROJET.max ? c.surfaceM2 : undefined;
  return {
    cle: 'design',
    rubrique: 'design',
    titre: t('site.etapes.amenager_titre', 'Aménager'),
    cta: t('site.etapes.amenager_cta', 'Concevoir l’aménagement'),
    raison: surface !== undefined ? t('site.etapes.amenager_ville_surface', '{ville}, {surface} m²', { ville: c.city, surface: formatNumber(surface) }) : t('site.etapes.amenager_ville', 'Local à {ville}', { ville: c.city }),
    // L'annonce Immo est rattachée au projet (champ existant « Local trouvé sur Wisal ») ; l'API refuse une cession à cet endroit.
    href: lien('/design/projet', { ville: c.city, surface, annonce: c.source === 'immo' ? c.id : undefined }),
    prerempli: true,
  };
}

function etapeEquip(c: ContexteProjet, t: Traduire): Etape | null {
  const base = { cle: 'equip', rubrique: 'equip', titre: t('site.etapes.equiper_titre', 'Équiper'), cta: t('site.etapes.equiper_cta', 'Équiper le cabinet'), href: '/equip', prerempli: false } as const;
  if (c.source === 'immo') {
    if (c.category === CABINET_EQUIPE || !c.categoryLabel) return null;
    return { ...base, raison: t('site.etapes.equiper_type_bien', 'Type de bien : {categorie}', { categorie: c.categoryLabel }) };
  }
  if (c.equipmentSummary?.trim()) return { ...base, raison: t('site.etapes.equiper_equipement_declare', 'Équipement déclaré : {equipement}', { equipement: court(c.equipmentSummary.trim()) }) };
  if (c.chairs) return { ...base, raison: c.chairs > 1 ? t('site.etapes.equiper_fauteuils_n', '{n} fauteuils déclarés', { n: c.chairs }) : t('site.etapes.equiper_fauteuils_1', '{n} fauteuil déclaré', { n: c.chairs }) };
  return null;
}

function etapeCareer(c: ContexteProjet, t: Traduire): Etape | null {
  const base = { cle: 'career', rubrique: 'career', titre: t('site.etapes.recruter_titre', 'Recruter'), cta: t('site.etapes.recruter_cta', 'Recruter l’équipe'), href: lien('/espace/career/offres/nouvelle', { ville: c.city || undefined }), prerempli: !!c.city } as const;
  if (c.source === 'immo') {
    if (c.category !== CABINET_EQUIPE || !c.categoryLabel) return null;
    return { ...base, raison: t('site.etapes.recruter_type_bien', 'Type de bien : {categorie}', { categorie: c.categoryLabel }) };
  }
  if (c.staffCount !== undefined)
    return { ...base, raison: c.staffCount > 1 ? t('site.etapes.recruter_equipe_n', 'Équipe actuelle : {n} personnes', { n: c.staffCount }) : t('site.etapes.recruter_equipe_1', 'Équipe actuelle : {n} personne', { n: c.staffCount }) };
  return { ...base, raison: t('site.etapes.recruter_cession', 'Reprise d’un cabinet en activité') };
}

/**
 * Actions du bloc, dans l'ordre du projet (financer, aménager, équiper, recruter). Une recherche de cabinet (repreneur,
 * transaction `wanted`) n'est pas un projet à poursuivre : aucune action.
 */
export function etapesSuivantes(c: ContexteProjet, t: Traduire): Etape[] {
  if (c.source === 'transfer' && c.transaction === 'wanted') return [];
  return [etapeFinance(c, t), etapeDesign(c, t), etapeEquip(c, t), etapeCareer(c, t)].filter((e): e is Etape => e !== null);
}
