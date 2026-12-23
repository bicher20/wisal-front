// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import Orders from './page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/espace/commandes', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

describe('Mes commandes : remboursement d’une commande annulée (A02-6)', () => {
  it('« Remboursement en cours », « Remboursée », ou rien si elle n’a pas été payée', async () => {
    const o = (code: string, paymentState: string) => ({ code, status: 'cancelled', paymentMethod: 'cmi', paymentState, totalCents: 1000, createdAt: '2026-07-01T10:00:00Z', itemsCount: 1 });
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/supply/orders': { body: { items: [o('S-UN', 'paid'), o('S-DEUX', 'refunded'), o('S-TROIS', 'failed')] } } });
    renderScreen(<Orders />);
    const line = async (code: string) => (await screen.findByText(code)).closest('a')!.textContent;
    expect(await line('S-UN')).toContain('Remboursement en cours');
    expect(await line('S-DEUX')).toContain('Remboursée');
    expect(await line('S-TROIS')).not.toMatch(/rembours|refusé/i);
  });
});
