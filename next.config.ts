import type { NextConfig } from 'next';
import { buildCsp } from './src/lib/csp';
import { motifImages } from './src/lib/images-distantes';

const mediaUrl = new URL(process.env.NEXT_PUBLIC_MEDIA_URL ?? 'http://localhost:4000/media');

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
/** Poste local ou environnement de test (http://localhost) : sources de développement autorisées, pas de passage forcé en https. */
const local = process.env.NODE_ENV !== 'production' || ['localhost', '127.0.0.1'].includes(new URL(siteUrl).hostname);
const csp = buildCsp({ siteUrl, apiUrl: process.env.NEXT_PUBLIC_API_URL, mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL, tilesUrl: process.env.NEXT_PUBLIC_TILES_URL, dev: local });

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Navigation instantanée vérifiée sur les pages publiques (export `instant = true`) ; l'espace connecté est rendu côté navigateur
  experimental: { instantInsights: { validationLevel: 'manual-warning' } },
  partialPrefetching: true,
  /*
   * Robots qui n'exécutent pas JavaScript (robots IA, aperçus de liens, Bing…) : métadonnées rendues dans le <head>
   * avant tout envoi, au lieu d'être diffusées en fin de page. Sans cela, GPTBot, ClaudeBot ou PerplexityBot
   * reçoivent un <head> sans titre ni description (constaté à l'audit SEO du 17/12).
   */
  htmlLimitedBots:
    /Mediapartners-Google|AdsBot-Google|Slurp|DuckDuckBot|DuckAssistBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|TelegramBot|SkypeUriPreview|Yeti|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai|PerplexityBot|Perplexity-User|Google-Extended|GoogleOther|CCBot|cohere-ai|Amazonbot|Meta-ExternalAgent|MistralAI-User|Bytespider/i,
  // Image Docker légère (serveur Node autonome)
  output: 'standalone',
  poweredByHeader: false,
  images: {
    /*
     * Stockage léger : le cache disque des images optimisées (tailles d'écran calculées depuis la grande taille WebP)
     * prend par défaut jusqu'à 50 % de l'espace libre du serveur. Plafonné à 2 Go (les moins demandées sont effacées
     * d'abord) : de quoi garder des milliers de photos prêtes, sans menacer le disque partagé avec la base et les fichiers.
     */
    maximumDiskCacheSize: 2_000_000_000,
    // Développement local uniquement : l'API sert les médias sur localhost
    dangerouslyAllowLocalIP: mediaUrl.hostname === 'localhost',
    remotePatterns: [motifImages(mediaUrl)],
  },
  /** Les emails et notifications de l'API pointent encore vers /mon-espace/… : renvoi vers l'espace connecté (/espace/…). */
  async redirects() {
    return [
      // Adresse de la page d'un projet dans l'API (projectPage) ; la page est à /espace/projets/<id>
      { source: '/espace/cabinet/:path*', destination: '/espace/projets/:path*', permanent: false },
      { source: '/mon-espace', destination: '/espace', permanent: false },
      { source: '/mon-espace/:path*', destination: '/espace/:path*', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
