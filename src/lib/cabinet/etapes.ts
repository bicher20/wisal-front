import { MONTANT_SIMULATEUR, SURFACE_PROJET } from '@/lib/projet/prefill';
import { msg, type Msg } from '@/lib/content/shared';
import { STEPS, type Kind, type ProjectDetail, type Reperes, type Step } from './types';

/**
 * Étapes utiles à chaque type de projet, dans l'ordre conseillé. La définition est celle de l'API (`GET /api/cabinet-projects/model`, lue par
 * `useEtapes`) ; cette copie s'affiche en attendant sa réponse, ou si elle ne vient pas. Un essai de chaque côté garde les mêmes valeurs.
 */
const REPLI: Record<Kind, readonly Step[]> = {
  creation: STEPS,
  takeover: ['preparation', 'local', 'finance', 'formalities', 'design', 'build', 'equip', 'team', 'opening'],
  extension: ['preparation', 'finance', 'design', 'formalities', 'build', 'equip', 'opening'],
  equipment: ['preparation', 'finance', 'equip', 'formalities'],
};
export type Modele = { kinds: { kind: string; steps: string[] }[] };
/** Une étape que ce site ne connaît pas encore est laissée de côté : il n'a pas de texte pour elle. */
export function etapesUtiles(kind: Kind, modele?: Modele): readonly Step[] {
  const lues = modele?.kinds.find((k) => k.kind === kind)?.steps.filter((s): s is Step => (STEPS as readonly string[]).includes(s));
  return lues?.length ? lues : REPLI[kind];
}
/** Étapes sur lesquelles une question est posée à la création : la préparation et l'ouverture se déduisent du reste. */
export const etapesAChoisir = (utiles: readonly Step[]) => utiles.filter((s) => s !== 'preparation' && s !== 'opening');

const entre = (n: number | null | undefined, min: number, max: number) => (typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : undefined);

export function lien(path: string, params: Record<string, string | number | null | undefined>) {
  const [avant, ancre] = path.split('#');
  const [base, deja] = avant!.split('?');
  const q = new URLSearchParams(deja);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  const s = q.toString();
  return `${base}${s ? `?${s}` : ''}${ancre ? `#${ancre}` : ''}`;
}

/** Même adresse, avec le projet : la page suivante propose de rattacher la demande. Un lien vers un autre site n'est pas touché. */
export const avecProjet = (href: string, projet: string | null | undefined) => (projet && href.startsWith('/') && !href.startsWith('//') ? lien(href, { projet }) : href);

export type ContexteLiens = { id?: string; kind: Kind } & Partial<Pick<ProjectDetail, 'city' | 'surfaceM2' | 'chairs' | 'budgetMad'>>;
export type LienUtile = { cle: string; texte: Msg; href: string };

/** Pages de Wisal utiles à une étape, avec les repères déjà connus. Jamais de donnée personnelle dans l'adresse. */
export function liensEtape(step: Step, c: ContexteLiens): LienUtile[] {
  const projet = c.id;
  const city = c.city || undefined;
  const surface = entre(c.surfaceM2, SURFACE_PROJET.min, SURFACE_PROJET.max);
  const fauteuils = entre(c.chairs, 1, 50);
  const budget = entre(c.budgetMad, 0, 1_000_000_000);
  const montant = entre(c.budgetMad, MONTANT_SIMULATEUR.min, MONTANT_SIMULATEUR.max);
  const locaux: LienUtile = { cle: 'immo', texte: msg('projet.lien.immo', 'Voir les locaux'), href: lien('/immo', { city, projet }) };
  const cessions: LienUtile = { cle: 'transfer', texte: msg('projet.lien.transfer', 'Voir les cabinets à reprendre'), href: lien('/transfer', { city, projet }) };
  switch (step) {
    case 'local':
      return c.kind === 'takeover' ? [cessions, locaux] : [locaux, cessions];
    case 'finance': {
      const objet = { creation: 'premises', takeover: 'transfer', extension: 'works', equipment: 'equipment' }[c.kind];
      return [
        { cle: 'simulateur', texte: msg('projet.lien.simulateur', 'Simuler un financement'), href: lien('/finance#simulateur', { montant, objet, projet, depuis: 'projet' }) },
        { cle: 'dossier', texte: msg('projet.lien.dossier', 'Déposer un dossier'), href: lien('/finance/demande', { montant, objet, projet }) },
      ];
    }
    case 'design':
      return [
        { cle: 'design', texte: msg('projet.lien.design', 'Décrire mon aménagement'), href: lien('/design/projet', { ville: city, surface, fauteuils, budget, projet, depuis: 'projet' }) },
        { cle: 'architectes', texte: msg('projet.lien.architectes', 'Voir les architectes'), href: lien('/design', { projet }) },
      ];
    case 'build':
      return [
        { cle: 'build', texte: msg('projet.lien.build', 'Demander des devis'), href: lien('/build/devis', { ville: city, surface, fauteuils, budget, projet, depuis: 'projet' }) },
        { cle: 'entreprises', texte: msg('projet.lien.entreprises', 'Voir les entreprises'), href: lien('/build', { projet }) },
      ];
    case 'equip':
      return [
        { cle: 'equip', texte: msg('projet.lien.equip', 'Voir le matériel'), href: lien('/equip', { projet }) },
        { cle: 'supply', texte: msg('projet.lien.supply', 'Voir les fournitures'), href: '/supply' },
      ];
    case 'team':
      return [
        { cle: 'team', texte: msg('projet.lien.team', 'Publier une offre d’emploi'), href: lien('/espace/career/offres/nouvelle', { ville: city, projet }) },
        { cle: 'accompagnement', texte: msg('projet.lien.accompagnement', 'Confier ma recherche à Wisal'), href: lien('/espace/career', { projet, recherche: 1 }) },
      ];
    case 'opening':
      return [{ cle: 'guides', texte: msg('projet.lien.guides', 'Lire les guides d’installation'), href: '/media/guides' }];
    default:
      return [];
  }
}

const nombre = (v: string) => (v.trim() ? Number(v.replace(/\s/g, '')) : null);
/** Repères saisis (textes) vers l'API ; champ vide : `null`, qui efface. */
export function reperesApi(r: Reperes) {
  return { name: r.name.trim() || null, city: r.city || null, chairs: nombre(r.chairs), surfaceM2: nombre(r.surfaceM2), budgetMad: nombre(r.budgetMad), openingDate: r.openingDate || null };
}
/** Champs vides retirés : la création n'envoie que ce que la personne a écrit. */
export const renseignes = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as { [K in keyof T]?: NonNullable<T[K]> };

/** Actions qui se font dans l'étape elle-même, sur la page du projet. */
const SUR_PLACE = ['comparer_locaux', 'preparer_ouverture', 'marquer_etape_reglee', 'suivre_demarches', 'mettre_a_jour_etape', 'debloquer_etape'];
export const surPlace = (a: { key: string }) => SUR_PLACE.includes(a.key);
/** Où mène la prochaine action. Certaines se font sur la page du projet elle-même. */
export function hrefAction(projet: string, a: { key: string; step: Step; href: string }): string {
  if (a.key === 'completer_projet') return `/espace/projets/${projet}?modifier=1`;
  if (surPlace(a)) return `/espace/projets/${projet}#etape-${a.step}`;
  return avecProjet(a.key === 'simuler_financement' && !a.href.includes('#') ? `${a.href}#simulateur` : a.href, projet);
}
