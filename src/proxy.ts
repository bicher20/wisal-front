import { NextResponse, type NextRequest } from 'next/server';
import { checkFor, probeResource } from '@/lib/seo/not-found-proxy';

/**
 * Redirection permanente (301 pour les moteurs), mais `no-store` : l'ancienne adresse peut redevenir la bonne (A → B → A,
 * fusion de catégories inversée). Un navigateur qui aurait gardé A → B tournerait en rond avec B → A ; une 308 se garde
 * aussi longtemps qu'une 301.
 */
const moved = (to: string, req: NextRequest) => NextResponse.redirect(new URL(to, req.url), { status: 301, headers: { 'Cache-Control': 'no-store' } });

/**
 * Proxy Next 16 (ex-middleware) : vrai statut 404 pour les adresses inconnues des routes dynamiques publiques (#42),
 * avant le rendu (la coquille pré-rendue partirait sinon en 200). Les pages valides ne sont pas modifiées ;
 * si l'API ne répond pas, la page est rendue normalement (sa propre règle notFound() s'applique).
 */
export async function proxy(req: NextRequest) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return NextResponse.next();
  const check = checkFor(req.nextUrl.pathname);
  if (!check) return NextResponse.next();
  const base = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) return NextResponse.next();
  // Rubrique Actualités fusionnée dans une autre (écran « Catégories », #50) : redirection permanente (SEO conservé)
  const merged = /^\/media\/categorie\/([a-z0-9-]+)\/?$/.exec(req.nextUrl.pathname);
  if (merged) {
    const to = await mergedCategory(base, merged[1]!);
    if (to) return moved(`/media/categorie/${to}`, req);
  }
  // Catégorie fusionnée dans une autre (Immobilier, Emploi, Équipement, Formation : tech-05) : redirection permanente
  if (check.kind === 'category') {
    const to = await mergedTaxonomyCategory(base, check.rubric, check.slug);
    if (to) return moved(to, req);
  }
  const { exists, movedTo } = await probeResource(check, { base, internalToken: process.env.API_INTERNAL_TOKEN });
  // Article ou guide dont l'équipe a changé l'adresse (404 PAGE_MOVED) : redirection permanente dans la même rubrique.
  if (movedTo) return moved(req.nextUrl.pathname.replace(/[^/]+\/?$/, movedTo) + req.nextUrl.search, req);
  if (exists) return NextResponse.next();
  // Adresse sans route : Next rend la page « introuvable » du site avec le statut 404
  return NextResponse.rewrite(new URL('/__introuvable', req.url));
}

/** Adresse de destination d'une rubrique fusionnée (null : rubrique normale, inconnue ou API indisponible). */
async function mergedCategory(base: string, slug: string): Promise<string | null> {
  try {
    const res = await fetch(new URL(`/api/media/categories/${slug}`, base), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { redirectTo?: string };
    return body.redirectTo && /^[a-z0-9-]+$/.test(body.redirectTo) ? body.redirectTo : null;
  } catch {
    return null;
  }
}

/** Adresse de la catégorie cible d'une catégorie fusionnée (null : catégorie normale, inconnue ou API indisponible). */
async function mergedTaxonomyCategory(base: string, rubric: string, slug: string): Promise<string | null> {
  try {
    const res = await fetch(new URL(`/api/seo/categories?rubric=${encodeURIComponent(rubric)}`, base), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
    if (!res.ok) return null;
    const body = (await res.json()) as { redirects?: { from: string; path: string }[] };
    const r = body.redirects?.find((x) => x.from === slug);
    return r && /^\/[a-z]+\/[a-z]+\/[a-z0-9-]+$/.test(r.path) ? r.path : null;
  } catch {
    return null;
  }
}

export const config = {
  matcher: [
    '/ar/:slug',
    '/immo/annonce/:slug',
    '/transfer/annonce/:slug',
    '/career/:slug',
    '/campus/evenements/:slug',
    '/academy/:slug',
    '/design/pro/:slug',
    '/build/pro/:slug',
    '/equip/:slug',
    '/supply/:slug',
    '/lab/:slug',
    '/media/:slug',
    '/media/guides/:slug',
    '/media/categorie/:slug',
    '/(immo|transfer|career)/ville/:city',
    // Pages catégories (#51)
    '/immo/type/:slug',
    '/career/metier/:slug',
    '/equip/categorie/:slug',
    '/academy/theme/:slug',
  ],
};
