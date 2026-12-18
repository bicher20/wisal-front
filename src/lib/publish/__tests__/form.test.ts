import { describe, expect, it } from 'vitest';
import { canCreate, checkPhoto, defaultPriceUnit, EMPTY_DRAFT, fromListing, toPayload, validateStep, type Draft } from '../form';

const full: Draft = {
  ...EMPTY_DRAFT,
  transaction: 'rent',
  category: 'medical_floor',
  city: 'Casablanca',
  district: 'Maârif',
  title: 'Plateau médical lumineux de 120 m²',
  description: 'Plateau au deuxième étage avec ascenseur, trois salles possibles, arrivées d’eau prévues pour un cabinet.',
  surfaceM2: '120',
  floor: '2',
  flags: { elevator: true, parking: false },
  price: '18 000',
  priceUnit: 'month',
  lat: 33.586234567,
  lng: -7.632912345,
  placeId: 'ChIJtestMaarifCasablanca01',
  locationConfirmed: true,
};

describe('formulaire de publication', () => {
  it('exige le type de transaction et de bien', () => {
    expect(validateStep('bien', EMPTY_DRAFT)).toEqual({ transaction: expect.any(String), category: expect.any(String) });
    expect(validateStep('bien', full)).toEqual({});
  });

  it('applique les mêmes limites que l’API pour le titre, la description et la surface', () => {
    const e = validateStep('details', { ...full, title: 'Court', description: 'trop court', surfaceM2: '3' });
    expect(Object.keys(e).sort()).toEqual(['description', 'surfaceM2', 'title']);
    expect(validateStep('details', full)).toEqual({});
  });

  it('refuse une vente affichée au mois et un prix sans unité', () => {
    expect(validateStep('prix', { ...full, transaction: 'sale', priceUnit: 'month' }).priceUnit).toBeDefined();
    expect(validateStep('prix', { ...full, priceUnit: '' }).priceUnit).toBeDefined();
    expect(validateStep('prix', { ...full, price: '12,5' }).price).toBeDefined();
  });

  it('ne crée le brouillon que lorsque les étapes 1 à 3 sont valides', () => {
    expect(canCreate(EMPTY_DRAFT)).toBe(false);
    expect(canCreate(full)).toBe(true);
  });

  it('construit le corps attendu par l’API', () => {
    const p = toPayload(full, { includeCoords: true });
    expect(p).toMatchObject({ surfaceM2: 120, price: 18000, priceUnit: 'month', district: 'Maârif', lat: 33.586235, lng: -7.632912 });
    expect(p.details).toEqual({ dentalSuitable: true, elevator: true, parking: false, floor: 2 });
    expect(toPayload({ ...full, price: '' }, { includeCoords: false })).not.toHaveProperty('price');
    expect(toPayload(full, { includeCoords: false })).not.toHaveProperty('lat');
  });

  it('position : envoyée seulement confirmée, avec le place_id et le drapeau de confirmation', () => {
    expect(toPayload(full, { includeCoords: true })).toMatchObject({ locationConfirmed: true, placeId: 'ChIJtestMaarifCasablanca01' });
    const unconfirmed = { ...full, locationConfirmed: false };
    expect(toPayload(unconfirmed, { includeCoords: true })).not.toHaveProperty('lat');
    expect(toPayload(unconfirmed, { includeCoords: true })).not.toHaveProperty('placeId');
    expect(validateStep('localisation', unconfirmed).lat).toMatch(/Confirmez la position/);
    expect(validateStep('localisation', { ...unconfirmed, lat: null, lng: null })).toEqual({});
  });

  it('propose la bonne unité selon la transaction', () => {
    expect(defaultPriceUnit('sale')).toBe('total');
    expect(defaultPriceUnit('part_time')).toBe('half_day');
    expect(defaultPriceUnit('rent')).toBe('month');
  });

  it('recharge une annonce existante sans perte', () => {
    const d = fromListing({ transaction: 'rent', category: 'medical_floor', city: 'Rabat', district: null, lat: 34, lng: -6.8, title: full.title, description: full.description, surfaceM2: 90, price: 9000, priceUnit: 'month', details: { elevator: true, floor: 3, availableFrom: '2027-01-15' } });
    expect(d).toMatchObject({ district: '', surfaceM2: '90', price: '9000', floor: '3', availableFrom: '2027-01-15', flags: { elevator: true } });
  });

  it('contrôle le format et le poids des photos', () => {
    expect(checkPhoto({ type: 'image/svg+xml', size: 100, name: 'a.svg' })).toMatch(/format/);
    expect(checkPhoto({ type: 'image/jpeg', size: 11 * 1024 * 1024, name: 'a.jpg' })).toMatch(/10 Mo/);
    expect(checkPhoto({ type: 'image/jpeg', size: 500_000, name: 'a.jpg' })).toBeNull();
  });
});
