import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy } from '@/proxy';
import { clearNotFoundCache, notFoundPage } from './not-found-proxy';

const visiter = async (chemin: string, status: number, body: object) => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
  const r = await proxy(new NextRequest(`https://wisal.test${chemin}`));
  const vers = r.headers.get('x-middleware-rewrite');
  return vers && new URL(vers).pathname;
};
beforeEach(() => {
  clearNotFoundCache();
  vi.stubEnv('API_INTERNAL_URL', 'http://api.test');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('quelle page « introuvable » pour quelle adresse', () => {
  it('annonce : texte prudent, ou « plus en ligne » si l’API le dit ; ailleurs, page neutre', async () => {
    expect(await visiter('/immo/annonce/local', 404, { code: 'NOT_FOUND' })).toBe('/introuvable/annonce');
    expect(await visiter('/immo/annonce/local', 404, { code: 'LISTING_ENDED' })).toBe('/introuvable/annonce-terminee');
    expect(await visiter('/career/offre', 404, { code: 'LISTING_ENDED' })).toBe('/introuvable/annonce-terminee');
    expect(await visiter('/transfer/annonce/cabinet', 404, { code: 'NOT_FOUND' })).toBe('/introuvable/annonce');
    expect(await visiter('/equip/fauteuil', 404, { code: 'NOT_FOUND' })).toBe('/__introuvable');
    expect(notFoundPage('/career/metier/')).toBe('/__introuvable');
  });

  it('API en panne : la fiche est servie, jamais déclarée introuvable', async () => {
    expect(await visiter('/immo/annonce/local', 503, {})).toBeNull();
  });
});
