/**
 * Mesure d'audience Wisal (Umami auto-hébergé, SANS cookie) — plan de marquage : wisal-backend/docs/rubriques/statistiques.md.
 *
 * - Envoi vers l'API Wisal (`POST /api/stats/collect`, même site, origine déjà autorisée par la CSP) : aucun script ni
 *   domaine tiers. L'API refiltre tout (liste blanche), écarte l'équipe connectée et transmet à Umami.
 * - Rien n'est stocké sur l'appareil, sauf le refus du visiteur (`wisal-stats-off` dans le stockage local).
 * - Do Not Track / Global Privacy Control respectés ; fiches d'exemple marquées (jamais comptées si l'équipe l'a réglé).
 * - Ce qui est mesuré (événements, pages vues, Core Web Vitals, échantillon) est réglé dans l'admin, sans déploiement.
 */

export type StatsConfig = {
  enabled: boolean;
  pageviews: boolean;
  webVitals: boolean;
  webVitalsSamplePct: number;
  respectDoNotTrack: boolean;
  excludeExamples: boolean;
  events: string[];
};

export const DISABLED_CONFIG: StatsConfig = { enabled: false, pageviews: false, webVitals: false, webVitalsSamplePct: 0, respectDoNotTrack: true, excludeExamples: true, events: [] };
export const OPT_OUT_KEY = 'wisal-stats-off';

type Props = Record<string, string | number | boolean | null | undefined>;
/** Contexte de la page affichée (fiche : rubrique, catégorie, ville…) ajouté aux événements de cette page. */
type PageContext = { props: Props; example: boolean };

type Hit = { t: 'pageview' | 'event' | 'vitals'; u: string; r?: string; s?: string; l?: string; n?: string; d?: Record<string, string | number | boolean>; x?: boolean; v?: Record<string, number> };
export type Transport = (url: string, body: string) => void;

const state: { config: StatsConfig; endpoint: string; page: PageContext | null; transport: Transport | null; lastUrl: string | null } = {
  config: DISABLED_CONFIG,
  endpoint: '',
  page: null,
  transport: null,
  lastUrl: null,
};

/** sendBeacon (part même si la page se ferme), sinon fetch keepalive ; corps text/plain : pas de requête préalable CORS. */
const defaultTransport: Transport = (url, body) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
    void fetch(url, { method: 'POST', body, keepalive: true, credentials: 'include', headers: { 'Content-Type': 'text/plain' } }).catch(() => undefined);
  } catch {
    /* la mesure ne casse jamais la page */
  }
};

/**
 * Appels arrivés avant la configuration (une fiche peut s'afficher avant le composant de mesure, placé en fin de page) :
 * rejoués dès la configuration, avec le contexte de l'époque. 30 au plus.
 */
let queue: (() => void)[] = [];
const configured = () => Boolean(state.endpoint && state.transport);
function later(fn: () => void): void {
  if (queue.length < 30) {
    const page = state.page;
    queue.push(() => {
      const current = state.page;
      state.page = page;
      try {
        fn();
      } finally {
        state.page = current;
      }
    });
  }
}

export function configureStats(config: StatsConfig, apiUrl: string, transport?: Transport): void {
  state.config = config;
  state.endpoint = `${apiUrl.replace(/\/$/, '')}/api/stats/collect`;
  state.transport = transport ?? defaultTransport;
  const pending = queue;
  queue = [];
  for (const fn of pending) fn();
}

/** Remise à zéro (tests). */
export function resetStats(): void {
  state.config = DISABLED_CONFIG;
  state.endpoint = '';
  state.page = null;
  state.transport = null;
  state.lastUrl = null;
  queue = [];
}

// ---------------------------------------------------------------- Consentement : refus, Do Not Track

export function isOptedOut(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

/** Refus (`off`) ou reprise (`on`) de la mesure dans ce navigateur (lien des pages légales : `?mesure=off`). */
export function setOptOut(off: boolean): void {
  try {
    if (off) localStorage.setItem(OPT_OUT_KEY, '1');
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* stockage indisponible (navigation privée stricte) */
  }
}

export function doNotTrack(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const w = typeof window !== 'undefined' ? (window as Window & { doNotTrack?: string }) : undefined;
  return nav.doNotTrack === '1' || nav.doNotTrack === 'yes' || w?.doNotTrack === '1' || nav.msDoNotTrack === '1' || nav.globalPrivacyControl === true;
}

/** Vrai si un envoi est permis : mesure active, pas de refus, pas de Do Not Track (si l'équipe le respecte). */
export function canTrack(): boolean {
  const c = state.config;
  if (!c.enabled || !state.endpoint || !state.transport) return false;
  if (isOptedOut()) return false;
  if (c.respectDoNotTrack && doNotTrack()) return false;
  return true;
}

// ---------------------------------------------------------------- Construction des envois

/** Adresse sans fragment ; les paramètres sont nettoyés par l'API (seules les campagnes utm_* sont gardées). */
function currentUrl(): string {
  if (typeof location === 'undefined') return '/';
  return `${location.origin}${location.pathname}${location.search}`;
}

function base(): Pick<Hit, 'u' | 's' | 'l'> {
  const hit: Pick<Hit, 'u' | 's' | 'l'> = { u: currentUrl() };
  if (typeof screen !== 'undefined' && screen.width) hit.s = `${screen.width}x${screen.height}`;
  if (typeof navigator !== 'undefined' && navigator.language && /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(navigator.language)) hit.l = navigator.language;
  return hit;
}

/** Propriétés plates et courtes (l'API garde ensuite uniquement celles du plan de marquage). */
export function cleanProps(props: Props | undefined): Record<string, string | number | boolean> | undefined {
  if (!props) return undefined;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(props)) {
    if (!/^[a-z_]{1,30}$/.test(k) || v === null || v === undefined || v === '') continue;
    if (typeof v === 'string') {
      // Défense en profondeur (l'API refiltre) : jamais d'adresse e-mail ni de numéro de téléphone
      if (/@/.test(v) || /\d[\d\s.()+-]{5,}\d/.test(v)) continue;
      out[k] = v.slice(0, 200);
    }
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Fiche d'exemple : contexte posé par la fiche, ou repère rendu côté serveur (présent avant l'hydratation). */
function isExamplePage(): boolean {
  if (state.page?.example) return true;
  return typeof document !== 'undefined' && typeof document.querySelector === 'function' && !!document.querySelector('[data-stats-exemple]');
}

function send(hit: Hit): void {
  if (isExamplePage()) {
    if (state.config.excludeExamples) return;
    hit.x = true;
  }
  state.transport?.(state.endpoint, JSON.stringify(hit));
}

// ---------------------------------------------------------------- API publique

/** Page vue (appelée à chaque changement d'adresse). Provenance : site externe à l'arrivée, page précédente ensuite. */
export function trackPageview(url?: string): void {
  if (!configured()) return later(() => trackPageview(url ?? currentUrl()));
  if (!canTrack() || !state.config.pageviews) return;
  const hit: Hit = { t: 'pageview', ...base(), ...(url ? { u: url } : {}) };
  const ref = state.lastUrl ?? (typeof document !== 'undefined' ? document.referrer : '');
  if (ref) hit.r = ref.slice(0, 1000);
  state.lastUrl = hit.u;
  send(hit);
}

/** Événement métier du site. Ignoré s'il n'est pas activé dans l'admin (ou inconnu). */
export function track(name: string, props?: Props): void {
  if (!configured()) return later(() => track(name, props));
  if (!canTrack() || !state.config.events.includes(name)) return;
  const d = cleanProps({ ...(state.page?.props ?? {}), ...(props ?? {}) });
  send({ t: 'event', n: name, ...base(), ...(d ? { d } : {}) });
}

/** Mesures Core Web Vitals d'une page (une fois par page, échantillonnées). */
export function trackVitals(v: Partial<Record<'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb', number>>, url?: string): void {
  if (!configured()) return;
  if (!canTrack() || !state.config.webVitals) return;
  const clean = Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === 'number' && Number.isFinite(n) && n >= 0).map(([k, n]) => [k, Math.round(n! * 1000) / 1000]));
  if (!Object.keys(clean).length) return;
  send({ t: 'vitals', ...base(), ...(url ? { u: url } : {}), v: clean });
}

export function setPageContext(ctx: PageContext | null): void {
  state.page = ctx;
}
export function pageContext(): PageContext | null {
  return state.page;
}
export function statsConfig(): StatsConfig {
  return state.config;
}

/** Tirage de l'échantillon Core Web Vitals (% réglé dans l'admin). */
export function inVitalsSample(random = Math.random()): boolean {
  return random * 100 < state.config.webVitalsSamplePct;
}
