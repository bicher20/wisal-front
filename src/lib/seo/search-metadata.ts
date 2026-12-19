import type { Metadata } from 'next';
import { cityFromSlug, cityStats, type CityRubric } from './cities';
import { cityMetadata } from './city-metadata';
import { citySlug } from './site';
import { getCities } from '../content/cities-server';

type Params = Record<string, string | string[] | undefined>;

/** Paramètres qui ne changent que l'ordre ou la présentation (jamais indexés) et recherche libre (résultats de recherche interne). */
const SORT_KEYS = ['sort', 'tri'];
const QUERY_KEYS = ['q'];
const MAX_PAGE = 500;

export type SearchSeoKind =
  | { kind: 'base' }
  | { kind: 'city'; slug: string }
  | { kind: 'page'; page: number }
  | { kind: 'filtered'; citySlug: string | null }
  | { kind: 'noindex'; reason: 'sort' | 'query' | 'page' | 'city-page' };

/** Valeurs non vides des paramètres connus de la page (les autres sont ignorés, comme par la recherche). */
export function knownParams(sp: Params, keys: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) {
    const v = sp[k];
    if (typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, 100);
  }
  return out;
}

/**
 * Règle d'indexation des listes filtrables (benchmark : Google Search Central — navigation à facettes et pagination,
 * pratique des portails immobiliers qui n'indexent qu'une URL propre par ville). Détail : docs/decisions-front.md.
 * - aucun filtre → page de base ;
 * - ville seule (connue) → URL canonique de la page ville (/immo/ville/fes) ;
 * - page N ≥ 2 seule → canonical propre (/immo?page=2), indexable ;
 * - tri, recherche libre, page invalide ou page ≥ 2 d'une liste filtrée → noindex, follow (sans canonical croisé) ;
 * - toute autre combinaison de filtres → canonical vers la page ville si une ville connue est choisie, sinon la page de base.
 */
export function classifySearch(params: Record<string, string>, isKnownCity: (slug: string) => boolean, cityKey: string | null = 'city'): SearchSeoKind {
  const keys = Object.keys(params);
  if (keys.some((k) => SORT_KEYS.includes(k))) return { kind: 'noindex', reason: 'sort' };
  if (keys.some((k) => QUERY_KEYS.includes(k))) return { kind: 'noindex', reason: 'query' };
  let page = 1;
  if (params.page !== undefined) {
    if (!/^\d{1,4}$/.test(params.page) || Number(params.page) < 1 || Number(params.page) > MAX_PAGE) return { kind: 'noindex', reason: 'page' };
    page = Number(params.page);
  }
  const filters = keys.filter((k) => k !== 'page');
  const slug = cityKey && params[cityKey] ? citySlug(params[cityKey]) : null;
  const knownCity = slug && isKnownCity(slug) ? slug : null;
  if (filters.length === 0) return page > 1 ? { kind: 'page', page } : { kind: 'base' };
  if (page > 1) return { kind: 'noindex', reason: knownCity && filters.length === 1 ? 'city-page' : 'page' };
  if (filters.length === 1 && cityKey && filters[0] === cityKey && knownCity) return { kind: 'city', slug: knownCity };
  return { kind: 'filtered', citySlug: knownCity };
}

const NOINDEX: Metadata['robots'] = { index: false, follow: true };

/** Retire le canonical (et l'URL Open Graph) d'une page en noindex : Google déconseille de mêler noindex et canonical croisé. */
function asNoindex(m: Metadata, title?: string): Metadata {
  const rest = { ...m };
  delete rest.alternates;
  return { ...rest, ...(title ? { title } : {}), openGraph: m.openGraph ? { ...m.openGraph, url: undefined } : undefined, robots: NOINDEX };
}

/** Variante paginée : canonical propre et titre distinct (« — page 2 ») pour éviter les titres en double. */
function asPage(m: Metadata, baseUrl: string, page: number): Metadata {
  const title = `${m.title as string} — page ${page}`;
  const url = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}page=${page}`;
  return { ...m, title, alternates: { ...m.alternates, canonical: url }, openGraph: { ...m.openGraph, title, url } };
}

/**
 * Métadonnées d'une page de recherche à pages villes (Immo, Transfer, Career) : la page de base vient de l'admin
 * (rubricMetadata), la ville seule devient la page ville, le reste suit classifySearch.
 */
export async function citySearchMetadata(rubric: CityRubric, sp: Params, keys: readonly string[], base: Metadata): Promise<Metadata> {
  const params = knownParams(sp, keys);
  const [stats, known] = await Promise.all([cityStats(), getCities()]);
  const kind = classifySearch(params, (slug) => cityFromSlug(slug, stats, known) !== null);
  switch (kind.kind) {
    case 'base':
      return base;
    case 'page':
      return asPage(base, `/${rubric}`, kind.page);
    case 'city': {
      const m = await cityMetadata(rubric, kind.slug);
      // Page ville encore mince (noindex) : la recherche équivalente l'est aussi, sans canonical croisé
      return (m.robots as { index?: boolean } | undefined)?.index === false ? asNoindex(m) : m;
    }
    case 'filtered': {
      if (!kind.citySlug) return base;
      const m = await cityMetadata(rubric, kind.citySlug);
      return (m.robots as { index?: boolean } | undefined)?.index === false ? asNoindex(m) : m;
    }
    case 'noindex':
      return asNoindex(base);
  }
}

/** Même règle pour un catalogue sans pages villes (Supply) : une catégorie seule est une page de base à part entière. */
export function catalogSearchMetadata(
  path: string,
  sp: Params,
  keys: readonly string[],
  base: Metadata,
  category: { key: string; resolve: (slug: string) => { title: string; description: string } | null },
): Metadata {
  const params = knownParams(sp, keys);
  const catSlug = params[category.key];
  const cat = catSlug ? category.resolve(catSlug) : null;
  // La catégorie joue le rôle de la ville : on la retire des filtres, et la page de base devient celle de la catégorie
  const rest = Object.fromEntries(Object.entries(params).filter(([k]) => k !== category.key));
  const root: Metadata = cat
    ? { ...base, title: cat.title, description: cat.description, alternates: { ...base.alternates, canonical: `${path}?${category.key}=${encodeURIComponent(catSlug!)}` }, openGraph: { ...base.openGraph, title: cat.title, description: cat.description, url: `${path}?${category.key}=${encodeURIComponent(catSlug!)}` } }
    : base;
  if (catSlug && !cat) return asNoindex(base);
  const kind = classifySearch(rest, () => false, null);
  switch (kind.kind) {
    case 'base':
    case 'filtered':
      return root;
    case 'page':
      return asPage(root, (root.alternates?.canonical as string | undefined) ?? path, kind.page);
    default:
      return asNoindex(root);
  }
}

/**
 * Liste filtrable sans pages villes ni catégories indexables (Lab) : filtres → canonical vers la page de base,
 * page N ≥ 2 seule → canonical propre ; tri, recherche libre (?q=) et page invalide → noindex, follow.
 */
export function listSearchMetadata(path: string, sp: Params, keys: readonly string[], base: Metadata): Metadata {
  const kind = classifySearch(knownParams(sp, [...keys, ...SORT_KEYS]), () => false, null);
  switch (kind.kind) {
    case 'base':
    case 'filtered':
      return base;
    case 'page':
      return asPage(base, path, kind.page);
    default:
      return asNoindex(base);
  }
}
