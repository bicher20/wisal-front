import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchCourses } from '../academy/data';
import { searchJobs } from '../career/data';
import { searchPros } from '../designbuild/data';
import { searchEquip } from '../equip/data';
import { searchImmo } from '../immo/data';
import { searchLabs } from '../lab/data';
import { listArticles } from '../media/data';
import { searchSupply } from '../supply/data';
import { searchTransfer } from '../transfer/data';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));
const api = (status: number, code: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code, message: 'Réponse de test' }), { status })));
afterEach(() => vi.unstubAllGlobals());

describe('Adresse avec un filtre invalide (/immo?page=abc) : liste vide, ni panne ni page d’erreur (A05-6)', () => {
  const page = 'abc';
  const lists: [string, () => Promise<{ items: unknown[]; unavailable?: boolean }>][] = [
    ['immo', () => searchImmo({ page })],
    ['transfer', () => searchTransfer({ page })],
    ['equip', () => searchEquip({ page })],
    ['career', () => searchJobs({ page })],
    ['academy', () => searchCourses({ page })],
    ['supply', () => searchSupply({ page })],
    ['lab', () => searchLabs({ page })],
    ['designbuild', () => searchPros('design', { page })],
    ['media', () => listArticles({ page } as never)],
  ];

  it.each(lists)('%s : 400 de l’API', async (_rubric, search) => {
    api(400, 'VALIDATION_ERROR');
    const r = await search();
    expect(r.items).toEqual([]);
    expect(r.unavailable).toBeUndefined();
  });

  it.each(lists.filter(([r]) => r !== 'supply'))('%s : une 404 inattendue reste une erreur', async (_rubric, search) => {
    api(404, 'NOT_FOUND');
    await expect(search()).rejects.toMatchObject({ status: 404 });
  });
});
