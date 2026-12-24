// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { DataRoomView } from './data-room';
import { SellForm } from './sell-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: () => {} }), usePathname: () => '/transfer/dossier/c1', useParams: () => ({ id: 'c1' }), useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

describe('Motif de la cession : confidentiel (décision du 24/12/2026)', () => {
  it('lu nulle part dans le site public, ni page, ni liste, ni référencement : seulement dans le dossier', () => {
    const src = path.resolve(__dirname, '../..');
    const users = (readdirSync(src, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).filter((f) => {
      const code = readFileSync(path.join(src, f), 'utf8');
      return /option\.motif_cession|\bSALE_REASON\b|\bREASON\b.*transfer\/labels|(details|\bd)\??\.reason\b/.test(code) && /transfer/.test(f);
    });
    expect(users.sort()).toEqual(['components/transfer/data-room.tsx', 'lib/transfer/labels.ts']);
  });

  it.each([['health', 'Raisons de santé'], ['retirement', 'Départ à la retraite'], [null, null], [undefined, null]])('dossier ouvert, motif %s', async (saleReason, label) => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/transfer/listings/c1/documents': { body: { role: 'viewer', items: [], ...(saleReason === undefined ? {} : { saleReason }) } } });
    renderScreen(<DataRoomView />);
    await screen.findByText('Dossier de cession');
    if (label) expect(screen.getByText('Motif de la cession').parentElement!.textContent).toContain(label);
    else expect(screen.queryByText('Motif de la cession')).toBeNull();
  });

  it('le formulaire dit à qui le motif sera montré', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<SellForm meta={{ transactions: {}, revenueRanges: {} } as never} />);
    expect((await screen.findByText(/Le motif de la cession n’est jamais publié/)).textContent).toContain('engagement de confidentialité');
  });
});
