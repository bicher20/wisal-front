import { LEGAL_SLUGS } from '../legal/slugs';
import { DEFAULT_CITIES } from '../content/cities';

/**
 * Vrai statut HTTP 404 pour les adresses inconnues des routes dynamiques publiques (#42).
 * Avec Cache Components, la coquille pré-rendue part en 200 avant que la page ne sache que la ressource n'existe pas
 * (notFound() ajoute alors seulement noindex). Le proxy vérifie donc l'existence AVANT le rendu (doc Next :
 * guides/streaming « The HTTP contract »). Règle de prudence : si l'API ne répond pas, la page est servie normalement.
 */
export type Check =
  | { kind: 'static'; ok: boolean }
  /** Ressource à vérifier auprès de l'API (GET public, sans cookie : même vue que le rendu mis en cache). */
  | { kind: 'api'; path: string }
  /** Page ville : ville connue, sinon présente dans les statistiques de l'API. */
  | { kind: 'city'; rubric: 'immo' | 'transfer' | 'career'; slug: string }
  /** Page catégorie (#51) : catégorie active de la taxonomie (décompte de l'API). */
  | { kind: 'category'; rubric: 'immo' | 'career' | 'equip' | 'academy'; slug: string };

/** Pages catégories (#51) : préfixe d'adresse → rubrique. */
const CATEGORY_ROUTE = /^\/(?:(immo)\/type|(career)\/metier|(equip)\/categorie|(academy)\/theme)\/([^/]+)$/;

const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/i;
const enc = encodeURIComponent;

/** Routes dynamiques publiques → vérification (null : route non concernée, laissée au rendu normal). */
const ROUTES: [RegExp, (v: string) => Check][] = [
  [/^\/ar\/([^/]+)$/, (s) => ({ kind: 'static', ok: (LEGAL_SLUGS as readonly string[]).includes(s) })],
  [/^\/immo\/annonce\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/immo/listings/${enc(s)}` })],
  [/^\/transfer\/annonce\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/transfer/listings/${enc(s)}` })],
  [/^\/career\/(?!ville$|metier$)([^/]+)$/, (s) => ({ kind: 'api', path: `/api/career/jobs/${enc(s)}` })],
  [/^\/campus\/evenements\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/campus/events/${enc(s)}` })],
  [/^\/academy\/(?!theme$)([^/]+)$/, (s) => ({ kind: 'api', path: `/api/academy/courses/${enc(s)}` })],
  [/^\/(?:design|build)\/pro\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/pros/${enc(s)}` })],
  [/^\/equip\/(?!comparer$|occasion$|categorie$)([^/]+)$/, (s) => ({ kind: 'api', path: `/api/equip/products/${enc(s)}` })],
  [/^\/supply\/(?!commande$|panier$|suivi$)([^/]+)$/, (s) => ({ kind: 'api', path: `/api/supply/products/${enc(s)}` })],
  [/^\/lab\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/lab/labs/${enc(s)}` })],
  [/^\/media\/guides\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/media/articles/guide/${enc(s)}` })],
  [/^\/media\/categorie\/([^/]+)$/, (s) => ({ kind: 'api', path: `/api/media/categories/${enc(s)}` })],
  [/^\/media\/(?!guides$|categorie$|rss\.xml$)([^/]+)$/, (s) => ({ kind: 'api', path: `/api/media/articles/article/${enc(s)}` })],
];

/** Vérification à faire pour une adresse, ou null si la route n'est pas concernée. */
export function checkFor(pathname: string): Check | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const city = /^\/(immo|transfer|career)\/ville\/([^/]+)$/.exec(path);
  if (city) {
    const slug = safeDecode(city[2]!);
    if (slug === null || !SLUG.test(slug)) return { kind: 'static', ok: false };
    if (DEFAULT_CITIES.some((c) => c.value === slug)) return { kind: 'static', ok: true };
    return { kind: 'city', rubric: city[1] as 'immo' | 'transfer' | 'career', slug };
  }
  // Préfixe seul des pages catégories (pas de page) : vrai 404 plutôt que la fiche « introuvable » en 200
  if (/^\/(?:career\/metier|equip\/categorie|academy\/theme)$/.test(path)) return { kind: 'static', ok: false };
  const cat = CATEGORY_ROUTE.exec(path);
  if (cat) {
    const slug = safeDecode(cat[5]!);
    if (slug === null || !SLUG.test(slug)) return { kind: 'static', ok: false };
    return { kind: 'category', rubric: (cat[1] ?? cat[2] ?? cat[3] ?? cat[4]) as 'immo' | 'career' | 'equip' | 'academy', slug };
  }
  for (const [re, check] of ROUTES) {
    const m = re.exec(path);
    if (!m) continue;
    const v = safeDecode(m[1]!);
    if (v === null || !SLUG.test(v)) return { kind: 'static', ok: false };
    return check(v);
  }
  return null;
}

function safeDecode(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Résolution (avec cache mémoire court)

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;
/**
 * Cache partagé par le proxy et la route /api/revalidate (même processus Node, mais modules chargés séparément) :
 * porté par globalThis pour que la revalidation d'un contenu retiré vide aussi ce cache (admin-20 : une fiche retirée
 * répondait 200 « introuvable » pendant 60 s au lieu de 404).
 */
const holder = globalThis as typeof globalThis & { __wisalProbeCache?: Map<string, { exists: boolean; until: number }> };
const cache = (holder.__wisalProbeCache ??= new Map<string, { exists: boolean; until: number }>());
/**
 * Seule une ressource présente est mise en cache (60 s). Une absence ne l'est jamais : une annonce ou une formation
 * consultée (ou préchargée par un lien) juste avant sa publication doit s'afficher dès qu'elle est publiée.
 */
const TTL_FOUND = 60_000;
const MAX_ENTRIES = 5000;

function remember(key: string, exists: boolean, now: number) {
  if (!exists) return;
  if (cache.size >= MAX_ENTRIES) cache.clear();
  cache.set(key, { exists, until: now + TTL_FOUND });
}

/**
 * `movedTo` : nouvel identifiant d'un article ou d'un guide dont l'adresse a changé (404 `PAGE_MOVED`). `ended` : annonce qui était en
 * ligne et dont la durée est finie (404 `LISTING_ENDED`) ; l'API ne le dit jamais d'une cession, ni d'une annonce retirée ou retenue.
 */
type Probe = { exists: boolean; movedTo?: string; ended?: true };

/** Réponse de l'API : true existe, false 404/400, null indéterminé (API indisponible : on laisse passer). */
async function apiProbe(base: string, path: string, fetcher: Fetcher, headers: Record<string, string>): Promise<Probe | null> {
  try {
    const res = await fetcher(new URL(path, base).toString(), { headers: { Accept: 'application/json', 'X-Wisal-Probe': '1', ...headers }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
    if (res.ok) return { exists: true };
    if (res.status === 404) {
      const body = (await res.json().catch(() => null)) as { code?: string; details?: { redirectTo?: unknown } } | null;
      const to = body?.code === 'PAGE_MOVED' ? body.details?.redirectTo : null;
      // Identifiant seul, jamais un chemin ni une adresse : la redirection reste dans la même rubrique du site
      if (typeof to === 'string' && SLUG.test(to) && !path.endsWith(`/${to}`)) return { exists: false, movedTo: to };
      return body?.code === 'LISTING_ENDED' ? { exists: false, ended: true } : { exists: false };
    }
    if (res.status === 400) return { exists: false };
    return null;
  } catch {
    return null;
  }
}

/** true : la ressource existe ou ne peut pas être vérifiée ; false : 404 certain. */
export async function resourceExists(check: Check, opts: ProbeOptions): Promise<boolean> {
  return (await probeResource(check, opts)).exists;
}

type ProbeOptions = { base: string; fetcher?: Fetcher; internalToken?: string; now?: number };

/** Comme resourceExists, avec la nouvelle adresse d'une page déplacée. */
export async function probeResource(check: Check, opts: ProbeOptions): Promise<Probe> {
  if (check.kind === 'static') return { exists: check.ok };
  const fetcher = opts.fetcher ?? fetch;
  const headers: Record<string, string> = opts.internalToken ? { 'X-Wisal-Internal': opts.internalToken } : {};
  const now = opts.now ?? Date.now();
  const key = check.kind === 'api' ? check.path : `${check.kind}:${check.rubric}:${check.slug}`;
  const hit = cache.get(key);
  if (hit && hit.until > now) return { exists: hit.exists };
  let exists: boolean | null;
  if (check.kind === 'api') {
    const probe = await apiProbe(opts.base, check.path, fetcher, headers);
    if (probe?.movedTo || probe?.ended) return probe;
    exists = probe?.exists ?? null;
  } else if (check.kind === 'category') {
    try {
      const res = await fetcher(new URL(`/api/seo/categories?rubric=${check.rubric}`, opts.base).toString(), { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
      exists = res.ok ? ((await res.json()) as { items: { slug: string }[] }).items.some((c) => c.slug === check.slug) : null;
    } catch {
      exists = null;
    }
  } else {
    try {
      const res = await fetcher(new URL('/api/seo/cities', opts.base).toString(), { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
      exists = res.ok ? ((await res.json()) as { items: { slug: string }[] }).items.some((c) => c.slug === check.slug) : null;
      // Ville ajoutée par l'équipe (Libellés et listes > Villes proposées), même sans annonce : la page existe
      if (exists === false) {
        const d = await fetcher(new URL('/api/content/dictionary', opts.base).toString(), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(2500), cache: 'no-store' });
        if (d.ok) exists = ((await d.json()) as { lists?: { villes?: { value: string }[] } }).lists?.villes?.some((c) => c.value === check.slug) ?? false;
      }
    } catch {
      exists = null;
    }
  }
  if (exists === null) return { exists: true };
  remember(key, exists, now);
  return { exists };
}

/** Fiches d'annonce : leur page « introuvable » parle d'une annonce ; partout ailleurs, texte neutre. */
const LISTING = /^\/(?:(?:immo|transfer)\/annonce|career(?!\/(?:ville|metier)\/?$))\/[^/]+\/?$/;

/**
 * Page « introuvable » à rendre, toujours en 404. `/__introuvable` n'est aucune route : le site rend sa page commune. Les deux autres
 * sont des pages statiques qui répondent elles-mêmes « introuvable », avec leur texte.
 */
export function notFoundPage(pathname: string, ended = false): '/__introuvable' | '/introuvable/annonce' | '/introuvable/annonce-terminee' {
  if (!LISTING.test(pathname)) return '/__introuvable';
  return ended ? '/introuvable/annonce-terminee' : '/introuvable/annonce';
}

/** Vide le cache d'existence : appelé à chaque revalidation demandée par l'API (contenu publié, retiré, supprimé). */
export function clearNotFoundCache() {
  cache.clear();
}
