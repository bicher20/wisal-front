import { describe, expect, it } from 'vitest';
import { addItem, MAX_COMPARE, removeItem, replaceWith, type CompareItem } from '../compare-store';
import { compareValue, equipPrice } from '../labels';

const item = (id: string, cat = 'autoclaves'): CompareItem => ({ id, slug: `p-${id}`, name: `Produit ${id}`, photo: null, category: { slug: cat, name: cat } });

describe('sélection du comparateur', () => {
  it('ajoute des produits de la même catégorie, sans doublon', () => {
    let s = { items: [] as CompareItem[] };
    s = addItem(s, item('a')).state;
    expect(addItem(s, item('a')).result).toBe('already');
    s = addItem(s, item('b')).state;
    expect(s.items.map((i) => i.id)).toEqual(['a', 'b']);
  });
  it('refuse une autre catégorie et au-delà du maximum', () => {
    let s = { items: [] as CompareItem[] };
    for (let i = 0; i < MAX_COMPARE; i++) s = addItem(s, item(String(i))).state;
    expect(addItem(s, item('x')).result).toBe('full');
    expect(addItem({ items: [item('a')] }, item('z', 'fauteuils')).result).toBe('other_category');
  });
  it('retire et remplace', () => {
    expect(removeItem({ items: [item('a'), item('b')] }, 'a').items.map((i) => i.id)).toEqual(['b']);
    expect(replaceWith(item('z', 'fauteuils')).items).toHaveLength(1);
  });
});

describe('affichage des prix Equip', () => {
  it('formate prix, « à partir de » et « sur devis »', () => {
    expect(equipPrice('shown', 42000)).toBe('42\u202f000 MAD');
    expect(equipPrice('from', 185000)).toBe('À partir de 185\u202f000 MAD');
    expect(equipPrice('quote', null)).toBe('Sur devis');
  });
  it('traduit les valeurs du comparateur', () => {
    expect(compareValue('État', 'refurbished')).toBe('Reconditionné');
    expect(compareValue('Prix', 'À partir de 185000 MAD')).toBe('À partir de 185\u202f000 MAD');
  });
});
