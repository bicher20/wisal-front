import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, onlyChanged, toPayload, type Draft } from '../form';
import { mergeDraft } from '../merge-draft';

const d = (over: Partial<Draft> = {}): Draft => ({ ...EMPTY_DRAFT, transaction: 'rent', priceUnit: 'month', city: 'Rabat', title: 'A', ...over });
const units = (r: ReturnType<typeof mergeDraft>) => r.conflicts.map((c) => c.unit);

describe('Brouillon retrouvé et version enregistrée (V2, V3)', () => {
  it('chaque caractéristique est comparée seule ; absente et décochée sont la même chose', () => {
    const r = mergeDraft(d({ flags: { parking: true } }), d({ flags: { parking: true, elevator: true } }), d({ flags: { parking: false, airConditioning: true } }));
    expect(r.draft.flags).toMatchObject({ parking: false, elevator: true, airConditioning: true });
    expect(r.conflicts).toEqual([]);
    expect(units(mergeDraft(d(), d({ flags: { parking: false } }), d({ flags: { parking: true } })))).toEqual([]);
  });

  it('changé des deux côtés : la version enregistrée reste ; même valeur des deux côtés : rien à dire', () => {
    const r = mergeDraft(d(), d({ title: 'Moi' }), d({ title: 'Équipe' }));
    expect(r.draft.title).toBe('Équipe');
    expect(r.conflicts).toEqual([{ unit: 'title', base: { title: 'A' }, mine: { title: 'Moi' }, saved: { title: 'Équipe' } }]);
    expect(units(mergeDraft(d(), d({ title: 'Pareil' }), d({ title: 'Pareil' })))).toEqual([]);
  });

  it('ville et position vont ensemble, transaction et unité du prix aussi : jamais moitié de chaque version', () => {
    const pin = { lat: 34, lng: -6.8, placeId: null, locationConfirmed: true };
    const r = mergeDraft(d(), d(pin), d({ city: 'Fès' }));
    expect(r.draft).toMatchObject({ city: 'Fès', lat: null, lng: null, locationConfirmed: false });
    expect(units(r)).toEqual(['position']);
    const t = mergeDraft(d(), d({ transaction: 'sale', priceUnit: 'total' }), d({ transaction: 'part_time', priceUnit: 'half_day' }));
    expect(t.draft).toMatchObject({ transaction: 'part_time', priceUnit: 'half_day' });
    expect(units(t)).toEqual(['transaction']);
  });
});

describe('Modification envoyée : seulement ce qui a changé (V2, V6)', () => {
  const body = (over: Partial<Draft>) => toPayload(d({ title: 'Titre', flags: { parking: true }, price: '5000', ...over }), { includeCoords: true });
  it('une caractéristique cochée part seule, le prix part avec son unité et la transaction, rien si rien n’a changé', () => {
    expect(onlyChanged(body({ flags: { parking: true, elevator: true } }), body({}))).toEqual({ details: { elevator: true } });
    expect(onlyChanged(body({ price: '6000' }), body({}))).toEqual({ transaction: 'rent', price: 6000, priceUnit: 'month' });
    expect(onlyChanged(body({}), body({}))).toEqual({});
  });
  it('repère posé : ses champs partent ensemble', () => {
    expect(onlyChanged(body({ lat: 34, lng: -6.8, locationConfirmed: true }), body({}))).toEqual({ lat: 34, lng: -6.8, locationConfirmed: true });
  });
});
