import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, serverGet } from '../api';
import { FALLBACK_META, type FinanceMeta } from './types';

/** Paramètres Finance (taux indicatifs réglés par l'équipe Wisal) : cache 1 h ; repli court si l'API est injoignable. */
export async function getFinanceMeta(): Promise<FinanceMeta> {
  'use cache';
  cacheTag('taxonomy');
  cacheTag('finance-meta');
  try {
    const r = await serverGet<FinanceMeta>('/api/finance/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return FALLBACK_META;
  }
}
