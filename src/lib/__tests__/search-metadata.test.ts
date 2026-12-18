import { describe, expect, it } from 'vitest';
import { catalogSearchMetadata, classifySearch, knownParams, listSearchMetadata } from '../seo/search-metadata';

const known = (slug: string) => ['fes', 'casablanca'].includes(slug);
const KEYS = ['city', 'category', 'maxPrice', 'q', 'sort', 'page'] as const;
const kind = (sp: Record<string, string>) => classifySearch(knownParams(sp, KEYS), known);

describe('classifySearch (règle canonical / noindex des listes)', () => {
  it('sans filtre : page de base ; page=1 équivaut à la base', () => {
    expect(kind({})).toEqual({ kind: 'base' });
    expect(kind({ page: '1' })).toEqual({ kind: 'base' });
    expect(kind({ utm_source: 'x' })).toEqual({ kind: 'base' });
  });
  it('ville seule connue (avec accents) → page ville', () => {
    expect(kind({ city: 'Fès' })).toEqual({ kind: 'city', slug: 'fes' });
    expect(kind({ city: 'Casablanca', page: '1' })).toEqual({ kind: 'city', slug: 'casablanca' });
  });
  it('ville inconnue → filtrée sans ville (canonical de base)', () => {
    expect(kind({ city: 'Atlantis' })).toEqual({ kind: 'filtered', citySlug: null });
  });
  it('autres filtres → page ville si ville connue, sinon base', () => {
    expect(kind({ city: 'Fès', category: 'office' })).toEqual({ kind: 'filtered', citySlug: 'fes' });
    expect(kind({ maxPrice: '9000' })).toEqual({ kind: 'filtered', citySlug: null });
  });
  it('pagination seule → canonical propre ; pagination filtrée → noindex', () => {
    expect(kind({ page: '3' })).toEqual({ kind: 'page', page: 3 });
    expect(kind({ city: 'Fès', page: '2' })).toEqual({ kind: 'noindex', reason: 'city-page' });
    expect(kind({ category: 'office', page: '2' })).toEqual({ kind: 'noindex', reason: 'page' });
  });
  it('tri, recherche libre et page invalide → noindex', () => {
    expect(kind({ sort: 'price_asc' })).toEqual({ kind: 'noindex', reason: 'sort' });
    expect(kind({ city: 'Fès', sort: 'recent' })).toEqual({ kind: 'noindex', reason: 'sort' });
    expect(kind({ q: 'fauteuil' })).toEqual({ kind: 'noindex', reason: 'query' });
    for (const page of ['0', 'abc', '99999', '-1']) expect(kind({ page })).toEqual({ kind: 'noindex', reason: 'page' });
  });
});

describe('catalogSearchMetadata (Supply)', () => {
  const base = { title: 'Consommables', description: 'Desc', alternates: { canonical: '/supply' }, openGraph: { url: '/supply' } };
  const keys = ['q', 'categorie', 'marque', 'tri', 'page'] as const;
  const cat = { key: 'categorie', resolve: (s: string) => (s === 'gants' ? { title: 'Gants : consommables', description: 'Gants pour cabinet' } : null) };
  const m = (sp: Record<string, string>) => catalogSearchMetadata('/supply', sp, keys, base, cat);

  it('catégorie seule : page de base de la catégorie', () => {
    const r = m({ categorie: 'gants' });
    expect(r.alternates?.canonical).toBe('/supply?categorie=gants');
    expect(r.title).toBe('Gants : consommables');
    expect(r.robots).toBeUndefined();
  });
  it('marque → canonical de la catégorie ou de la base', () => {
    expect(m({ categorie: 'gants', marque: 'x' }).alternates?.canonical).toBe('/supply?categorie=gants');
    expect(m({ marque: 'x' }).alternates?.canonical).toBe('/supply');
  });
  it('pagination : canonical propre et titre distinct', () => {
    const r = m({ categorie: 'gants', page: '2' });
    expect(r.alternates?.canonical).toBe('/supply?categorie=gants&page=2');
    expect(r.title).toBe('Gants : consommables — page 2');
    expect(m({ page: '2' }).alternates?.canonical).toBe('/supply?page=2');
  });
  it('tri, recherche, catégorie inconnue → noindex sans canonical', () => {
    for (const sp of [{ tri: 'prix' }, { q: 'gants' }, { categorie: 'inconnue' }] as Record<string, string>[]) {
      const r = m(sp);
      expect(r.robots).toEqual({ index: false, follow: true });
      expect(r.alternates).toBeUndefined();
    }
  });
});

describe('listSearchMetadata (Lab)', () => {
  const base = { title: 'Laboratoires', description: 'd', alternates: { canonical: '/lab' }, openGraph: { title: 'Laboratoires', url: '/lab' } };
  const keys = ['q', 'city', 'workType', 'page'] as const;
  it('sans filtre ou avec filtres : page de base (canonical /lab), indexable', () => {
    expect(listSearchMetadata('/lab', {}, keys, base)).toBe(base);
    expect(listSearchMetadata('/lab', { city: 'Fès', workType: 'fixe' }, keys, base)).toBe(base);
  });
  it('pagination seule : canonical propre', () => {
    expect(listSearchMetadata('/lab', { page: '2' }, keys, base).alternates?.canonical).toBe('/lab?page=2');
  });
  it('recherche libre et tri : noindex, follow, sans canonical', () => {
    for (const sp of [{ q: 'zircone' }, { sort: 'recent' }, { city: 'Fès', tri: 'nom' }]) {
      const m = listSearchMetadata('/lab', sp, keys, base);
      expect(m.robots).toEqual({ index: false, follow: true });
      expect(m.alternates).toBeUndefined();
    }
  });
});
