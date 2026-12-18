import type { ArticleCard } from './types';

/** Échappe le texte pour XML (titres, chapôs et rubriques viennent du CMS). */
export const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

/** Flux RSS 2.0 des articles et guides de Wisal Media. */
export function buildRss(site: string, items: Pick<ArticleCard, 'title' | 'path' | 'publishedAt' | 'excerpt' | 'category'>[]): string {
  const entries = items
    .map((a) =>
      [
        '<item>',
        `<title>${escapeXml(a.title)}</title>`,
        `<link>${site}${a.path}</link>`,
        `<guid isPermaLink="true">${site}${a.path}</guid>`,
        a.publishedAt ? `<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>` : '',
        a.excerpt ? `<description>${escapeXml(a.excerpt)}</description>` : '',
        a.category ? `<category>${escapeXml(a.category.name)}</category>` : '',
        '</item>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Actualités Wisal</title>
<link>${site}/media</link>
<description>Actualités et guides du dentaire au Maroc</description>
<language>fr-MA</language>
<atom:link href="${site}/media/rss.xml" rel="self" type="application/rss+xml"/>
${entries}
</channel>
</rss>`;
}
