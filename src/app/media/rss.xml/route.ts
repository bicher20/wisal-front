import { env } from '@/lib/env';
import { listArticles } from '@/lib/media/data';
import { buildRss } from '@/lib/media/rss';
import { withoutExamples } from '@/lib/seo/example';

/** Flux RSS des 20 derniers articles et guides de Wisal Media (hors données d'exemple). */
export async function GET() {
  const { items } = await listArticles({ perPage: '20' });
  return new Response(buildRss(env.NEXT_PUBLIC_SITE_URL, withoutExamples(items)), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
