import { describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const { clip, pageMetadata } = await import('../seo/metadata');
const { breadcrumbLd, organizationLd, websiteLd, itemListLd } = await import('../seo/jsonld');
const { citySlug, siteUrl } = await import('../seo/site');
const { urlsetXml, indexXml, STATIC_PATHS } = await import('../seo/sitemap');
const { llmsTxt } = await import('../seo/llms');
const robots = (await import('../../app/robots')).default;

describe('métadonnées', () => {
  it('canonical, Open Graph, carte X et noindex', () => {
    const m = pageMetadata({ title: 'Locaux à Fès', description: 'Description', path: '/immo/ville/fes', noindex: true });
    expect(m.alternates?.canonical).toBe('/immo/ville/fes');
    expect(m.openGraph).toMatchObject({ url: '/immo/ville/fes', siteName: 'Wisal.ma', locale: 'fr_MA' });
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(pageMetadata({ title: 't', description: 'd', path: '/' }).robots).toBeUndefined();
  });
  it('description coupée à 160 caractères sur un mot entier', () => {
    const d = clip('mot '.repeat(80), 160);
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d.endsWith('…')).toBe(true);
  });
});

describe('données structurées', () => {
  it('Organization et WebSite reliés par @id, sans données personnelles', () => {
    const org = organizationLd();
    expect(org).toMatchObject({ '@type': 'Organization', name: 'Wisal.ma', legalName: 'ALL MEDICAL SARL AU' });
    expect(JSON.stringify(org)).not.toMatch(/CIN|naissance/i);
    expect((websiteLd() as { publisher: { '@id': string } }).publisher['@id']).toBe((org as { '@id': string })['@id']);
  });
  it('BreadcrumbList et ItemList : positions et URL absolues', () => {
    const b = breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Immo', path: '/immo' }]) as unknown as { itemListElement: { position: number; item: string }[] };
    expect(b.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(b.itemListElement[1]!.item).toBe('http://site.test/immo');
    expect((itemListLd('x', [{ name: 'a', path: '/a' }]) as { numberOfItems: number }).numberOfItems).toBe(1);
  });
});

describe('robots, plans du site, llms.txt', () => {
  it('robots.txt : tous les robots IA autorisés, espaces privés bloqués, plan du site déclaré', () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const ai = rules.find((x) => Array.isArray(x.userAgent));
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended']) expect(ai!.userAgent).toContain(bot);
    for (const rule of rules) expect(rule.disallow).toEqual(expect.arrayContaining(['/espace', '/connexion', '/inscription', '/api/']));
    expect(r.sitemap).toBe('http://site.test/sitemap.xml');
  });
  it('XML échappé et URL absolues', () => {
    expect(urlsetXml([{ path: '/a?b=1&c=2', lastmod: '2026-12-17T00:00:00.000Z' }])).toContain('<loc>http://site.test/a?b=1&amp;c=2</loc><lastmod>2026-12-17T00:00:00.000Z</lastmod>');
    expect(indexXml([{ name: 'immo', lastmod: null }])).toContain('<loc>http://site.test/sitemaps/immo.xml</loc>');
    expect(STATIC_PATHS).not.toContain('/espace');
  });
  it('llms.txt : titre, résumé, entité et liens absolus', () => {
    const t = llmsTxt();
    expect(t.startsWith('# Wisal.ma\n\n> ')).toBe(true);
    expect(t).toContain('ALL MEDICAL SARL AU');
    expect(t).toContain('(http://site.test/immo)');
  });
  it('adresses de ville et URL du site', () => {
    expect(citySlug('Fès')).toBe('fes');
    expect(citySlug('Béni Mellal')).toBe('beni-mellal');
    expect(siteUrl('/')).toBe('http://site.test/');
    expect(siteUrl('/immo')).toBe('http://site.test/immo');
  });
});
