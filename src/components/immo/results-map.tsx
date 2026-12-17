'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { useRouter } from 'next/navigation';
import type { ListingCard } from '@/lib/immo/types';

function priceLabel(l: ListingCard) {
  if (l.price === null) return 'Voir';
  return l.price >= 1_000_000 ? `${(l.price / 1_000_000).toFixed(1).replace('.', ',')} M` : l.price >= 10000 ? `${Math.round(l.price / 1000)} k` : l.price >= 1000 ? `${(l.price / 1000).toFixed(1).replace(".", ",").replace(",0", "")} k` : String(l.price);
}

/** Recadre la carte sur les résultats à chaque nouvelle recherche. */
function FitToResults({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join(';');
  useEffect(() => {
    if (points.length === 1) map.setView(points[0]!, 14);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/** Carte des résultats : positions approximatives, pastille de prix cliquable. */
export default function ResultsMap({ listings }: { listings: ListingCard[] }) {
  const router = useRouter();
  const pts = listings.filter((l) => l.lat !== null && l.lng !== null);
  const points = pts.map((l) => [l.lat!, l.lng!] as [number, number]);
  return (
    <MapContainer center={[31.8, -7.1]} zoom={5} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitToResults points={points} />
      {pts.map((l) => (
        <Marker
          key={l.id}
          position={[l.lat!, l.lng!]}
          title={l.title}
          eventHandlers={{ click: () => router.push(`/immo/annonce/${l.slug}`) }}
          icon={L.divIcon({
            className: '',
            html: `<span style="display:inline-block;padding:4px 8px;border-radius:999px;background:var(--surface);border:1px solid var(--border);font:700 12px var(--font-figtree),sans-serif;color:var(--foreground);box-shadow:var(--shadow-card);white-space:nowrap">${priceLabel(l)}</span>`,
            iconSize: [56, 24],
            iconAnchor: [28, 12],
          })}
        />
      ))}
    </MapContainer>
  );
}
