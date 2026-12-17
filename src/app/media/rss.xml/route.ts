import { env } from '@/lib/env';
import { listArticles } from '@/lib/media/data';
import { buildRss } from '@/lib/media/rss';

/** Flux RSS des 20 derniers articles et guides de Wisal Media. */
export async function GET() {
  const { items } = await listArticles({ perPage: '20' });
  return new Response(buildRss(env.NEXT_PUBLIC_SITE_URL, items), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
