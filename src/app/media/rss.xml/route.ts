import { env } from '@/lib/env';
import { listArticles } from '@/lib/media/data';
import { buildRss } from '@/lib/media/rss';
import { withoutExamples } from '@/lib/seo/example';

/**
 * Flux RSS des 20 derniers articles et guides de Wisal Media (hors données d'exemple). Les exemples sont écartés APRÈS
 * la lecture : on parcourt quelques pages pour que des exemples récents ne vident pas le flux (constaté le 19/12 : flux
 * vide quand les données d'exemple étaient chargées).
 */
export async function GET() {
  const items: Awaited<ReturnType<typeof listArticles>>['items'] = [];
  for (let page = 1; page <= 5 && items.length < 20; page++) {
    const r = await listArticles({ perPage: '50', page: String(page) });
    items.push(...withoutExamples(r.items));
    if (page >= r.pages) break;
  }
  return new Response(buildRss(env.NEXT_PUBLIC_SITE_URL, items.slice(0, 20)), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
