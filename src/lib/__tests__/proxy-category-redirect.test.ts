import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { proxy } from '../../proxy';
import { clearNotFoundCache } from '../seo/not-found-proxy';

// tech-05 : une catégorie fusionnée (écran « Catégories ») redirige en 301 vers la catégorie qui l'a absorbée.
afterEach(() => {
  vi.unstubAllGlobals();
  clearNotFoundCache();
});

describe('proxy : catégories fusionnées', () => {
  it('ancienne adresse → 301 vers la cible ; catégorie normale → rendu ; inconnue → 404', async () => {
    process.env.API_INTERNAL_URL = 'http://api.test';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: URL | string) => {
        expect(String(url)).toBe('http://api.test/api/seo/categories?rubric=equip');
        return new Response(JSON.stringify({ items: [{ slug: 'mobilier' }], redirects: [{ rubric: 'equip', from: 'ancienne-categorie', to: 'mobilier', path: '/equip/categorie/mobilier' }] }), { status: 200 });
      }),
    );
    const moved = await proxy(new NextRequest('http://site.test/equip/categorie/ancienne-categorie'));
    expect(moved.status).toBe(301);
    expect(moved.headers.get('location')).toBe('http://site.test/equip/categorie/mobilier');
    // Fusion annulée ou inversée plus tard : le navigateur ne doit pas garder l'ancienne redirection
    expect(moved.headers.get('cache-control')).toBe('no-store');
    const normal = await proxy(new NextRequest('http://site.test/equip/categorie/mobilier'));
    expect(normal.status).toBe(200);
    expect(normal.headers.get('location')).toBeNull();
    const unknown = await proxy(new NextRequest('http://site.test/equip/categorie/licornes'));
    expect(unknown.headers.get('x-middleware-rewrite')).toContain('/__introuvable');
  });

  it('rubrique d’Actualités fusionnée → 301, jamais gardée par le navigateur', async () => {
    process.env.API_INTERNAL_URL = 'http://api.test';
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ redirectTo: 'gestion' }), { status: 200 })));
    const res = await proxy(new NextRequest('http://site.test/media/categorie/ancienne'));
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('http://site.test/media/categorie/gestion');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
