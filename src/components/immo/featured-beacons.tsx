'use client';

import { useEffect } from 'react';
import { env } from '@/lib/env';

type Event = { promotionId: string; type: 'impression' | 'click' };

/** Envoi sans bloquer la navigation (sendBeacon, corps text/plain : aucune requête préalable CORS). */
function send(events: Event[]) {
  if (events.length === 0) return;
  const url = `${env.NEXT_PUBLIC_API_URL}/api/promotions/events`;
  const body = JSON.stringify({ events: events.slice(0, 20) });
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return;
  } catch {
    /* repli ci-dessous */
  }
  void fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(() => undefined);
}

/**
 * Mesure de l'encart « À la une » : un affichage quand la carte est visible à 50 % (une fois par page vue),
 * un clic quand on ouvre l'annonce. Rien n'identifie le visiteur.
 */
export function FeaturedBeacons({ promotionIds }: { promotionIds: string[] }) {
  const key = promotionIds.join(',');
  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLElement>('[data-featured-list] [data-promotion-id]')];
    const seen = new Set<string>();
    const pending: Event[] = [];
    let timer: number | undefined;
    const flush = () => {
      window.clearTimeout(timer);
      send(pending.splice(0));
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.promotionId;
          if (!id || !e.isIntersecting || seen.has(id)) continue;
          seen.add(id);
          pending.push({ promotionId: id, type: 'impression' });
          io.unobserve(e.target);
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(flush, 800);
      },
      { threshold: 0.5 },
    );
    const onClick = (ev: MouseEvent) => {
      const li = (ev.target as HTMLElement).closest<HTMLElement>('[data-promotion-id]');
      if (li?.dataset.promotionId && (ev.target as HTMLElement).closest('a')) send([{ promotionId: li.dataset.promotionId, type: 'click' }]);
    };
    for (const el of items) {
      io.observe(el);
      el.addEventListener('click', onClick);
    }
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      io.disconnect();
      for (const el of items) el.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, [key]);
  return null;
}
