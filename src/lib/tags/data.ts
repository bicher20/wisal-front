import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import type { PublicTarget, TagPageData, TagPreview } from './types';

/** Page tag (contenus publiés par rubrique) ; `redirectTo` pour un tag fusionné ; null si inconnu. */
export async function getTagPage(slug: string): Promise<TagPageData | { redirectTo: string } | null> {
  'use cache';
  cacheTag('tags', `tag-${slug}`);
  try {
    const r = await serverGet<TagPageData | { redirectTo: string }>(`/api/tags/${encodeURIComponent(slug)}`, { query: { perType: 6 } });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if ((err as { status?: number }).status === 404 || (err as { status?: number }).status === 400) return null;
    // API indisponible : page d'erreur « Réessayer » (error.tsx), jamais une fausse page 404 mise en cache (parcours-07)
    throw err;
  }
}

/** Suggestions croisées : contenus publiés qui partagent le plus de tags avec un contenu. */
export async function getRelated(target: PublicTarget, id: string, want: PublicTarget[], limit = 3): Promise<Partial<Record<PublicTarget, TagPreview[]>>> {
  'use cache';
  cacheTag('tags', 'related');
  const qs = `target=${target}&id=${encodeURIComponent(id)}&limit=${limit}&${want.map((w) => `want=${w}`).join('&')}`;
  try {
    const r = await serverGet<{ groups: Partial<Record<PublicTarget, TagPreview[]>> }>(`/api/tags/related?${qs}`);
    cacheLife('minutes');
    return r.groups;
  } catch {
    // Bloc facultatif : jamais d'erreur de page pour une suggestion
    cacheLife('seconds');
    return {};
  }
}

export async function getTagSitemap(): Promise<{ slug: string; updatedAt: string | null }[]> {
  'use cache';
  cacheTag('tags', 'sitemap');
  try {
    const r = await serverGet<{ items: { slug: string; updatedAt: string | null }[] }>('/api/tags/sitemap');
    cacheLife('hours');
    return r.items;
  } catch {
    cacheLife('seconds');
    return [];
  }
}
