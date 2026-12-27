import { cacheLife, cacheTag } from 'next/cache';
import { FALLBACK_LIFE, serverGet } from '../api';

/** Tarifs publics (GET /api/site/pricing), réglés dans l'admin (Paramètres). Prix en MAD TTC ; 0 : prix sur demande. */
export type Pricing = {
  /** Paiement par carte vraiment ouvert ; sinon, virement avec l'équipe. */
  cardPayment: boolean;
  credits: { welcome: number; perCv: number; packs: { key: string; label: string; credits: number; priceMad: number }[] };
  featured: { key: string; label: string; days: number; priceMad: number }[];
};

/** null : API injoignable. Le site le dit ; il n'a aucun montant de secours, qui pourrait être faux. */
export async function getPricing(): Promise<Pricing | null> {
  'use cache';
  cacheTag('site-tarifs');
  try {
    const p = await serverGet<Pricing>('/api/site/pricing');
    cacheLife('hours');
    return p;
  } catch {
    cacheLife(FALLBACK_LIFE);
    return null;
  }
}
