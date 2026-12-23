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

// Contrat : nouvelleAdresse lit l'adresse actuelle de la page. Après A → B → A, l'API sert A (200) et renvoie B vers A.
describe('Aller-retour d’adresse (A → B → A)', () => {
  const api = (current: string) =>
    vi.stubGlobal('fetch', vi.fn(async (url: URL | string) => {
      const slug = String(url).split('/').pop();
      return slug === current ? new Response('{}', { status: 200 }) : new Response(JSON.stringify({ code: 'PAGE_MOVED', message: 'x', details: { redirectTo: current } }), { status: 404 });
    }));

  it('aucune boucle côté site : A s’affiche, B y renvoie', async () => {
    api('b');
    expect((await visit('/media/a')).headers.get('location')).toBe('http://site.test/media/b');
    expect((await visit('/media/b')).headers.get('location')).toBeNull();
    clearNotFoundCache(); // publication : l'API appelle /api/revalidate
    api('a');
    expect((await visit('/media/a')).headers.get('location')).toBeNull();
    expect((await visit('/media/b')).headers.get('location')).toBe('http://site.test/media/a');
  });

  it('redirection jamais réutilisée sans être revérifiée : un navigateur qui a vu A → B ne tourne pas en rond', async () => {
    api('b');
    const res = await visit('/media/a');
    expect(res.status).toBe(301);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
