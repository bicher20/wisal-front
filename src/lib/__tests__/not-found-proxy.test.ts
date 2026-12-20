import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { checkFor, clearNotFoundCache, resourceExists } from '../seo/not-found-proxy';

const APP = path.resolve(__dirname, '../../app');
const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

describe('checkFor (routes concernées par le vrai 404)', () => {
  it('/ar : seuls les textes légaux existent', () => {
    expect(checkFor('/ar/mentions-legales')).toEqual({ kind: 'static', ok: true });
    expect(checkFor('/ar/inconnu')).toEqual({ kind: 'static', ok: false });
  });
  it('fiches : vérification auprès de l’API, adresse encodée ; adresse invalide → 404 direct', () => {
    expect(checkFor('/immo/annonce/local-fes')).toEqual({ kind: 'api', path: '/api/immo/listings/local-fes' });
    expect(checkFor('/career/assistante-casa/')).toEqual({ kind: 'api', path: '/api/career/jobs/assistante-casa' });
    expect(checkFor('/media/guides/ouvrir-un-cabinet')).toEqual({ kind: 'api', path: '/api/media/articles/guide/ouvrir-un-cabinet' });
    expect(checkFor('/design/pro/atelier')).toEqual({ kind: 'api', path: '/api/pros/atelier' });
    expect(checkFor('/lab/%E0%A4%A')).toEqual({ kind: 'static', ok: false });
    expect(checkFor('/lab/a%2Fb')).toEqual({ kind: 'static', ok: false });
  });
  it('villes : connues sans appel, sinon statistiques de l’API', () => {
    expect(checkFor('/immo/ville/fes')).toEqual({ kind: 'static', ok: true });
    expect(checkFor('/transfer/ville/ifrane')).toEqual({ kind: 'city', rubric: 'transfer', slug: 'ifrane' });
  });
  it('#51 pages catégories : catégorie de l’API ; adresse invalide → 404 direct ; préfixe seul non concerné', () => {
    expect(checkFor('/immo/type/plateau-medical')).toEqual({ kind: 'category', rubric: 'immo', slug: 'plateau-medical' });
    expect(checkFor('/career/metier/chirurgien-dentiste/')).toEqual({ kind: 'category', rubric: 'career', slug: 'chirurgien-dentiste' });
    expect(checkFor('/equip/categorie/radiologie')).toEqual({ kind: 'category', rubric: 'equip', slug: 'radiologie' });
    expect(checkFor('/academy/theme/implantologie')).toEqual({ kind: 'category', rubric: 'academy', slug: 'implantologie' });
    expect(checkFor('/academy/theme/a%2Fb')).toEqual({ kind: 'static', ok: false });
    for (const p of ['/career/metier', '/equip/categorie', '/academy/theme']) expect(checkFor(p), p).toEqual({ kind: 'static', ok: false });
  });
  it('pages statiques et listes : non concernées', () => {
    for (const p of ['/', '/immo', '/career', '/career/ville', '/supply/panier', '/supply/suivi', '/equip/comparer', '/equip/occasion', '/media/rss.xml', '/media/guides', '/espace/annonces']) expect(checkFor(p)).toBeNull();
  });
  it('aucune route statique sœur d’une route dynamique n’est prise pour un identifiant inconnu', () => {
    for (const dir of ['ar', 'career', 'supply', 'media', 'academy', 'equip', 'lab', 'campus/evenements', 'immo/annonce', 'transfer/annonce', 'design/pro', 'build/pro']) {
      for (const child of readdirSync(path.join(APP, dir))) {
        if (child.startsWith('[') || child.startsWith('(') || !statSync(path.join(APP, dir, child)).isDirectory()) continue;
        // Dossier sans page propre (ex. /career/metier, préfixe des pages catégories) : pas une route
        if (!existsSync(path.join(APP, dir, child, 'page.tsx'))) continue;
        expect(checkFor(`/${dir}/${child}`), `/${dir}/${child}`).toBeNull();
      }
    }
  });
});

describe('resourceExists', () => {
  beforeEach(clearNotFoundCache);
  it('200 → existe (mis en cache), 404 → absent (jamais mis en cache), API indisponible → on laisse passer', async () => {
    const calls: string[] = [];
    const fetcher = async (url: string, init: RequestInit) => {
      calls.push(url);
      expect((init.headers as Record<string, string>)['X-Wisal-Probe']).toBe('1');
      return url.endsWith('/ok') ? json(200) : url.endsWith('/ko') ? json(404) : json(503);
    };
    const opts = { base: 'http://api.test', fetcher, now: 1000 };
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/ok' }, opts)).toBe(true);
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/ok' }, opts)).toBe(true);
    expect(calls.filter((c) => c.endsWith('/ok'))).toHaveLength(1);
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/ok' }, { ...opts, now: 1000 + 61_000 })).toBe(true);
    expect(calls.filter((c) => c.endsWith('/ok'))).toHaveLength(2);
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/ko' }, opts)).toBe(false);
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/ko' }, opts)).toBe(false);
    expect(calls.filter((c) => c.endsWith('/ko'))).toHaveLength(2);
    expect(await resourceExists({ kind: 'api', path: '/api/lab/labs/panne' }, opts)).toBe(true);
    expect(await resourceExists({ kind: 'api', path: '/x' }, { base: 'http://api.test', fetcher: async () => { throw new Error('réseau'); } })).toBe(true);
  });
  it('admin-20 : fiche retirée → 404 dès la revalidation (cache partagé vidé, même processus)', async () => {
    let live = true;
    const fetcher = async () => (live ? json(200) : json(404));
    const opts = { base: 'http://api.test', fetcher, now: 5000 };
    expect(await resourceExists({ kind: 'api', path: '/api/immo/listings/cabinet-retire' }, opts)).toBe(true);
    live = false; // l'annonce est retirée par l'équipe
    expect(await resourceExists({ kind: 'api', path: '/api/immo/listings/cabinet-retire' }, opts)).toBe(true); // encore en cache
    // La route /api/revalidate appelle clearNotFoundCache() : cache porté par globalThis, partagé avec le proxy
    const shared = (globalThis as { __wisalProbeCache?: Map<string, unknown> }).__wisalProbeCache;
    expect(shared?.size).toBeGreaterThan(0);
    clearNotFoundCache();
    expect(shared?.size).toBe(0);
    expect(await resourceExists({ kind: 'api', path: '/api/immo/listings/cabinet-retire' }, opts)).toBe(false);
  });
  it('#51 catégorie : présente dans les catégories de la rubrique (API)', async () => {
    const urls: string[] = [];
    const fetcher = async (url: string) => {
      urls.push(url);
      return json(200, { items: [{ slug: 'radiologie' }] });
    };
    expect(await resourceExists({ kind: 'category', rubric: 'equip', slug: 'radiologie' }, { base: 'http://api.test', fetcher })).toBe(true);
    expect(await resourceExists({ kind: 'category', rubric: 'equip', slug: 'licornes' }, { base: 'http://api.test', fetcher })).toBe(false);
    expect(urls[0]).toBe('http://api.test/api/seo/categories?rubric=equip');
    expect(await resourceExists({ kind: 'category', rubric: 'immo', slug: 'x' }, { base: 'http://api.test', fetcher: async () => json(503) })).toBe(true);
  });
  it('ville : présente dans les statistiques de l’API', async () => {
    const fetcher = async () => json(200, { items: [{ slug: 'ifrane' }] });
    expect(await resourceExists({ kind: 'city', rubric: 'immo', slug: 'ifrane' }, { base: 'http://api.test', fetcher })).toBe(true);
    expect(await resourceExists({ kind: 'city', rubric: 'immo', slug: 'atlantide' }, { base: 'http://api.test', fetcher })).toBe(false);
  });
});
