import { NextResponse, type NextRequest } from 'next/server';
import { checkFor, resourceExists } from '@/lib/seo/not-found-proxy';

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
  const exists = await resourceExists(check, { base, internalToken: process.env.API_INTERNAL_TOKEN });
  if (exists) return NextResponse.next();
  // Adresse sans route : Next rend la page « introuvable » du site avec le statut 404
  return NextResponse.rewrite(new URL('/__introuvable', req.url));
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
  ],
};
