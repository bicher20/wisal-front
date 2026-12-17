'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

/** Coordonnées approximatives des principales villes (centrage de la carte). */
const CITY_CENTERS: Record<string, [number, number]> = {
  casablanca: [33.5731, -7.5898],
  rabat: [34.0209, -6.8416],
  marrakech: [31.6295, -7.9811],
  tanger: [35.7595, -5.834],
  fès: [34.0181, -5.0078],
  agadir: [30.4278, -9.5981],
  meknès: [33.8935, -5.5473],
  oujda: [34.6814, -1.9086],
  kénitra: [34.261, -6.5802],
  tétouan: [35.5889, -5.3626],
  salé: [34.0531, -6.7985],
  témara: [33.9287, -6.9063],
  mohammédia: [33.6866, -7.3829],
  'el jadida': [33.2316, -8.5007],
  'béni mellal': [32.3373, -6.3498],
  nador: [35.1681, -2.9335],
  safi: [32.2994, -9.2372],
  laâyoune: [27.1253, -13.1625],
};

const pin = L.divIcon({
  className: '',
  html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--accent);border:3px solid #fff;box-shadow:0 2px 6px rgba(15,30,46,.35)"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

/** Recentre sur la ville quand elle change (pas au premier affichage s'il y a déjà un repère). */
function Recenter({ lat, lng, zoom, skipFirst }: { lat: number; lng: number; zoom: number; skipFirst: boolean }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (skipFirst) return;
    }
    map.setView([lat, lng], zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, lat, lng]);
  return null;
}

function ClickToPlace({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** Repère facultatif : clic ou glisser pour placer le bien. Seule une position arrondie (~500 m) est publiée. */
export default function PinMap({ city, lat, lng, onChange }: { city: string; lat: number | null; lng: number | null; onChange: (lat: number, lng: number) => void }) {
  const cityCenter = CITY_CENTERS[city.trim().toLowerCase()] ?? [31.8, -7.1];
  const has = lat !== null && lng !== null;
  const center: [number, number] = has ? [lat, lng] : cityCenter;
  const zoom = has ? 15 : CITY_CENTERS[city.trim().toLowerCase()] ? 12 : 5;
  const inMorocco = (a: number, b: number) => a >= 20 && a <= 36.5 && b >= -17.5 && b <= -0.9;
  const pick = (a: number, b: number) => {
    if (inMorocco(a, b)) onChange(a, b);
  };
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Recenter lat={cityCenter[0]} lng={cityCenter[1]} zoom={CITY_CENTERS[city.trim().toLowerCase()] ? 12 : 5} skipFirst={has} />
      <ClickToPlace onPick={pick} />
      {has && (
        <Marker
          position={[lat, lng]}
          icon={pin}
          draggable
          keyboard
          title="Position du bien (glisser pour ajuster)"
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              pick(p.lat, p.lng);
            },
          }}
        />
      )}
    </MapContainer>
  );
}
