import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import { DISABLED_CONFIG, type StatsConfig } from './tracker';

/** Étiquette de cache de la configuration de la mesure d'audience. */
export const STATS_CONFIG_TAG = 'stats-config';

/**
 * Réglages publics de la mesure (Admin → Statistiques → Réglages), lus côté serveur et gardés quelques minutes.
 * API injoignable : mesure coupée (aucun envoi), jamais d'erreur de page.
 */
export async function getStatsConfig(): Promise<StatsConfig> {
  'use cache';
  cacheTag(STATS_CONFIG_TAG);
  try {
    const c = await serverGet<Partial<StatsConfig>>('/api/stats/config');
    cacheLife('minutes');
    return {
      enabled: c.enabled === true,
      pageviews: c.pageviews === true,
      webVitals: c.webVitals === true,
      webVitalsSamplePct: typeof c.webVitalsSamplePct === 'number' ? c.webVitalsSamplePct : 0,
      respectDoNotTrack: c.respectDoNotTrack !== false,
      excludeExamples: c.excludeExamples !== false,
      events: Array.isArray(c.events) ? c.events.filter((e): e is string => typeof e === 'string') : [],
    };
  } catch {
    cacheLife('minutes');
    return DISABLED_CONFIG;
  }
}
