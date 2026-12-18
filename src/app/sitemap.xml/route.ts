import { indexXml, sitemapSections, XML_HEADERS } from '@/lib/seo/sitemap';

/** Index des plans du site : une section par rubrique (fournie par l'API) + les pages fixes. */
export async function GET() {
  const sections = await sitemapSections();
  return new Response(indexXml([{ name: 'pages-fixes', lastmod: null }, ...sections]), { headers: XML_HEADERS });
}
