import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { clearNotFoundCache } from '@/lib/seo/not-found-proxy';

/**
 * Revalidation immédiate du cache du site, appelée par l'API après la publication ou le retrait d'un contenu
 * (pages légales, articles, annonces…). Protégée par le secret partagé REVALIDATE_TOKEN (en-tête Authorization: Bearer).
 * Corps : { tags: string[] } — étiquettes utilisées par les fonctions de données ('use cache' + cacheTag).
 */
const TAG = /^[a-z0-9][a-z0-9-]{0,119}$/;

function authorized(header: string | null): boolean {
  const secret = process.env.REVALIDATE_TOKEN;
  if (!secret || secret.length < 32 || !header?.startsWith('Bearer ')) return false;
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req.headers.get('authorization'))) return Response.json({ code: 'UNAUTHORIZED', message: 'Accès refusé.' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && TAG.test(t)) : [];
  if (!tags.length || tags.length > 50) return Response.json({ code: 'VALIDATION_ERROR', message: 'Liste d’étiquettes invalide.' }, { status: 400 });
  // expire: 0 — un contenu retiré (ex. page légale dépubliée) ne doit plus être servi, même périmé
  for (const t of tags) revalidateTag(t, { expire: 0 });
  // Fiche retirée, mise à la corbeille ou supprimée : le proxy doit répondre 404 tout de suite (admin-20)
  clearNotFoundCache();
  return Response.json({ revalidated: tags });
}
