import type { Metadata } from 'next';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as academy from '@/app/academy/page';
import * as equip from '@/app/equip/page';
import * as occasion from '@/app/equip/occasion/page';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({}), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));

type Page = { generateMetadata: (p: { searchParams: Promise<Record<string, string>> }) => Promise<Metadata> };
const meta = (page: unknown, sp: Record<string, string>) => (page as Page).generateMetadata({ searchParams: Promise.resolve(sp) });

beforeEach(() => void vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 }))));

describe('Listes Équipement, Occasion et Formation : même règle que les autres listes (A05-7)', () => {
  it.each([
    ['/equip', equip, { category: 'fauteuils' }],
    ['/equip/occasion', occasion, { condition: 'used' }],
    ['/academy', academy, { theme: 'implantologie', mois: '2027-01', prix: 'gratuit' }],
  ] as const)('%s', async (path, page, filters) => {
    for (const sp of [{}, filters]) {
      const m = await meta(page, sp);
      expect(m.alternates?.canonical).toBe(path);
      expect(m.robots).toBeUndefined();
    }
    const second = await meta(page, { page: '2' });
    expect(second.alternates?.canonical).toBe(`${path}?page=2`);
    expect(String(second.title)).toMatch(/page 2$/);
    for (const sp of [{ q: 'fauteuil' }, { sort: 'recent' }, { page: 'abc' }, { ...filters, page: '2' }] as Record<string, string>[]) {
      const m = await meta(page, sp);
      expect(m.robots).toEqual({ index: false, follow: true });
      expect(m.alternates).toBeUndefined();
    }
  });
});
