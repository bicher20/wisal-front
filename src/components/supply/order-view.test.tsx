// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { OrderView } from './order-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/supply/commande', useSearchParams: () => new URLSearchParams() }));
const CODE = 'S-ABCDEFGHJK';
const order = (canCancel: boolean) => ({
  code: CODE, status: 'pending', paymentMethod: 'cmi', paymentState: 'paid', items: [], history: [], subtotalCents: 1000, discountCents: 0, shippingCents: 0, totalCents: 1000, promoCode: null, canCancel, canPay: false,
  createdAt: '2026-07-01T10:00:00Z', seller: 'Wisal', cancelReason: null, contact: { firstName: 'A', lastName: 'B', email: ME.email, phone: '+212600000000' }, shipping: { address: '1 rue X', city: 'Rabat', postalCode: null, trackingNumber: null },
});
const open = (canCancel: boolean) => {
  fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/supply/orders/${CODE}`]: { body: order(canCancel) } });
  renderScreen(<OrderView code={CODE} />);
};

beforeEach(setupScreen);

describe('Annulation d’une commande payée (A02-6) : seule l’API décide', () => {
  it('canCancel vrai : bouton proposé, remboursement annoncé', async () => {
    open(true);
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler la commande' }));
    expect(screen.getByText(/Votre paiement vous sera remboursé/)).toBeTruthy();
  });

  it('canCancel faux : aucun bouton', async () => {
    open(false);
    await screen.findByRole('button', { name: /Reçu PDF/ });
    expect(screen.queryByRole('button', { name: 'Annuler la commande' })).toBeNull();
  });
});
