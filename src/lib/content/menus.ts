import { cacheLife, cacheTag } from 'next/cache';
import { serverGet, FALLBACK_LIFE } from '../api';
import type { Rubric } from '../rubrics';

/** Menus du site modifiables dans l'admin (Contenus > Menus). Un lien peut pointer vers une rubrique : nom et adresse la suivent. */
export type MenuKey = 'header' | 'header_more' | 'header_actions' | 'footer';
export type MenuLinkRaw = { rubric?: string; label?: string; href?: string; title?: string; description?: string; children?: MenuLinkRaw[] };
export type MenuLink = { key: string; label: string; href: string; title?: string; description?: string; children: MenuLink[] };

const R = (rubric: string): MenuLinkRaw => ({ rubric });
const ALL = ['immo', 'transfer', 'finance', 'equip', 'career', 'academy', 'design', 'build', 'supply', 'campus', 'lab', 'media'];

/** Menus par défaut (identiques au site avant l'admin) : servis si l'API ne répond pas ou si le menu n'a jamais été enregistré. */
export const DEFAULT_MENUS: Record<MenuKey, MenuLinkRaw[]> = {
  header: [R('immo'), { rubric: 'transfer', label: 'Cession', title: 'Cession de cabinets' }, R('finance'), R('equip'), R('career'), R('academy')],
  header_more: ALL.slice(6).map(R),
  header_actions: [
    { label: 'Espace candidats', href: '/candidats' },
    { label: 'Publier une annonce', href: '/immo/publier' },
  ],
  footer: [
    { label: 'Rubriques', children: ALL.map(R) },
    {
      label: 'Ressources',
      children: [
        { label: 'Guides', href: '/media/guides' },
        { label: 'Actualités Wisal', href: '/media' },
        { label: 'Annonces par ville', href: '/villes' },
        { label: 'Emploi et stages', href: '/candidats' },
        { label: 'Nos badges', href: '/badges-de-confiance' },
      ],
    },
    {
      label: 'Wisal',
      children: [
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
    out.push({ key: `${n}-${i.rubric ?? href}`, label, href, ...(title ? { title } : {}), ...(description ? { description } : {}), children: resolveMenu(i.children ?? [], rubrics) });
  });
  return out;
}

export async function getMenus() {
  const { getDictionary } = await import('./dictionary');
  const { rubricsFrom } = await import('./rubrics');
  const [d, header, more, actions, footer] = await Promise.all([getDictionary(), getMenuRaw('header'), getMenuRaw('header_more'), getMenuRaw('header_actions'), getMenuRaw('footer')]);
  const rubrics = rubricsFrom(d);
  return { header: resolveMenu(header, rubrics), more: resolveMenu(more, rubrics), actions: resolveMenu(actions, rubrics), footer: resolveMenu(footer, rubrics), dictionary: d };
}
