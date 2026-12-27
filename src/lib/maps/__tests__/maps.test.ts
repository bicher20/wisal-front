import { afterEach, describe, expect, it, vi } from 'vitest';
import { boundsOf, circlePolygon, createClusterer, shortPrice, type MapPoint } from '../clusters';
import { resolveStyle, styleUrl } from '../style';
import type { ProviderConfig } from '../types';

vi.mock('../../env', () => ({ env: { NEXT_PUBLIC_API_URL: 'http://api.test', NEXT_PUBLIC_TILES_URL: undefined } }));
const clientFetch = vi.fn(async () => null);
vi.mock('../../api', () => ({ clientFetch: (...a: unknown[]) => clientFetch(...(a as [])) }));

const cfg = (over: Partial<ProviderConfig> = {}): ProviderConfig => ({
  map: 'google',
  geocoder: 'google',
  google: { browserKey: 'cle-navigateur-fictive', mapId: null },
  selfhosted: { tilesUrl: 'https://tiles.wisal.test', attribution: '© OpenStreetMap contributors · Protomaps' },
  month: '2026-12',
  ...over,
});

describe('choix de la carte (décidé par l’API)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Google seulement avec une clé navigateur ; sinon carte hébergée', async () => {
    const { resolveMapKind } = await import('../provider');
    expect(resolveMapKind(cfg())).toBe('google');
    expect(resolveMapKind(cfg({ map: 'selfhosted', google: null }))).toBe('selfhosted');
    expect(resolveMapKind(cfg({ google: { browserKey: null, mapId: null } }))).toBe('selfhosted');
  });

  it('API injoignable : carte hébergée, jamais Google', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('réseau'); }));
    const { fetchProviderConfig, resolveMapKind } = await import('../provider');
    const c = await fetchProviderConfig();
    expect(resolveMapKind(c)).toBe('selfhosted');
    expect(c.google).toBeNull();
  });

  it('serveur de tuiles annoncé par l’API utilisé à défaut de variable du site', async () => {
    const { tilesBase } = await import('../provider');
    expect(tilesBase(cfg())).toBe('https://tiles.wisal.test');
    expect(tilesBase(cfg({ selfhosted: { tilesUrl: null, attribution: '' } }))).toBeNull();
  });

  it.each([
    ['https://tiles.wisal.test/current.pmtiles', 'https://tiles.wisal.test/style.json'],
    ['https://tiles.wisal.test/', 'https://tiles.wisal.test/style.json'],
    ['https://tiles.wisal.test', 'https://tiles.wisal.test/style.json'],
    ['https://cdn.test/cartes/morocco-20261201.pmtiles', 'https://cdn.test/cartes/style.json'],
    ['https://cdn.test/cartes', 'https://cdn.test/cartes/style.json'],
    ['https://tiles.wisal.test/current.pmtiles/', 'https://tiles.wisal.test/style.json'],
    ['https://tiles.wisal.test//current.pmtiles', 'https://tiles.wisal.test/style.json'],
    ['pmtiles://https://tiles.wisal.test/current.pmtiles', 'https://tiles.wisal.test/style.json'],
    ['https://tiles.wisal.test/style.json', 'https://tiles.wisal.test/style.json'],
  ])('adresse de l’archive (documentée) ou dossier : %s → %s (A05-2)', async (tilesUrl, style) => {
    const { tilesBase } = await import('../provider');
    expect(styleUrl(tilesBase(cfg({ selfhosted: { tilesUrl, attribution: '' } }))!)).toBe(style);
  });

  it('place réservée à une carte seulement avec une clé Google ou des tuiles (UX-004)', async () => {
    const { carteConfiguree } = await import('../choix');
    const sans = { tilesUrl: null, attribution: '' };
    expect(carteConfiguree(cfg())).toBe(true);
    expect(carteConfiguree(cfg({ map: 'google', google: { browserKey: 'cle-de-test' } as never, selfhosted: sans }))).toBe(true);
    expect(carteConfiguree(cfg({ map: 'google', google: null, selfhosted: sans }))).toBe(false);
    expect(carteConfiguree(cfg({ map: 'selfhosted', selfhosted: sans }))).toBe(false);
  });

  it('un chargement de carte Google est signalé au compteur de quota', async () => {
    const { reportGoogleMapLoad } = await import('../provider');
    reportGoogleMapLoad();
    expect(clientFetch).toHaveBeenCalledWith('/api/geo/usage', { body: { sku: 'dynamic_maps' } });
  });
});

describe('style de la carte hébergée', () => {
  it('résout tuiles PMTiles, polices et pictogrammes par rapport au serveur de tuiles', () => {
    const s = resolveStyle(
      { version: 8, glyphs: '/assets/fonts/{fontstack}/{range}.pbf', sprite: 'assets/sprites/v4/light', sources: { protomaps: { type: 'vector', url: 'pmtiles:///synthetic.pmtiles' }, abs: { type: 'vector', url: 'pmtiles://https://cdn.test/a.pmtiles' } } },
      'http://localhost:8099',
    );
    expect(s.glyphs).toBe('http://localhost:8099/assets/fonts/{fontstack}/{range}.pbf');
    expect(s.sprite).toBe('http://localhost:8099/assets/sprites/v4/light');
    expect(s.sources!.protomaps!.url).toBe('pmtiles://http://localhost:8099/synthetic.pmtiles');
    expect(s.sources!.abs!.url).toBe('pmtiles://https://cdn.test/a.pmtiles');
    expect(styleUrl('https://tiles.wisal.ma')).toBe('https://tiles.wisal.ma/style.json');
    expect(styleUrl('http://localhost:8099', 'style.synthetic.json')).toBe('http://localhost:8099/style.synthetic.json');
  });
});

describe('regroupement des annonces', () => {
  const pts: MapPoint[] = [
    ...Array.from({ length: 12 }, (_, i) => ({ id: `casa${i}`, lat: 33.58 + i * 0.001, lng: -7.63 + i * 0.001, label: '18 k', title: `Annonce ${i}`, href: `/immo/annonce/a${i}` })),
    { id: 'rabat', lat: 34.02, lng: -6.84, label: '9 k', title: 'Rabat', href: '/immo/annonce/rabat' },
  ];
  const morocco = { west: -17.3, south: 20.7, east: -0.9, north: 36 };

  it('vue du pays : un groupe pour Casablanca, Rabat isolé', () => {
    const items = createClusterer(pts).at(morocco, 6);
    const cluster = items.find((i) => i.type === 'cluster');
    expect(cluster).toMatchObject({ type: 'cluster', count: 12 });
    expect(cluster?.type === 'cluster' && cluster.ids).toHaveLength(12);
    expect(items.find((i) => i.id === 'rabat')).toMatchObject({ type: 'point' });
  });

  it('zoom rapproché : plus de groupes', () => {
    const items = createClusterer(pts).at(morocco, 18);
    expect(items.every((i) => i.type === 'point')).toBe(true);
    expect(items).toHaveLength(13);
  });

  it('emprise, prix courts et cercle de zone approximative', () => {
    expect(boundsOf([])).toBeNull();
    expect(boundsOf(pts)).toMatchObject({ west: -7.63, east: -6.84, south: 33.58, north: 34.02 });
    expect(shortPrice(18000)).toBe('18 k');
    expect(shortPrice(1_200_000)).toBe('1,2 M');
    expect(shortPrice(null)).toBe('Voir');
    const ring = circlePolygon({ lat: 33.58, lng: -7.63 }, 600, 32);
    expect(ring).toHaveLength(33);
    expect(ring[0]).toEqual(ring[32]);
    // ≈ 600 m vers le nord : 0,0054° de latitude
    expect(ring[0]![1] - 33.58).toBeCloseTo(0.0054, 3);
  });
});
