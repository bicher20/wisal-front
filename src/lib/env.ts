import { z } from 'zod';

/**
 * Variables d'environnement validées : un oubli fait échouer le démarrage au lieu de casser une page.
 * Aucune donnée sensible dans NEXT_PUBLIC_* (visibles dans le navigateur).
 */
const schema = z.object({
  /** URL publique de l'API (navigateur). */
  NEXT_PUBLIC_API_URL: z.url(),
  /** URL publique du site (liens canoniques, sitemap). */
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_MEDIA_URL: z.url(),
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().optional(),
  /** Serveur de tuiles Wisal (carte hébergée PMTiles, repli de Google Maps), ex. https://tiles.wisal.ma. */
  NEXT_PUBLIC_TILES_URL: z.url().optional(),
  /** Style de la carte hébergée, relatif au serveur de tuiles (par défaut style.json). */
  NEXT_PUBLIC_TILES_STYLE: z.string().optional(),
  /** URL de l'API vue depuis le serveur Next (réseau Docker interne), sinon l'URL publique. */
  API_INTERNAL_URL: z.url().optional(),
});

export const env = schema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_MEDIA_URL: process.env.NEXT_PUBLIC_MEDIA_URL,
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || undefined,
  NEXT_PUBLIC_TILES_URL: process.env.NEXT_PUBLIC_TILES_URL || undefined,
  NEXT_PUBLIC_TILES_STYLE: process.env.NEXT_PUBLIC_TILES_STYLE || undefined,
  API_INTERNAL_URL: process.env.API_INTERNAL_URL || undefined,
});
