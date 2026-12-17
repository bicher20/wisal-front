import { describe, expect, it } from 'vitest';
import { buildRss, escapeXml } from '../rss';

describe('flux RSS Wisal Media', () => {
  it('échappe les caractères spéciaux XML', () => {
    expect(escapeXml(`Prix & "devis" <cabinet> l'été`)).toBe('Prix &amp; &quot;devis&quot; &lt;cabinet&gt; l&apos;été');
  });

  it('produit un flux avec un élément par article, adresses absolues et champs facultatifs omis', () => {
    const xml = buildRss('https://wisal.ma', [
      { title: 'Ouvrir son cabinet & réussir', path: '/media/guides/ouvrir-son-cabinet', publishedAt: '2026-12-01T09:00:00.000Z', excerpt: 'Les étapes <clés>', category: { slug: 'installation', name: 'S’installer' } },
      { title: 'Sans date', path: '/media/sans-date', publishedAt: null, excerpt: null, category: null },
    ]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml).toContain('<title>Ouvrir son cabinet &amp; réussir</title>');
    expect(xml).toContain('<link>https://wisal.ma/media/guides/ouvrir-son-cabinet</link>');
    expect(xml).toContain('<pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate>');
    expect(xml).toContain('<description>Les étapes &lt;clés&gt;</description>');
    expect(xml).toContain('<atom:link href="https://wisal.ma/media/rss.xml" rel="self" type="application/rss+xml"/>');
    const second = xml.slice(xml.lastIndexOf('<item>'));
    expect(second).not.toContain('<pubDate>');
    expect(second).not.toContain('<description>');
  });
});
