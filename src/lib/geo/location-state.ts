import { ct } from '@/lib/content/current';
import { insideMorocco } from './cities';
import type { ConfirmedLocation, LatLng } from './types';

/**
 * État du choix de position. Règle centrale : seule une position CONFIRMÉE sort du composant.
 * Toute modification (nouvelle adresse, repère déplacé, autre ville) annule la confirmation.
 */
export type LocationState = {
  city: string | null;
  district: string;
  address: string;
  pin: LatLng | null;
  method: 'autocomplete' | 'manual' | null;
  placeId: string | null;
  confirmed: ConfirmedLocation | null;
  error: string | null;
};

export type LocationAction =
  | { type: 'city'; city: string | null }
  | { type: 'district'; district: string }
  | { type: 'addressText'; address: string }
  /** Adresse choisie : position PROPOSÉE (Google ou Photon), à confirmer par l'annonceur. */
  | { type: 'pickResult'; label: string; district: string | null; pin: LatLng; placeId: string | null }
  | { type: 'movePin'; pin: LatLng }
  | { type: 'suggestAddress'; address: string }
  | { type: 'confirm'; now?: Date }
  | { type: 'edit' };

export const initialLocation = (value?: ConfirmedLocation | null, defaultCity?: string | null): LocationState => ({
  city: value?.city ?? defaultCity ?? null,
  district: value?.district ?? '',
  address: value?.address ?? '',
  pin: value ? { lat: value.lat, lng: value.lng } : null,
  method: value?.method ?? null,
  placeId: value?.placeId ?? null,
  confirmed: value ?? null,
  error: null,
});

export function locationReducer(s: LocationState, a: LocationAction): LocationState {
  switch (a.type) {
    case 'city':
      return a.city === s.city ? s : { ...s, city: a.city, district: '', address: '', pin: null, method: null, placeId: null, confirmed: null, error: null };
    case 'district':
      return { ...s, district: a.district, confirmed: null };
    case 'addressText':
      // Nouvelle saisie : l'adresse Google choisie auparavant ne correspond plus
      return { ...s, address: a.address, placeId: null, confirmed: null };
    case 'pickResult': {
      if (!insideMorocco(a.pin)) return { ...s, error: ct('site.commun.ce_resultat_est_en_dehors_du_maroc', 'Ce résultat est en dehors du Maroc.') };
      return {
        ...s,
        address: a.label,
        district: s.district || a.district || '',
        pin: a.pin,
        method: 'autocomplete',
        placeId: a.placeId,
        confirmed: null,
        error: null,
      };
    }
    case 'movePin':
      if (!insideMorocco(a.pin)) return { ...s, error: ct('site.commun.placez_le_repere_au_maroc', 'Placez le repère au Maroc.') };
      // Repère ajusté à la main : c'est la position de l'annonceur qui compte ; le place_id (adresse choisie) reste
      return { ...s, pin: a.pin, method: s.method ?? 'manual', confirmed: null, error: null };
    case 'suggestAddress':
      return s.address ? s : { ...s, address: a.address };
    case 'confirm': {
      if (!s.city) return { ...s, error: ct('site.commun.choisissez_la_ville', 'Choisissez la ville.') };
      if (!s.pin || !s.method) return { ...s, error: ct('site.commun.placez_le_repere_sur_la_carte_ou', 'Placez le repère sur la carte ou choisissez une adresse.') };
      if (!insideMorocco(s.pin)) return { ...s, error: ct('site.commun.placez_le_repere_au_maroc', 'Placez le repère au Maroc.') };
      return {
        ...s,
        error: null,
        confirmed: {
          lat: Number(s.pin.lat.toFixed(6)),
          lng: Number(s.pin.lng.toFixed(6)),
          city: s.city,
          district: s.district.trim() || null,
          address: s.address.trim() || null,
          method: s.method,
          placeId: s.placeId,
          confirmedAt: (a.now ?? new Date()).toISOString(),
        },
      };
    }
    case 'edit':
      return { ...s, confirmed: null };
  }
}
