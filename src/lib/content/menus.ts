import { cacheLife, cacheTag } from 'next/cache';
import { serverGet, FALLBACK_LIFE } from '../api';
import { ABOUT_PATH, PRICING_PATH, PROJECT_PATH, PUBLISH_PATH, type Rubric } from '../rubrics';

/** Menus du site modifiables dans l'admin (Contenus > Menus). Un lien peut pointer vers une rubrique : nom et adresse la suivent. */
export type MenuKey = 'header' | 'header_more' | 'header_actions' | 'footer';
export type MenuLinkRaw = { rubric?: string; label?: string; href?: string; title?: string; description?: string; children?: MenuLinkRaw[] };
/** `rubric` : clé de la rubrique liée (icône) ; absente pour un lien libre. */
export type MenuLink = { key: string; rubric?: string; label: string; href: string; title?: string; description?: string; children: MenuLink[] };

const R = (rubric: string): MenuLinkRaw => ({ rubric });
const ALL = ['immo', 'transfer', 'finance', 'equip', 'career', 'academy', 'design', 'build', 'supply', 'campus', 'lab', 'media'];

/**
 * Menus par défaut : servis si l'API ne répond pas ou si le menu n'a jamais été enregistré.
 * En-tête : un élément sans liens est un lien direct ; un élément avec des liens (`children`) est un besoin, rangé dans le seul panneau
 * « Rubriques ». Les 12 rubriques y figurent toutes. Un menu enregistré par l'équipe garde sa forme et ses liens.
 */
export const DEFAULT_MENUS: Record<MenuKey, MenuLinkRaw[]> = {
  header: [
    { label: 'Mon projet de cabinet', href: PROJECT_PATH, description: 'Les étapes de votre installation, au même endroit' },
    { label: 'M’installer', children: [R('immo'), { label: 'Annonces par ville', href: '/villes', description: 'Locaux, cessions et emplois près de chez vous' }] },
    { label: 'Reprendre ou céder', children: [R('transfer'), { label: 'Estimer mon cabinet', href: '/transfer/estimation', description: 'Une fourchette de valeur, à titre indicatif' }] },
    { label: 'Financer', children: [R('finance'), { label: 'Déposer un dossier', href: '/finance/demande', description: 'Votre projet et vos pièces, en ligne' }] },
    { label: 'Aménager', children: [R('design'), R('build')] },
    { label: 'Équiper', children: [R('equip'), R('supply'), R('lab')] },
    { label: 'Recruter ou postuler', children: [R('career'), { label: 'Espace candidats', href: '/candidats', description: 'Votre profil, votre CV et vos candidatures' }] },
    { label: 'Me former', children: [R('academy'), R('campus'), R('media')] },
    { label: 'Tarifs', href: PRICING_PATH, description: 'Ce qui est gratuit, ce qui est payant' },
  ],
  header_more: ALL.map(R),
  header_actions: [
    { label: 'Espace candidats', href: '/candidats' },
    { label: 'Publier une annonce', href: PUBLISH_PATH },
  ],
  footer: [
    { label: 'Rubriques', children: ALL.map(R) },
    {
      label: 'Ressources',
      children: [
        { label: 'Mon projet de cabinet', href: PROJECT_PATH },
        { label: 'Guides', href: '/media/guides' },
        { label: 'Actualités Wisal', href: '/media' },
        { label: 'Annonces par ville', href: '/villes' },
        { label: 'Espace candidats', href: '/candidats' },
        { label: 'Nos badges', href: '/badges-de-confiance' },
      ],
    },
    {
      label: 'Wisal',
      children: [
        { label: 'Qui sommes-nous', href: ABOUT_PATH },
        { label: 'Tarifs', href: PRICING_PATH },
        { label: 'Mentions légales', href: '/mentions-legales' },
        { label: 'Confidentialité', href: '/confidentialite' },
        { label: 'Conditions d’utilisation', href: '/conditions' },
        { label: 'Cookies', href: '/cookies' },
        { label: 'Conditions de vente', href: '/cgv' },
      ],
    },
  ],
};

export async function getMenuRaw(key: MenuKey): Promise<MenuLinkRaw[]> {
  'use cache';
  cacheTag('cms-menus');
  try {
    const m = await serverGet<{ items: MenuLinkRaw[]; exists?: boolean }>(`/api/cms/menus/${key}`);
    cacheLife('hours');
    return m.exists === false ? DEFAULT_MENUS[key] : m.items;
  } catch {
    // API injoignable : textes par défaut gardés une minute. Pas « seconds » : un cache aussi court est traité comme
    // donnée dynamique au pré-rendu et casserait le build (en-tête et pied de page sont dans la mise en page racine).
    cacheLife(FALLBACK_LIFE);
    return DEFAULT_MENUS[key];
  }
}

/** Résout les liens « rubrique » (nom, description et adresse du dictionnaire) ; un lien vers une rubrique inconnue est ignoré. */
export function resolveMenu(items: MenuLinkRaw[], rubrics: readonly Rubric[]): MenuLink[] {
  const out: MenuLink[] = [];
  items.forEach((i, n) => {
    const r = i.rubric ? rubrics.find((x) => x.key === i.rubric) : undefined;
    if (i.rubric && !r) return;
    const label = i.label || r?.label;
    const href = i.href || r?.href || '';
    if (!label) return;
    const title = i.title || (r && i.label && i.label !== r.label ? r.label : undefined);
    const description = i.description || r?.description;
    out.push({ key: `${n}-${i.rubric ?? (href || label)}`, ...(r ? { rubric: r.key } : {}), label, href, ...(title ? { title } : {}), ...(description ? { description } : {}), children: resolveMenu(i.children ?? [], rubrics) });
  });
  return out;
}

/** Tous les liens d'un menu : les liens directs, puis ceux rangés par besoin. */
const linksOf = (menu: MenuLink[]) => menu.flatMap((l) => (l.children.length ? l.children : [l]));

/**
 * En-tête prêt à afficher : liens directs, puis un seul panneau. Avec des besoins, le panneau les range ; une rubrique de la liste
 * « Plus » qu'aucun besoin ne contient (menu modifié par l'équipe) y reste, dans `more` : rien ne disparaît, rien n'est répété.
 * Sans besoin (menu simple de l'équipe), `more` est la liste du bouton « Plus ».
 */
export function headerLayout(header: MenuLink[], more: MenuLink[]) {
  const direct = header.filter((l) => !l.children.length);
  const needs = header.filter((l) => l.children.length);
  const shown = new Set([...direct, ...linksOf(needs)].map((l) => l.href));
  return { direct, needs, more: more.filter((l) => !shown.has(l.href)) };
}

export async function getMenus() {
  const { getDictionary } = await import('./dictionary');
  const { rubricsFrom } = await import('./rubrics');
  const [d, header, more, actions, footer] = await Promise.all([getDictionary(), getMenuRaw('header'), getMenuRaw('header_more'), getMenuRaw('header_actions'), getMenuRaw('footer')]);
  const rubrics = rubricsFrom(d);
  return { header: resolveMenu(header, rubrics), more: resolveMenu(more, rubrics), actions: resolveMenu(actions, rubrics), footer: resolveMenu(footer, rubrics), dictionary: d };
}
