import { formatNumber, formatPrice } from '@/lib/format';
import { MONTANT_SIMULATEUR, SURFACE_PROJET, type ObjetFinancement } from './prefill';

/**
 * Bloc « Étapes suivantes de votre projet » (lot L-ETAPES, 22/12/2026) : depuis une fiche Immo ou une fiche de cession,
 * le besoin suivant (financer, aménager, équiper, recruter) en un clic, avec le contexte prérempli dans l'URL.
 *
 * La phrase sous chaque action dit ce que la personne y gagne (UX-020), jamais comment le site fonctionne ni d'où vient la donnée.
 * Elle suit le contexte : une location se finance pour ses travaux et son équipement, jamais pour l'achat du bien. Un prix non
 * communiqué ne se devine ni dans la phrase ni dans le lien. Aucune donnée personnelle dans les liens.
 */

export type Traduire = (key: string, fallback: string, vars?: Record<string, string | number>) => string;

export type EtapeCle = 'finance' | 'design' | 'equip' | 'career';

export type Etape = {
  cle: EtapeCle;
  /** Rubrique de destination (icône et ton). */
  rubrique: EtapeCle;
  titre: string;
  cta: string;
  /** Ce que la personne obtient en suivant le lien. */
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
};

export type ContexteProjet = ContexteImmo | ContexteCession;

/** Transactions Immo dont le prix est un montant à financer (un loyer n'en est pas un). */
const IMMO_ACHAT = ['sale', 'lease_transfer'];
/** Catégorie Immo déjà équipée : pas d'action « Équiper », action « Recruter » (local de cabinet prêt). */
const CABINET_EQUIPE = 'equipped_cabinet';

const lien = (path: string, params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
};

function etapeFinance(c: ContexteProjet, t: Traduire): Etape {
  const base = { cle: 'finance', rubrique: 'finance', titre: t('site.etapes.financer_titre', 'Financer') } as const;
  // Location, temps partiel : le loyer n'est pas un montant à emprunter, l'installation si
  if (c.source === 'immo' && !IMMO_ACHAT.includes(c.transaction)) {
    const objet: ObjetFinancement = c.category === CABINET_EQUIPE ? 'equipment' : 'works';
    return {
      ...base,
      cta: t('site.etapes.financer_cta_location', 'Financer vos travaux et votre équipement'),
      raison: t('site.etapes.financer_location', 'Estimez la mensualité d’un crédit ou d’un leasing pour installer votre cabinet dans ce local.'),
      href: lien('/finance', { objet }) + '#simulateur',
      prerempli: true,
    };
  }
  const cta =
    c.source === 'transfer'
      ? t('site.etapes.financer_cta_cabinet', 'Simuler le financement de ce cabinet')
      : c.transaction === 'lease_transfer'
        ? t('site.etapes.financer_cta_bail', 'Simuler le financement du droit au bail')
        : t('site.etapes.financer_cta_local', 'Simuler le financement de ce local');
  // Le droit au bail n'est pas l'achat du local : le type de projet reste à choisir
  const objet: ObjetFinancement | undefined = c.source === 'transfer' ? 'transfer' : c.transaction === 'sale' ? 'premises' : undefined;
  const montant = c.price !== null && c.priceUnit !== 'month' && c.priceUnit !== 'half_day' && c.price >= MONTANT_SIMULATEUR.min && c.price <= MONTANT_SIMULATEUR.max ? c.price : undefined;
  return {
    ...base,
    cta,
    raison:
      montant !== undefined
        ? t('site.etapes.financer_montant', 'Estimez votre mensualité pour {prix}, puis ajustez l’apport et la durée.', { prix: formatPrice(montant) })
        : t('site.etapes.financer_libre', 'Estimez votre mensualité avec le montant de votre choix.'),
    href: lien('/finance', { montant, objet }) + '#simulateur',
    prerempli: montant !== undefined || objet !== undefined,
  };
}

function etapeDesign(c: ContexteProjet, t: Traduire): Etape | null {
  if (!c.city) return null;
  const surface = c.surfaceM2 !== null && Number.isInteger(c.surfaceM2) && c.surfaceM2 >= SURFACE_PROJET.min && c.surfaceM2 <= SURFACE_PROJET.max ? c.surfaceM2 : undefined;
  return {
    cle: 'design',
    rubrique: 'design',
    titre: t('site.etapes.amenager_titre', 'Aménager'),
    cta: t('site.etapes.amenager_cta', 'Concevoir l’aménagement'),
    raison:
      surface !== undefined
        ? t('site.etapes.amenager_surface', 'Demandez des propositions d’aménagement pour {surface} m² à {ville}.', { ville: c.city, surface: formatNumber(surface) })
        : t('site.etapes.amenager_sans_surface', 'Demandez des propositions d’aménagement pour votre cabinet à {ville}.', { ville: c.city }),
    // L'annonce Immo est rattachée au projet (champ existant « Local trouvé sur Wisal ») ; l'API refuse une cession à cet endroit.
    href: lien('/design/projet', { ville: c.city, surface, annonce: c.source === 'immo' ? c.id : undefined }),
    prerempli: true,
  };
}

function etapeEquip(c: ContexteProjet, t: Traduire): Etape | null {
  if (c.source === 'immo' && c.category === CABINET_EQUIPE) return null;
  return {
    cle: 'equip',
    rubrique: 'equip',
    titre: t('site.etapes.equiper_titre', 'Équiper'),
    cta: t('site.etapes.equiper_cta', 'Équiper le cabinet'),
    raison: c.source === 'immo' ? t('site.etapes.equiper_local', 'Comparez fauteuils, imagerie et stérilisation, neufs ou d’occasion.') : t('site.etapes.equiper_reprise', 'Complétez ou remplacez le matériel du cabinet, neuf ou d’occasion.'),
    href: '/equip',
    prerempli: false,
  };
}

function etapeCareer(c: ContexteProjet, t: Traduire): Etape | null {
  if (c.source === 'immo' && c.category !== CABINET_EQUIPE) return null;
  return {
    cle: 'career',
    rubrique: 'career',
    titre: t('site.etapes.recruter_titre', 'Recruter'),
    cta: t('site.etapes.recruter_cta', 'Recruter l’équipe'),
    raison: c.source === 'immo' ? t('site.etapes.recruter_local', 'Publiez une offre et trouvez votre équipe avant l’ouverture.') : t('site.etapes.recruter_reprise', 'Publiez une offre pour compléter l’équipe du cabinet.'),
    href: lien('/espace/career/offres/nouvelle', { ville: c.city || undefined }),
    prerempli: !!c.city,
  };
}

/**
 * Actions du bloc, dans l'ordre du projet (financer, aménager, équiper, recruter). Une recherche de cabinet (repreneur,
 * transaction `wanted`) n'est pas un projet à poursuivre : aucune action.
 */
export function etapesSuivantes(c: ContexteProjet, t: Traduire): Etape[] {
  if (c.source === 'transfer' && c.transaction === 'wanted') return [];
  return [etapeFinance(c, t), etapeDesign(c, t), etapeEquip(c, t), etapeCareer(c, t)].filter((e): e is Etape => e !== null);
}
