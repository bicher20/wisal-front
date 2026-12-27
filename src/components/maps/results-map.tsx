'use client';
import { ct } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useEffect, useMemo, useRef } from 'react';
import { boundsOf, createClusterer, type ClusterItem, type MapPoint } from '@/lib/maps/clusters';
import { MOROCCO_VIEW, type MarkerHandle } from '@/lib/maps/types';
import { MapFrame } from './map-frame';
import { useMapSync } from './map-sync';
import { useMapAdapter } from './use-map-adapter';

const PILL = 'inline-flex cursor-pointer items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold shadow-card transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const PILL_IDLE = 'border-line bg-card text-ink';
const PILL_ACTIVE = 'border-brand bg-brand text-white';
const CLUSTER = 'flex size-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-navy text-sm font-bold text-white shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

type Drawn = { handle: MarkerHandle; el: HTMLButtonElement; item: ClusterItem };

/** Met en avant la pastille survolée dans la liste ou sélectionnée (et le groupe qui la contient). */
function applyHighlight(drawn: Map<string, Drawn>, h: string | null, s: string | null) {
  for (const [id, d] of drawn) {
    if (d.item.type === 'point') {
      const on = id === h || id === s;
      d.el.className = `${PILL} ${on ? PILL_ACTIVE : PILL_IDLE}`;
      d.el.setAttribute('aria-pressed', String(id === s));
      d.handle.setZIndex(on ? 10 : 2);
    } else {
      const on = (!!h && d.item.ids.includes(h)) || (!!s && d.item.ids.includes(s));
      d.el.classList.toggle('ring-4', on);
      d.el.classList.toggle('ring-brand/40', on);
    }
  }
}

/**
 * Carte des résultats /immo : pastilles de prix regroupées, synchronisées avec la liste.
 * Positions approximatives (arrondies par l'API) : jamais l'adresse exacte.
 */
export default function ResultsMap({ points }: { points: MapPoint[] }) {
  const { t: tf } = useDictionary();
  const ref = useRef<HTMLDivElement>(null);
  const { adapter, status } = useMapAdapter(ref, { ...MOROCCO_VIEW, label: tf('site.commun.carte_des_annonces_positions', 'Carte des annonces (positions approximatives)') });
  const { hoveredId, selectedId, setSelected, signalerEchec } = useMapSync();
  useEffect(() => {
    if (status === 'unavailable') signalerEchec();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seul l'état de la carte compte
  }, [status]);
  const clusterer = useMemo(() => createClusterer(points), [points]);
  const drawn = useRef(new Map<string, Drawn>());
  const popup = useRef<MarkerHandle | null>(null);
  const active = useRef({ hoveredId, selectedId });

  // Recadrage sur les résultats à chaque nouvelle recherche
  const key = points.map((p) => p.id).join(',');
  useEffect(() => {
    if (!adapter) return;
    const b = boundsOf(points);
    if (b) adapter.fitBounds(b, { padding: 48, maxZoom: 15 });
    else adapter.setView(MOROCCO_VIEW.center, MOROCCO_VIEW.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, key]);

  // Dessin des groupes et pastilles à chaque fin de déplacement
  useEffect(() => {
    if (!adapter) return;
    const paint = () => {
      const view = adapter.getView();
      const items = clusterer.at(view.bounds, view.zoom);
      const next = new Set(items.map((i) => i.id));
      for (const [id, d] of drawn.current) {
        if (!next.has(id)) {
          d.handle.remove();
          drawn.current.delete(id);
        }
      }
      for (const item of items) {
        if (drawn.current.has(item.id)) continue;
        const el = document.createElement('button');
        el.type = 'button';
        if (item.type === 'cluster') {
          el.className = CLUSTER;
          el.textContent = String(item.count);
          el.setAttribute('aria-label', `${item.count} annonces dans ce secteur : zoomer`);
          el.dataset.cluster = String(item.count);
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            adapter.setView({ lat: item.lat, lng: item.lng }, item.expansionZoom);
          });
        } else {
          el.className = `${PILL} ${PILL_IDLE}`;
          el.textContent = item.point.label;
          el.title = item.point.title;
          el.setAttribute('aria-label', `${item.point.title}, ${item.point.label}`);
          el.dataset.listingId = item.id;
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            setSelected(item.id);
          });
        }
        drawn.current.set(item.id, { el, item, handle: adapter.addMarker({ lat: item.lat, lng: item.lng }, el, { zIndex: item.type === 'cluster' ? 1 : 2 }) });
      }
      applyHighlight(drawn.current, active.current.hoveredId, active.current.selectedId);
    };
    paint();
    const off = adapter.onViewChange(paint);
    const offClick = adapter.onClick(() => setSelected(null));
    const all = drawn.current;
    return () => {
      off();
      offClick();
      for (const d of all.values()) d.handle.remove();
      all.clear();
    };
  }, [adapter, clusterer, setSelected]);

  // Mise en avant (survol de la liste / sélection) sans redessiner
  useEffect(() => {
    active.current = { hoveredId, selectedId };
    applyHighlight(drawn.current, hoveredId, selectedId);
  }, [hoveredId, selectedId]);

  // Fiche courte de l'annonce sélectionnée (lien vers l'annonce)
  useEffect(() => {
    popup.current?.remove();
    popup.current = null;
    const p = points.find((x) => x.id === selectedId);
    if (!adapter || !p) return;
    const el = document.createElement('div');
    el.className = 'mb-9 w-56 rounded-xl border border-line bg-card p-3 text-left shadow-card';
    el.dataset.popup = p.id;
    const title = document.createElement('p');
    title.className = 'line-clamp-2 text-sm font-semibold text-ink';
    title.textContent = p.title;
    const link = document.createElement('a');
    link.href = p.href;
    link.className = 'mt-1 inline-block text-sm font-semibold text-brand-ink hover:underline';
    link.textContent = ct('site.commun.voir_l_annonce', 'Voir l’annonce');
    el.append(title, link);
    el.addEventListener('click', (e) => e.stopPropagation());
    popup.current = adapter.addMarker({ lat: p.lat, lng: p.lng }, el, { anchor: 'bottom', zIndex: 20 });
    return () => {
      popup.current?.remove();
      popup.current = null;
    };
  }, [adapter, selectedId, points]);

  return <MapFrame mapRef={ref} status={status} label={tf('site.commun.carte_des_annonces', 'Carte des annonces')} />;
}
