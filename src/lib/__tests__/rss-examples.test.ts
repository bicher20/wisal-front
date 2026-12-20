import { describe, expect, it, vi } from 'vitest';

// Flux RSS d'Actualités : des contenus d'exemple récents ne doivent pas le vider (constaté pendant les e2e du 19/12).
const pages: Record<string, { items: { slug: string; isExample: boolean }[]; pages: number }> = {
  '1': { items: Array.from({ length: 50 }, (_, i) => ({ slug: `exemple-${i}`, isExample: true })), pages: 2 },
  '2': { items: [{ slug: 'vrai-article', isExample: false }], pages: 2 },
};
vi.mock('@/lib/media/data', () => ({ listArticles: vi.fn(async (f: { page: string }) => pages[f.page]) }));
vi.mock('@/lib/media/rss', () => ({ buildRss: (_u: string, items: { slug: string }[]) => items.map((i) => i.slug).join(',') }));
vi.mock('@/lib/env', () => ({ env: { NEXT_PUBLIC_SITE_URL: 'http://site.test' } }));

describe('/media/rss.xml', () => {
  it('écarte les exemples et lit la page suivante', async () => {
    const { GET } = await import('../../app/media/rss.xml/route');
    expect(await (await GET()).text()).toBe('vrai-article');
  });
});
