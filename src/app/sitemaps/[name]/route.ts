import { sitemapSection, STATIC_PATHS, urlsetXml, XML_HEADERS } from '@/lib/seo/sitemap';

type Ctx = { params: Promise<{ name: string }> };

/** Plan d'une section : /sitemaps/immo.xml, /sitemaps/career.xml, /sitemaps/pages-fixes.xml… */
export async function GET(_req: Request, { params }: Ctx) {
  const { name: file } = await params;
  const m = /^([a-z-]{2,30})\.xml$/.exec(file);
  if (!m) return new Response('Introuvable', { status: 404 });
  const name = m[1]!;
  const entries = name === 'pages-fixes' ? STATIC_PATHS.map((path) => ({ path, lastmod: null })) : await sitemapSection(name);
  if (!entries.length && name !== 'pages-fixes') return new Response('Introuvable', { status: 404 });
  return new Response(urlsetXml(entries), { headers: XML_HEADERS });
}
