import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { insideMorocco } from '../cities';
import type { GeoResponse } from '../client';
import { initialLocation, locationReducer } from '../location-state';
import { createAddressSearch, type SearchUpdate } from '../search-controller';
import type { AddressSuggestion } from '../types';

const PLACE = 'ChIJtestMaarifCasablanca01';
/** Adresse choisie dans la liste (position proposée par le détail Google ou par Photon). */
const pick = (over: Partial<{ label: string; district: string | null; pin: { lat: number; lng: number }; placeId: string | null }> = {}) => ({
  type: 'pickResult' as const,
  label: '12 Rue Exemple, Maârif, Casablanca',
  district: 'Maârif',
  pin: { lat: 33.588, lng: -7.634 },
  placeId: PLACE,
  ...over,
});
const suggestion = (name: string): AddressSuggestion => ({ id: `p:${name}`, provider: 'photon', label: name, mainText: name, secondaryText: null, placeId: null, proposedLocation: { lat: 33.58, lng: -7.63 }, precision: 'street' });

describe('autocomplétion : attente, minimum, annulation', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('n’interroge pas sous 3 caractères et attend 250 ms après la dernière frappe', async () => {
    const fetcher = vi.fn<(q: string, signal: AbortSignal) => Promise<GeoResponse>>(async () => ({ status: 'ok', items: [] }));
    const updates: SearchUpdate[] = [];
    const s = createAddressSearch({ fetcher, onUpdate: (u) => updates.push(u) });
    s.query('ma');
    expect(updates.at(-1)).toEqual({ state: 'idle' });
    s.query('maa');
    s.query('maar');
    s.query('maari');
    await vi.advanceTimersByTimeAsync(249);
    expect(fetcher).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]![0]).toBe('maari');
  });

  it('annule la requête précédente et ignore une réponse périmée', async () => {
    const resolvers: ((r: GeoResponse) => void)[] = [];
    const signals: AbortSignal[] = [];
    const fetcher = vi.fn((_q: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<GeoResponse>((r) => resolvers.push(r));
    });
    const updates: SearchUpdate[] = [];
    const s = createAddressSearch({ fetcher, onUpdate: (u) => updates.push(u) });
    s.query('Agdal');
    await vi.advanceTimersByTimeAsync(250);
    s.query('Agdal Rabat');
    expect(signals[0]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(250);
    resolvers[0]!({ status: 'ok', items: [suggestion('périmé')] });
    resolvers[1]!({ status: 'ok', items: [suggestion('récent')] });
    await vi.runAllTimersAsync();
    const done = updates.filter((u) => u.state === 'done');
    expect(done).toHaveLength(1);
    expect(done[0]).toMatchObject({ query: 'Agdal Rabat' });
  });

  it('géocodeur indisponible : le message de placement manuel est transmis', async () => {
    const fetcher = vi.fn<(q: string, signal: AbortSignal) => Promise<GeoResponse>>(async () => ({ status: 'unavailable', message: 'placez le repère' }));
    const updates: SearchUpdate[] = [];
    createAddressSearch({ fetcher, onUpdate: (u) => updates.push(u) }).query('Guéliz');
    await vi.advanceTimersByTimeAsync(250);
    await vi.runAllTimersAsync();
    expect(updates.at(-1)).toMatchObject({ state: 'done', response: { status: 'unavailable' } });
  });
});

describe('état de la position : rien n’est enregistré sans confirmation', () => {
  it('une adresse choisie n’est pas confirmée tant que l’utilisateur ne valide pas', () => {
    let s = initialLocation(null, 'Casablanca');
    s = locationReducer(s, pick());
    expect(s.pin).toEqual({ lat: 33.588, lng: -7.634 });
    expect(s.district).toBe('Maârif');
    expect(s.confirmed).toBeNull();
    s = locationReducer(s, { type: 'confirm', now: new Date('2026-12-17T10:00:00Z') });
    expect(s.confirmed).toEqual({ lat: 33.588, lng: -7.634, city: 'Casablanca', district: 'Maârif', address: '12 Rue Exemple, Maârif, Casablanca', method: 'autocomplete', placeId: PLACE, confirmedAt: '2026-12-17T10:00:00.000Z' });
  });

  it('déplacer le repère après confirmation annule la confirmation ; l’épingle ajustée garde le place_id', () => {
    let s = locationReducer(initialLocation(null, 'Casablanca'), pick());
    s = locationReducer(s, { type: 'confirm' });
    s = locationReducer(s, { type: 'movePin', pin: { lat: 33.59, lng: -7.63 } });
    expect(s.confirmed).toBeNull();
    expect(s.placeId).toBe(PLACE);
    s = locationReducer(s, { type: 'confirm' });
    expect(s.confirmed).toMatchObject({ lat: 33.59, lng: -7.63, placeId: PLACE });
  });

  it('une nouvelle saisie d’adresse oublie le lieu Google choisi', () => {
    let s = locationReducer(initialLocation(null, 'Casablanca'), pick());
    s = locationReducer(s, { type: 'addressText', address: '14 Rue Autre' });
    expect(s.placeId).toBeNull();
  });

  it('placement manuel possible sans aucune adresse (géocodeur en panne)', () => {
    let s = locationReducer(initialLocation(null, 'Tanger'), { type: 'movePin', pin: { lat: 35.777, lng: -5.8 } });
    s = locationReducer(s, { type: 'confirm' });
    expect(s.confirmed).toMatchObject({ city: 'Tanger', method: 'manual', address: null, district: null });
  });

  it('refuse une position hors du Maroc, sans ville ou sans repère', () => {
    let s = initialLocation(null, null);
    expect(locationReducer(s, { type: 'confirm' }).error).toBe('Choisissez la ville.');
    s = locationReducer(s, { type: 'city', city: 'Rabat' });
    expect(locationReducer(s, { type: 'confirm' }).error).toContain('repère');
    const paris = locationReducer(s, { type: 'movePin', pin: { lat: 48.85, lng: 2.35 } });
    expect(paris.pin).toBeNull();
    expect(paris.error).toContain('Maroc');
    expect(locationReducer(s, pick({ pin: { lat: 40, lng: 2 } })).pin).toBeNull();
  });

  it('changer de ville réinitialise la position', () => {
    let s = locationReducer(initialLocation(null, 'Casablanca'), pick());
    s = locationReducer(s, { type: 'city', city: 'Rabat' });
    expect(s).toMatchObject({ city: 'Rabat', pin: null, address: '', district: '', confirmed: null });
  });

  it('l’adresse suggérée par la recherche inverse ne remplace jamais une saisie', () => {
    let s = locationReducer(initialLocation(null, 'Rabat'), { type: 'addressText', address: 'Mon adresse' });
    s = locationReducer(s, { type: 'suggestAddress', address: 'Suggestion' });
    expect(s.address).toBe('Mon adresse');
  });

  it('emprise du Maroc', () => {
    expect(insideMorocco({ lat: 33.57, lng: -7.59 })).toBe(true);
    expect(insideMorocco({ lat: 23.7, lng: -15.9 })).toBe(true);
    expect(insideMorocco({ lat: 36.5, lng: -5.3 })).toBe(false);
    expect(insideMorocco({ lat: Number.NaN, lng: -7 })).toBe(false);
  });
});
