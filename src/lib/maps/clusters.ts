import { ct } from '@/lib/content/current';
import Supercluster from 'supercluster';
import type { Bounds } from './types';

export type MapPoint = { id: string; lat: number; lng: number; label: string; title: string; href: string };

export type ClusterItem =
  | { type: 'point'; id: string; lat: number; lng: number; point: MapPoint }
  | { type: 'cluster'; id: string; lat: number; lng: number; count: number; expansionZoom: number; ids: string[] };

/**
 * Regroupement des annonces (même calcul pour Google et la carte hébergée) :
 * rayon de 60 px, plus de groupe au-delà du zoom 16 (positions déjà approximatives).
 */
export function createClusterer(points: MapPoint[]) {
  const index = new Supercluster<{ point: MapPoint }>({ radius: 60, maxZoom: 16, minPoints: 2 });
  index.load(points.map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }, properties: { point: p } })));
  return {
    at(bounds: Bounds, zoom: number): ClusterItem[] {
      const z = Math.max(0, Math.min(20, Math.round(zoom)));
      return index.getClusters([bounds.west, bounds.south, bounds.east, bounds.north], z).map((f) => {
        const [lng, lat] = f.geometry.coordinates as [number, number];
        const props = f.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; point?: MapPoint };
        if (props.cluster && props.cluster_id !== undefined) {
          const ids = index.getLeaves(props.cluster_id, Infinity).map((l) => l.properties.point.id);
          return { type: 'cluster', id: `c${props.cluster_id}`, lat, lng, count: props.point_count ?? ids.length, expansionZoom: Math.min(index.getClusterExpansionZoom(props.cluster_id), 17), ids };
        }
        const point = props.point!;
        return { type: 'point', id: point.id, lat, lng, point };
      });
    },
  };
}

/** Emprise englobant tous les points (null si aucun). */
export function boundsOf(points: { lat: number; lng: number }[]): Bounds | null {
  if (!points.length) return null;
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const p of points) {
    west = Math.min(west, p.lng);
    east = Math.max(east, p.lng);
    south = Math.min(south, p.lat);
    north = Math.max(north, p.lat);
  }
  return { west, south, east, north };
}

/** Prix court pour la pastille (« 18 k », « 1,2 M »). */
export function shortPrice(price: number | null): string {
  if (price === null) return ct('site.commun.carte_voir', 'Voir');
  if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M`;
  if (price >= 10_000) return `${Math.round(price / 1000)} k`;
  if (price >= 1000) return `${(price / 1000).toFixed(1).replace('.', ',').replace(',0', '')} k`;
  return String(price);
}

/** Polygone circulaire (GeoJSON) pour la zone approximative sur la carte hébergée. */
export function circlePolygon(center: { lat: number; lng: number }, radiusM: number, steps = 64): [number, number][] {
  const R = 6_371_008.8;
  const lat1 = (center.lat * Math.PI) / 180;
  const lng1 = (center.lng * Math.PI) / 180;
  const d = radiusM / R;
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const brg = (i / steps) * 2 * Math.PI;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brg));
    const lng2 = lng1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    ring.push([(lng2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }
  return ring;
}
