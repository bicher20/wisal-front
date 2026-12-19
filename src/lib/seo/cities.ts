import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import { DEFAULT_CITIES } from '../content/cities';
import type { DictItem } from '../content/shared';
import { citySlug } from './site';

export type CityRubric = 'immo' | 'transfer' | 'career';
export type CityStat = { rubric: CityRubric; city: string; slug: string; count: number; indexable: boolean };

/** Sous ce seuil, la page ville existe mais reste en noindex (même règle que l'API). */
export const CITY_MIN_LISTINGS = 3;

/** Villes avec annonces actives (API feat/seo). Si l'API ne fournit pas encore ces chiffres : liste vide. */
export async function cityStats(): Promise<CityStat[]> {
  'use cache';
  cacheTag('sitemap');
  try {
    const r = await serverGet<{ items: CityStat[] }>('/api/seo/cities');
    cacheLife('minutes');
    return r.items;
  } catch {
    cacheLife('seconds');
    return [];
  }
}

/**
 * Nom de ville (avec accents) à partir de l'adresse : villes de l'admin (code stable ou nom), puis villes vues dans les annonces.
 * `known` : liste « villes » du dictionnaire (getCities) ; par défaut celle du code.
 */
export function cityFromSlug(slug: string, stats: CityStat[], known: DictItem[] = DEFAULT_CITIES): string | null {
  return known.find((c) => c.value === slug || citySlug(c.label) === slug)?.label ?? stats.find((s) => s.slug === slug)?.city ?? null;
}

export type CityIntro = { title: string; excerpt: string | null; html: string[]; seo: { title?: string; description?: string } };

/** Texte d'introduction rédigé dans le CMS (page de type « city », adresse « immo-fes »), modifiable dans l'admin. */
export async function cityIntro(rubric: CityRubric, slug: string): Promise<CityIntro | null> {
  'use cache';
  cacheTag('cms-city');
  try {
    const p = await serverGet<{ title: string; excerpt: string | null; blocks: { type: string; html?: string }[]; seo: CityIntro['seo'] }>(`/api/cms/pages/city/${rubric}-${slug}`);
    cacheLife('hours');
    return { title: p.title, excerpt: p.excerpt, seo: p.seo ?? {}, html: p.blocks.filter((b) => b.type === 'rich_text' && b.html).map((b) => b.html!) };
  } catch {
    cacheLife('minutes');
    return null;
  }
}
