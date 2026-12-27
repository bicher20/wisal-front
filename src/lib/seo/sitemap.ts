import { cacheLife, cacheTag } from 'next/cache';
import { ApiError, serverGet } from '../api';
import { RUBRICS } from '../rubrics';
import { siteUrl } from './site';

export type SitemapEntry = { path: string; lastmod: string | null };
export type SitemapSection = { name: string; count: number; lastmod: string | null };

/** Pages fixes indexables (accueils de rubriques, pages d'information). Les espaces privés et formulaires en sont exclus. */
export const STATIC_PATHS = [
  '/',
  ...RUBRICS.map((r) => r.href),
  '/mon-projet',
  '/candidats',
  '/media/guides',
  '/equip/occasion',
  '/transfer/ceder',
  '/transfer/estimation',
  '/design/projet',
  '/build/devis',
  '/villes',
  '/badges-de-confiance',
  '/tarifs',
  '/qui-sommes-nous',
];

/** Sections servies par l'API (branche feat/seo). Avant sa fusion, repli sur l'ancien plan du CMS. */
export async function sitemapSections(): Promise<SitemapSection[]> {
  'use cache';
  cacheTag('sitemap');
  try {
    const r = await serverGet<{ sections: SitemapSection[] }>('/api/seo/sitemap');
    cacheLife('minutes');
    return r.sections;
  } catch (err) {
    cacheLife('seconds');
    if (err instanceof ApiError && err.status === 404) return (await legacyEntries()).length ? [{ name: 'contenus', count: 0, lastmod: null }] : [];
    return [];
  }
}

export async function sitemapSection(name: string): Promise<SitemapEntry[]> {
  'use cache';
  cacheTag('sitemap');
  if (name === 'contenus') {
    cacheLife('minutes');
    return legacyEntries();
  }
  try {
    const r = await serverGet<{ items: SitemapEntry[] }>(`/api/seo/sitemap/${encodeURIComponent(name)}`);
    cacheLife('minutes');
    return r.items;
  } catch {
    cacheLife('seconds');
    return [];
  }
}

/** Ancien flux /api/cms/sitemap (API sans module SEO) : seules les URL qui existent sur le site sont gardées. */
async function legacyEntries(): Promise<SitemapEntry[]> {
  try {
    const r = await serverGet<{ items: { path: string; lastmod: string | null }[] }>('/api/cms/sitemap');
    return r.items.filter((i) => /^\/(immo|transfer)\/annonce\/|^\/(ar\/)?(mentions-legales|confidentialite|conditions|cookies|cgv)$/.test(i.path));
  } catch {
    return [];
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function urlsetXml(entries: SitemapEntry[]) {
  const body = entries
    .map((e) => `  <url><loc>${esc(siteUrl(e.path))}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function indexXml(names: { name: string; lastmod: string | null }[]) {
  const body = names
    .map((s) => `  <sitemap><loc>${esc(siteUrl(`/sitemaps/${s.name}.xml`))}</loc>${s.lastmod ? `<lastmod>${s.lastmod}</lastmod>` : ''}</sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export const XML_HEADERS = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' };
