'use client';
import { ct } from '@/lib/content/current';

import { useEffect, useRef } from 'react';
import type { LatLng } from '@/lib/geo/types';
import type { MarkerHandle } from '@/lib/maps/types';
import { MapFrame } from './map-frame';
import { useMapAdapter } from './use-map-adapter';

export type PinMapProps = {
  center: LatLng;
  zoom: number;
  pin: LatLng | null;
  /** Clic sur la carte ou repère déplacé. */
  onPinChange: (p: LatLng) => void;
  label: string;
};

function pinElement() {
  const el = document.createElement('div');
  el.className = 'cursor-grab active:cursor-grabbing';
  el.dataset.pin = 'true';
  el.title = ct('site.commun.position_du_bien', 'Position du bien (déplaçable)');
  // rien-en-dur: forme du repère (HTML et styles, aucun texte)
  el.innerHTML = '<span style="display:block;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg) translate(-2px,2px);background:var(--accent);border:3px solid var(--surface);box-shadow:var(--shadow-card)"></span>';
  return el;
}

/** Carte de placement du repère (Google ou carte hébergée) : clic pour placer, glisser pour ajuster. */
export default function PinMap({ center, zoom, pin, onPinChange, label }: PinMapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { adapter, status } = useMapAdapter(ref, { center: pin ?? center, zoom: pin ? 16 : zoom, label });
  const marker = useRef<MarkerHandle | null>(null);
  const onChange = useRef(onPinChange);
  useEffect(() => {
    onChange.current = onPinChange;
  }, [onPinChange]);

  useEffect(() => {
    if (!adapter) return;
    return adapter.onClick((p) => onChange.current(p));
  }, [adapter]);

  // Recentrage quand la ville ou le repère change (choix d'une adresse)
  useEffect(() => {
    if (!adapter) return;
    if (pin) adapter.setView(pin, Math.max(adapter.getView().zoom, 16));
    else adapter.setView(center, zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, pin?.lat, pin?.lng, center.lat, center.lng, zoom]);

  useEffect(() => {
    if (!adapter) return;
    if (!pin) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) marker.current.setPosition(pin);
    else marker.current = adapter.addMarker(pin, pinElement(), { anchor: 'bottom', draggable: true, zIndex: 5, onDragEnd: (p) => onChange.current(p) });
  }, [adapter, pin]);

  useEffect(
    () => () => {
      marker.current?.remove();
      marker.current = null;
    },
    [adapter],
  );

  return <MapFrame mapRef={ref} status={status} label={label} />;
}
