import type { LatLng } from './types';

/**
 * Centres approximatifs des villes connues (donnée technique, pas une liste affichée : les villes proposées viennent de
 * l'admin, Libellés et listes > Villes proposées). Une ville ajoutée sans centre connu centre la carte sur le Maroc.
 */
export const GEO_CITIES: { name: string; center: LatLng }[] = [
  { name: 'Casablanca', center: { lat: 33.5731, lng: -7.5898 } },
  { name: 'Rabat', center: { lat: 34.0209, lng: -6.8416 } },
  { name: 'Marrakech', center: { lat: 31.6295, lng: -7.9811 } },
  { name: 'Tanger', center: { lat: 35.7595, lng: -5.834 } },
  { name: 'Fès', center: { lat: 34.0181, lng: -5.0078 } },
  { name: 'Agadir', center: { lat: 30.4278, lng: -9.5981 } },
  { name: 'Meknès', center: { lat: 33.8935, lng: -5.5473 } },
  { name: 'Oujda', center: { lat: 34.6814, lng: -1.9086 } },
  { name: 'Kénitra', center: { lat: 34.261, lng: -6.5802 } },
  { name: 'Tétouan', center: { lat: 35.5785, lng: -5.3684 } },
  { name: 'Salé', center: { lat: 34.0531, lng: -6.7985 } },
  { name: 'Témara', center: { lat: 33.9287, lng: -6.9063 } },
  { name: 'Mohammédia', center: { lat: 33.6866, lng: -7.3829 } },
  { name: 'El Jadida', center: { lat: 33.2316, lng: -8.5007 } },
  { name: 'Béni Mellal', center: { lat: 32.3373, lng: -6.3498 } },
  { name: 'Nador', center: { lat: 35.1681, lng: -2.9335 } },
  { name: 'Safi', center: { lat: 32.2994, lng: -9.2372 } },
  { name: 'Laâyoune', center: { lat: 27.1253, lng: -13.1625 } },
];

export function cityCenter(name: string | null | undefined): LatLng | null {
  const n = name?.trim().toLocaleLowerCase('fr');
  return GEO_CITIES.find((c) => c.name.toLocaleLowerCase('fr') === n)?.center ?? null;
}

/** Emprise du Maroc (identique au contrôle de l'API). */
export const MOROCCO_BOUNDS = { west: -17.2, south: 20.7, east: -0.9, north: 36.1 } as const;

export function insideMorocco(p: LatLng): boolean {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= MOROCCO_BOUNDS.south &&
    p.lat <= MOROCCO_BOUNDS.north &&
    p.lng >= MOROCCO_BOUNDS.west &&
    p.lng <= MOROCCO_BOUNDS.east
  );
}
