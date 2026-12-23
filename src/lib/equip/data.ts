import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { CatalogResult, EquipMeta, ProductDetail } from './types';

export type EquipFilters = {
  category?: string;
  brand?: string;
  condition?: string;
  seller?: string;
  minPrice?: string;
  maxPrice?: string;
  q?: string;
  sort?: string;
  page?: string;
};

const EMPTY: CatalogResult = { items: [], total: 0, page: 1, perPage: 24, pages: 0, brands: [] };
const EMPTY_META: EquipMeta = { conditions: { new: 'Neuf', demo: 'Démonstration', refurbished: 'Reconditionné', used: 'Occasion' }, priceModes: { shown: 'Prix affiché', from: 'À partir de', quote: 'Sur devis' }, services: {}, categories: [] };

/** Catalogue mis en cache 1 minute par combinaison de filtres ; repli vide de quelques secondes si l'API ne répond pas. */
export async function searchEquip(filters: EquipFilters): Promise<CatalogResult> {
  'use cache';
  cacheTag('equip-products');
  try {
    const r = await serverGet<CatalogResult>('/api/equip/products', { query: { ...filters, perPage: 24 } });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (isInvalidQuery(err)) {
      cacheLife('minutes');
      return EMPTY;
    }
    if (!isApiUnavailable(err)) throw err;
    cacheLife(OUTAGE_LIFE);
    return { ...EMPTY, unavailable: true };
  }
}

export async function getEquipProduct(slug: string): Promise<ProductDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('equip-products', `equip-product-${slug}`);
  try {
    return await serverGet<ProductDetail>(`/api/equip/products/${encodeURIComponent(slug)}`);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 400) return null;
    throw err;
  }
}

export async function getEquipMeta(): Promise<EquipMeta> {
  'use cache';
  try {
    const r = await serverGet<EquipMeta>('/api/equip/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

/** Catégorie (racine ou sous-catégorie) par son slug, avec sa catégorie parente éventuelle. */
export function findCategory(meta: EquipMeta, slug: string | undefined) {
  if (!slug) return null;
  for (const root of meta.categories) {
    if (root.slug === slug) return { category: root, parent: null };
    const child = root.children.find((c) => c.slug === slug);
    if (child) return { category: child, parent: root };
  }
  return null;
}
