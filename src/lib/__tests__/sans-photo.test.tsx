import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { htmlServeur } from '@/lib/__tests__/serveur';
import type { ProductCard as Product } from '@/lib/equip/types';

vi.mock('@/lib/content/dictionary', async () => ({ dict: async () => (await import('@/lib/__tests__/serveur')).dictEssai }));
vi.mock('@/components/equip/compare-button', () => ({ CompareButton: () => null }));
const { ProductCard } = await import('@/components/equip/product-card');
const { ProductGallery } = await import('@/components/equip/gallery');
const { Gallery } = await import('@/components/immo/gallery');

const produit = (over: Partial<Product> = {}): Product => ({ id: 'p1', slug: 'autoclave', name: 'Autoclave', brand: null, model: null, condition: 'used', priceMode: 'quote', price: null, sellerType: 'wisal', verifiedByWisal: false, featured: false, photo: null, category: { slug: 'sterilisation', name: 'Stérilisation' }, ...over });
const rendre = htmlServeur;

describe('sans vraie photo : « Photo à venir », jamais un dessin (UX-002)', () => {
  it('carte et fiches : le même repère, sans image ni compteur', async () => {
    for (const html of [await rendre(ProductCard({ product: produit() })), await rendre(ProductGallery({ photos: [], name: 'Autoclave' })), await rendre(Gallery({ photos: [], title: 'Local' }))]) {
      expect(html).toContain('data-sans-photo');
      expect(html).toContain('Photo à venir');
      expect(html).not.toMatch(/<img|illustrations|background-image|\d+ photo/);
    }
  });

  it('deux produits différents sans photo ont exactement le même repère : rien ne laisse croire que c’est le produit', async () => {
    const repere = (html: string) => /<div data-sans-photo[\s\S]*?<\/span><\/div>/.exec(html)![0];
    expect(repere(await rendre(ProductCard({ product: produit() })))).toBe(repere(await rendre(ProductCard({ product: produit({ category: { slug: 'mobilier', name: 'Mobilier' } }) }))));
  });

  it('aucun dessin de produit ou de local dans le site', () => {
    expect(existsSync('public/illustrations/materiel')).toBe(false);
    const fichiers = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fichiers(path.join(d, e.name)) : /\.(tsx?|css)$/.test(e.name) && !/\.test\./.test(e.name) ? [path.join(d, e.name)] : []));
    expect(fichiers(path.resolve(__dirname, '../..')).filter((f) => /illustrations\/(materiel|local)/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});
