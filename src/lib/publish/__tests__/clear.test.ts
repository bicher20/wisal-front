import { afterEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_DRAFT, toPayload, type Draft } from '../form';

const clientFetch = vi.hoisted(() => vi.fn());
vi.mock('../../api', async (original) => ({ ...(await original<typeof import('../../api')>()), clientFetch }));
const { ApiError } = await import('../../api');
const { patchClearing } = await import('../clear');

const saved: Draft = { ...EMPTY_DRAFT, transaction: 'rent', category: 'medical_floor', city: 'Rabat', district: 'Agdal', addressPrivate: '1 rue X', title: 'Titre assez long', description: 'x', surfaceM2: '90', floor: '2', price: '9000', priceUnit: 'month', lat: 34, lng: -6.8, locationConfirmed: true };
const bad = (...paths: string[][]) => new ApiError(400, 'VALIDATION_ERROR', 'Certains champs sont incorrects.', paths.map((path) => ({ path, message: 'Valeur attendue.' })));

afterEach(() => clientFetch.mockReset());

describe('champ vidé dans une annonce existante (A01-16)', () => {
  it('toPayload : null pour un champ qui avait une valeur, rien pour un champ resté vide', () => {
    const p = toPayload({ ...saved, district: '', addressPrivate: ' ', floor: '', price: '', lat: null, lng: null, locationConfirmed: false }, { includeCoords: false, saved });
    // Adresse : l'API accepte déjà un texte vide
    expect(p).toMatchObject({ district: null, addressPrivate: '', price: null, priceUnit: null, lat: null, lng: null, details: { floor: null } });
    expect(p.details).not.toHaveProperty('roomsPossible');
    expect(toPayload(saved, { includeCoords: false, saved })).not.toHaveProperty('lat');
  });

  it('création : les champs vides restent omis', () => {
    expect(toPayload({ ...saved, district: '' }, { includeCoords: false })).not.toHaveProperty('district');
  });

  it('API à jour : un seul envoi, tout est effacé', async () => {
    clientFetch.mockResolvedValue({ slug: 's' });
    expect(await patchClearing('/x', { title: 'T', district: null })).toEqual({ result: { slug: 's' }, refused: [] });
    expect(clientFetch.mock.calls).toEqual([['/x', { method: 'PATCH', body: { title: 'T', district: null } }]]);
  });

  it('API qui refuse encore null : le reste est enregistré et les champs non effacés sont rendus', async () => {
    clientFetch.mockRejectedValueOnce(bad(['district'], ['details', 'floor'])).mockResolvedValueOnce({ slug: 's' });
    const r = await patchClearing('/x', { title: 'T', district: null, price: null, details: { floor: null, parking: true } });
    expect(r.refused).toEqual(['district', 'details.floor']);
    expect(clientFetch.mock.calls[1]).toEqual(['/x', { method: 'PATCH', body: { title: 'T', price: null, details: { parking: true } } }]);
  });

  it('autre erreur de saisie ou panne : l’erreur remonte', async () => {
    clientFetch.mockRejectedValue(bad(['title']));
    await expect(patchClearing('/x', { title: 'T' })).rejects.toMatchObject({ status: 400 });
    clientFetch.mockReset().mockRejectedValue(new ApiError(503, 'ERROR', 'Panne'));
    await expect(patchClearing('/x', { district: null })).rejects.toMatchObject({ status: 503 });
    expect(clientFetch).toHaveBeenCalledTimes(1);
  });
});
