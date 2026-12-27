'use client';

import { toast } from '@heroui/react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { env } from '@/lib/env';
import { formLeft, installClickTracking } from '@/lib/stats/auto';
import { canTrack, configureStats, inVitalsSample, setOptOut, statsConfig, trackPageview, trackVitals, type StatsConfig } from '@/lib/stats/tracker';

/**
 * Mesure d'audience du site (sans cookie) : pages vues à chaque changement d'adresse, clics de contact et de partage,
 * Core Web Vitals d'un échantillon de visites. Placé APRÈS le contenu dans la mise en page : le contexte d'une fiche
 * (rubrique, exemple…) est posé par la page avant la page vue. Ne rend rien.
 */
export function StatsTracker({ config }: { config: StatsConfig }) {
  const pathname = usePathname();
  const { t: tf } = useDictionary();

  useEffect(() => {
    configureStats(config, env.NEXT_PUBLIC_API_URL);
    // Lien des pages légales : ?mesure=off (refus) / ?mesure=on (reprise), puis adresse nettoyée
    const params = new URLSearchParams(location.search);
    const choice = params.get('mesure');
    if (choice === 'off' || choice === 'on') {
      setOptOut(choice === 'off');
      toast.success(choice === 'off' ? tf('site.mesure.desactivee', 'C’est noté : vos visites ne sont plus mesurées sur ce navigateur.') : tf('site.mesure.reactivee', 'La mesure anonyme de vos visites est réactivée sur ce navigateur.'));
      params.delete('mesure');
      history.replaceState(history.state, '', `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`);
    }
    return installClickTracking();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- configuration lue une fois par chargement de page
  }, [config]);

  useEffect(() => {
    // Page vue envoyée une fois la page rendue (fin du flux HTML au premier chargement, court délai après une
    // navigation) : la fiche affichée a posé son contexte (rubrique, exemple). Départ de la page avant : envoi immédiat.
    let done = false;
    const url = `${location.origin}${location.pathname}${location.search}`;
    const fire = () => {
      if (done) return;
      done = true;
      trackPageview(url);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onLoad = () => (timer = setTimeout(fire, 0));
    if (document.readyState === 'complete') timer = setTimeout(fire, 400);
    else window.addEventListener('load', onLoad, { once: true });
    window.addEventListener('pagehide', fire, { once: true });
    return () => {
      window.removeEventListener('load', onLoad);
      window.removeEventListener('pagehide', fire);
      if (timer) clearTimeout(timer);
      fire();
      formLeft();
    };
  }, [pathname]);

  useEffect(() => {
    if (!statsConfig().webVitals || !canTrack() || !inVitalsSample()) return;
    const url = `${location.origin}${location.pathname}`;
    const values: Partial<Record<'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb', number>> = {};
    let sent = false;
    const flush = () => {
      if (sent || document.visibilityState !== 'hidden' || !Object.keys(values).length) return;
      sent = true;
      trackVitals(values, url);
    };
    let cancelled = false;
    // Bibliothèque chargée après l'affichage (aucun poids dans le premier rendu)
    void import('web-vitals').then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
      if (cancelled) return;
      onLCP((m) => (values.lcp = m.value));
      onINP((m) => (values.inp = m.value));
      onCLS((m) => (values.cls = m.value));
      onFCP((m) => (values.fcp = m.value));
      onTTFB((m) => (values.ttfb = m.value));
    });
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [config]);

  return null;
}
