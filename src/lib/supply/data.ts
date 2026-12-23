import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, OUTAGE_LIFE, serverGet } from '../api';
import type { SupplyCatalog, SupplyMeta, SupplyProduct } from './types';

export type SupplyFilters = { q?: string; categorie?: string; marque?: string; prixMax?: string; enStock?: string; promo?: string; tag?: string; tri?: string; page?: string };

export const FILTER_KEYS = ['q', 'categorie', 'marque', 'prixMax', 'enStock', 'promo', 'tag', 'tri', 'page'] as const;

const EMPTY: SupplyCatalog = { items: [], total: 0, page: 1, pages: 0 };
// @dictionnaire statut.commande (repli de /api/supply/meta : vendeur réglé dans l'admin)
const EMPTY_META: SupplyMeta = {
  categories: [],
  brands: [],
  seller: { name: 'Wisal.ma', legalMentions: '' },
  shipping: { freeThresholdCents: 0, defaultFeeCents: null, cities: [] },
  paymentMethods: { cod: true, cmi: false },
  quoteValidityDays: 15,
};

export function pickSupplyFilters(sp: Record<string, string | string[] | undefined>): SupplyFilters {
  const out: SupplyFilters = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

/** Catalogue mis en cache 1 minute par combinaison de filtres ; repli vide de quelques secondes si l'API ne répond pas. */
export async function searchSupply(filters: SupplyFilters): Promise<SupplyCatalog> {
  'use cache';
  cacheTag('supply-products');
  try {
    const r = await serverGet<SupplyCatalog>('/api/supply/products', { query: filters });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) {
      // Filtre invalide dans l'URL (prix non numérique…) : catalogue vide plutôt qu'une page d'erreur
      cacheLife('minutes');
      return EMPTY;
    }
    cacheLife(OUTAGE_LIFE);
    return { ...EMPTY, unavailable: true };
  }
}

/** Fiche produit publique (sans les informations propres au visiteur : liste d'envies, droit de laisser un avis). */
export async function getSupplyProduct(slug: string): Promise<SupplyProduct | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('supply-products', `supply-product-${slug}`);
  try {
    return await serverGet<SupplyProduct>(`/api/supply/products/${encodeURIComponent(slug)}`);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 400) return null;
    throw err;
  }
}

export async function getSupplyMeta(): Promise<SupplyMeta> {
  'use cache';
  cacheTag('supply-meta');
  try {
    const r = await serverGet<SupplyMeta>('/api/supply/meta');
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

export function findSupplyCategory(meta: SupplyMeta, slug?: string) {
  if (!slug) return null;
  for (const c of meta.categories) {
    if (c.slug === slug) return { category: c, parent: null };
    const child = c.children.find((s) => s.slug === slug);
    if (child) return { category: child, parent: c };
  }
  return null;
}
