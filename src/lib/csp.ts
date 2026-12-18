/**
 * Politique de sécurité du contenu (CSP) du site public — audit sécurité du 18/12/2026.
 *
 * Pourquoi pas de « nonce » : le site utilise les composants mis en cache (cacheComponents / pages statiques) ;
 * un nonce par requête obligerait à rendre chaque page dynamiquement (perte du cache et des performances).
 * Les scripts en ligne de Next.js restent donc autorisés ('unsafe-inline'), mais la politique bloque :
 * - le chargement de scripts depuis un domaine non listé (XSS par <script src> externe, injection de bibliothèque) ;
 * - l'envoi de données vers un domaine non listé (connect-src : exfiltration de jetons ou de données personnelles) ;
 * - l'intégration du site dans un cadre (frame-ancestors : détournement de clic), les plugins (object-src),
 *   la modification de l'adresse de base (base-uri) et les envois de formulaire vers http: ou javascript:.
 *
 * Domaines externes nécessaires : Google Identity Services (bouton « Continuer avec Google »), Google Maps JavaScript
 * (liste officielle Google : https://developers.google.com/maps/documentation/javascript/content-security-policy),
 * l'API, les médias et les tuiles de la carte Wisal (sous-domaines du site), la page de paiement du CMI (formulaire),
 * et les lecteurs vidéo YouTube (youtube-nocookie.com, vignettes i.ytimg.com) et Vimeo (player.vimeo.com) du bloc vidéo.
 */
type CspInput = {
  siteUrl?: string | undefined;
  apiUrl?: string | undefined;
  mediaUrl?: string | undefined;
  tilesUrl?: string | undefined;
  dev?: boolean;
};

const origin = (u: string | undefined): string | null => {
  if (!u) return null;
  try {
    return new URL(u).origin;
  } catch {
    return null;
  }
};

export function buildCsp({ siteUrl, apiUrl, mediaUrl, tilesUrl, dev = false }: CspInput): string {
  const own = [origin(apiUrl), origin(mediaUrl), origin(tilesUrl)].filter((o): o is string => Boolean(o));
  // Sous-domaines du site (api., media., tiles.) en production
  const site = origin(siteUrl);
  const siteHost = site ? new URL(site).hostname : null;
  if (site && siteHost && siteHost !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(siteHost)) own.push(`https://*.${siteHost}`);
  const devSrc = dev ? ['http://localhost:*', 'ws://localhost:*'] : [];
  const google = {
    script: ['https://accounts.google.com/gsi/client', 'https://maps.googleapis.com', 'https://*.gstatic.com'],
    connect: ['https://accounts.google.com/gsi/', 'https://*.googleapis.com', 'https://*.gstatic.com', 'https://*.google.com'],
    img: ['https://*.googleapis.com', 'https://*.gstatic.com', 'https://*.google.com', 'https://*.googleusercontent.com'],
    frame: ['https://accounts.google.com/gsi/', 'https://*.google.com'],
    style: ['https://accounts.google.com/gsi/style', 'https://fonts.googleapis.com'],
  };
  // Vidéos intégrées (bloc vidéo de l'admin) : lecteur chargé au clic seulement ; YouTube en mode sans cookie, Vimeo « dnt »
  const video = { frame: ['https://www.youtube-nocookie.com', 'https://player.vimeo.com'], img: ['https://i.ytimg.com'] };
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // 'unsafe-eval' : uniquement en développement (rechargement à chaud de React)
    'script-src': ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), ...google.script],
    'style-src': ["'self'", "'unsafe-inline'", ...google.style],
    'img-src': ["'self'", 'data:', 'blob:', ...own, ...google.img, ...video.img, ...devSrc],
    'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
    'connect-src': ["'self'", ...own, ...google.connect, ...devSrc],
    'frame-src': [...google.frame, ...video.frame],
    // Carte (MapLibre) : travailleurs créés depuis un blob
    'worker-src': ["'self'", 'blob:'],
    'child-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'media-src': ["'self'", ...own, ...devSrc],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'frame-ancestors': ["'none'"],
    // Paiement CMI : formulaire envoyé à la passerelle bancaire (https). En développement, fausse passerelle locale.
    'form-action': ["'self'", 'https:', ...(dev ? ['http://localhost:*'] : [])],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${[...new Set(v)].join(' ')}`);
  if (!dev) parts.push('upgrade-insecure-requests');
  return parts.join('; ');
}
