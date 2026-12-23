import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { prerender } from 'react-dom/static.edge';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Block, MediaMap } from '@/lib/content/blocks';
import { Blocks } from './blocks';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));

const api = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
async function home(blocks: Block[], media: MediaMap = {}) {
  const { prelude } = await prerender(
    <NuqsTestingAdapter>
      <QueryClientProvider client={new QueryClient()}>
        <Blocks blocks={blocks} rubrics={[]} layout="home" media={media} />
      </QueryClientProvider>
    </NuqsTestingAdapter>,
  );
  return new Response(prelude).text();
}
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Listes d’annonces de l’accueil pendant une panne (suite A05-3)', () => {
  const list = (rubric: 'immo' | 'transfer', over = {}): Block => ({ type: 'listings', rubric, title: 'Dernières annonces', emptyText: 'Aucune annonce pour le moment.', ...over });

  it.each(['immo', 'transfer'] as const)('%s : « momentanément indisponible », jamais « aucune annonce »', async (rubric) => {
    api(503, { code: 'UNAVAILABLE', message: 'Indisponible' });
    for (const over of [{}, { emptyText: undefined }]) {
      const page = await home([list(rubric, over)]);
      expect(page).toContain('momentanément indisponibles');
      expect(page).toContain('Dernières annonces');
      expect(page).not.toContain('Aucune annonce');
    }
  });

  it.each(['immo', 'transfer'] as const)('%s réellement vide : texte habituel', async (rubric) => {
    api(200, { items: [], total: 0, page: 1, pages: 0, perPage: 20 });
    const page = await home([list(rubric)]);
    expect(page).toContain('Aucune annonce pour le moment.');
    expect(page).not.toContain('momentanément indisponibles');
  });
});

describe('Bandeau avec vidéo (A05-11)', () => {
  it('la vidéo en boucle a un bouton pause', async () => {
    api(503, {});
    const media: MediaMap = { v: { key: 'v', kind: 'video', alt: 'Cabinet', focalX: 50, focalY: 50, width: 1280, height: 720, video: 'http://media.test/media/v.mp4', poster: 'http://media.test/media/v.webp' } };
    expect(await home([{ type: 'hero', title: 'Wisal', video: 'v' }], media)).toContain('aria-label="Mettre la vidéo en pause"');
  });
});
