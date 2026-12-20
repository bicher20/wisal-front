'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { LatLng } from '@/lib/geo/types';
import { reportGoogleMapLoad, resolveMapKind, tilesBase, useProviderConfig } from '@/lib/maps/provider';
import type { MapAdapter, MapKind, ProviderConfig } from '@/lib/maps/types';
import { env } from '@/lib/env';

export type MapStatus = 'loading' | 'ready' | 'unavailable';

async function create(kind: MapKind, el: HTMLElement, cfg: ProviderConfig, init: { center: LatLng; zoom: number; label: string }): Promise<MapAdapter> {
  if (kind === 'google') {
    const { createGoogleAdapter } = await import('@/lib/maps/google-adapter');
    const a = await createGoogleAdapter(el, { apiKey: cfg.google!.browserKey!, mapId: cfg.google!.mapId, ...init });
    reportGoogleMapLoad();
    return a;
  }
  const base = tilesBase(cfg);
  if (!base) throw new Error('Aucun serveur de tuiles configuré.');
  const { createMapLibreAdapter } = await import('@/lib/maps/maplibre-adapter');
  return createMapLibreAdapter(el, { tilesBase: base, style: env.NEXT_PUBLIC_TILES_STYLE, attribution: cfg.selfhosted.attribution, ...init });
}

/**
 * Crée la carte choisie par l'API (Google ou carte hébergée) dans l'élément donné.
 * Repli automatique sur la carte hébergée si Google refuse la clé ou ne se charge pas.
 */
export function useMapAdapter(ref: RefObject<HTMLDivElement | null>, init: { center: LatLng; zoom: number; label: string }) {
  const { data: cfg } = useProviderConfig();
  const [adapter, setAdapter] = useState<MapAdapter | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  const [forceSelfHosted, setForceSelfHosted] = useState(false);
  const initRef = useRef(init);
  // parcours-18 : la bibliothèque de carte (≈ 500 Ko) n'est chargée qu'à l'approche de la carte dans l'écran
  // (navigateurs sans IntersectionObserver : chargée tout de suite)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    }, { rootMargin: '150px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, visible]);

  useEffect(() => {
    const el = ref.current;
    if (!cfg || !el || !visible) return;
    let cancelled = false;
    let made: MapAdapter | null = null;
    const kind: MapKind = forceSelfHosted ? 'selfhosted' : resolveMapKind(cfg);
    const w = window as unknown as { gm_authFailure?: () => void };
    if (kind === 'google') w.gm_authFailure = () => setForceSelfHosted(true);
    create(kind, el, cfg, initRef.current)
      .then((a) => {
        if (cancelled) return a.destroy();
        made = a;
        setAdapter(a);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        if (kind === 'google') setForceSelfHosted(true);
        else setStatus('unavailable');
      });
    return () => {
      cancelled = true;
      made?.destroy();
      setAdapter(null);
      setStatus('loading');
    };
  }, [cfg, forceSelfHosted, ref, visible]);

  return { adapter, status, kind: adapter?.kind ?? null };
}
