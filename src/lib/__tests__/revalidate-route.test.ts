import { describe, expect, it, vi } from 'vitest';

// admin-20 : la revalidation demandée par l'API vide aussi le cache d'existence du proxy (fiche retirée → 404 immédiat).
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));
const clear = vi.fn();
vi.mock('@/lib/seo/not-found-proxy', () => ({ clearNotFoundCache: () => clear() }));

describe('/api/revalidate', () => {
  it('revalide les étiquettes et vide le cache du proxy ; refuse sans secret', async () => {
    process.env.REVALIDATE_TOKEN = 's'.repeat(40);
    const { POST } = await import('../../app/api/revalidate/route');
    const ok = await POST(new Request('http://site.test/api/revalidate', { method: 'POST', headers: { authorization: `Bearer ${'s'.repeat(40)}` }, body: JSON.stringify({ tags: ['immo-listing-x'] }) }));
    expect(ok.status).toBe(200);
    expect(clear).toHaveBeenCalledTimes(1);
    const ko = await POST(new Request('http://site.test/api/revalidate', { method: 'POST', body: JSON.stringify({ tags: ['x'] }) }));
    expect(ko.status).toBe(401);
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
