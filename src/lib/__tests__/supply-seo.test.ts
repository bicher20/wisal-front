import { describe, expect, it } from 'vitest';
import { supplyCategoryPath, supplyCategorySeo } from '../seo/supply';

describe('SEO des pages catégories Supply', () => {
  it('h1, titre et description suivent la catégorie ; description entre 70 et 160 caractères', () => {
    const s = supplyCategorySeo({ slug: 'endodontie', name: 'Endodontie' });
    expect(s.h1).toBe('Endodontie pour cabinet dentaire');
    expect(s.title).toBe('Endodontie : consommables dentaires en ligne');
    expect(s.description.length).toBeGreaterThanOrEqual(70);
    expect(s.description.length).toBeLessThanOrEqual(160);
    expect(s.crumbs).toEqual([{ name: 'Endodontie', path: '/supply?categorie=endodontie' }]);
  });

  it('sous-catégorie : la catégorie parente précède dans le fil d’Ariane', () => {
    const s = supplyCategorySeo({ slug: 'gants', name: 'Gants' }, { slug: 'hygiene', name: 'Hygiène et protection' });
    expect(s.crumbs.map((c) => c.path)).toEqual(['/supply?categorie=hygiene', '/supply?categorie=gants']);
    expect(supplyCategoryPath('a b')).toBe('/supply?categorie=a%20b');
  });
});
