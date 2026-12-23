import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxy } from '../../proxy';
import { clearNotFoundCache } from '../seo/not-found-proxy';

// Contrat : wisal-backend, src/modules/cms/cms.adresses.ts (details.redirectTo = nouvel identifiant de la page, pas un chemin)
const moved = (redirectTo: unknown, code = 'PAGE_MOVED') => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code, message: 'Cette page a changé d’adresse.', details: { redirectTo } }), { status: 404 })));
const visit = (path: string) => proxy(new NextRequest(`http://site.test${path}`));

beforeEach(() => {
  process.env.API_INTERNAL_URL = 'http://api.test';
});
afterEach(() => {
  vi.unstubAllGlobals();
  clearNotFoundCache();
});

describe('Article ou guide dont l’adresse a changé (404 PAGE_MOVED)', () => {
  it.each([
    ['/media/ancien', 'http://site.test/media/nouveau'],
    ['/media/ancien/', 'http://site.test/media/nouveau'],
    ['/media/guides/ancien?utm_source=lettre', 'http://site.test/media/guides/nouveau?utm_source=lettre'],
  ])('%s → 301 %s', async (path, to) => {
    moved('nouveau');
    const res = await visit(path);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe(to);
  });

  it.each(['https://pirate.test/x', '//pirate.test', '/\\pirate.test', '../connexion', 'a/b', 'a?b=1', '', null, 42, 'ancien'])('destination refusée (%s) : page introuvable', async (to) => {
    moved(to);
    const res = await visit('/media/ancien');
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain('/__introuvable');
  });

  it('API précédente ou page inconnue (404 simple) : page introuvable', async () => {
    moved('nouveau', 'NOT_FOUND');
    expect((await visit('/media/ancien')).headers.get('x-middleware-rewrite')).toContain('/__introuvable');
  });
});
