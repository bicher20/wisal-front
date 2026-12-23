import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { prerender } from 'react-dom/static.edge';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }), usePathname: () => '/immo', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/immo/filters', () => ({ ImmoFilters: () => null, SortSelect: () => null }));

const { default: ImmoSearchPage } = await import('@/app/immo/page');
const { CityPage } = await import('@/components/seo/city-page');
const { searchImmo } = await import('../immo/data');
const { searchTransfer } = await import('../transfer/data');
const { searchEquip } = await import('../equip/data');
const { searchJobs, getCampusEvents } = await import('../career/data');
const { searchCourses } = await import('../academy/data');
const { searchSupply } = await import('../supply/data');
const lab = await import('../lab/data');
const designbuild = await import('../designbuild/data');
const { listArticles } = await import('../media/data');

const api = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })));
const down = () => api(503, { code: 'UNAVAILABLE', message: 'Indisponible' });
async function html(node: ReactNode) {
  const { prelude } = await prerender(
    <NuqsTestingAdapter>
      <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>
    </NuqsTestingAdapter>,
  );
  return new Response(prelude).text();
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('API injoignable : jamais « aucune offre » (A05-3)', () => {
  it.each([
    ['immo', () => searchImmo({})],
    ['transfer', () => searchTransfer({})],
    ['equip', () => searchEquip({})],
    ['career', () => searchJobs({})],
    ['academy', () => searchCourses({})],
    ['supply', () => searchSupply({})],
    ['lab', () => lab.searchLabs({})],
    ['designbuild', () => designbuild.searchPros('design', {})],
    ['media', () => listArticles({})],
  ])('%s : la liste de repli est signalée indisponible', async (_rubric, search) => {
    down();
    expect(await search()).toMatchObject({ items: [], unavailable: true });
  });

  it('agenda du campus : null (inconnu), et non une liste vide', async () => {
    down();
    expect(await getCampusEvents()).toBeNull();
  });

  it('page de recherche : « momentanément indisponible » et « Réessayer », sans « aucun local » ni « 0 annonce »', async () => {
    down();
    const page = await html(<ImmoSearchPage searchParams={Promise.resolve({})} />);
    expect(page).toContain('momentanément indisponibles');
    expect(page).toContain('Réessayer');
    expect(page).not.toContain('Aucun local');
    expect(page).not.toContain('0 annonce');
  });

  it('recherche réellement vide : l’état vide habituel reste affiché', async () => {
    api(200, { items: [], total: 0, page: 1, pages: 0, perPage: 20 });
    const page = await html(<ImmoSearchPage searchParams={Promise.resolve({})} />);
    expect(page).toContain('Aucun local');
    expect(page).not.toContain('momentanément indisponibles');
  });

  it('page ville : la phrase « aucune annonce » disparaît', async () => {
    down();
    const props = { rubric: 'immo' as const, city: 'Rabat', slug: 'rabat', total: 0, items: [], intro: null, stats: [], children: null };
    const page = await html(<CityPage {...props} unavailable />);
    expect(page).toContain('momentanément indisponibles');
    expect(page).not.toMatch(/aucun/i);
    expect(await html(<CityPage {...props} />)).toMatch(/aucun/i);
  });
});
