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

describe('Commande payée puis annulée : remboursement (A02-6)', () => {
  const show = (over: object) => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/supply/orders/${CODE}`]: { body: { ...order(false), status: 'cancelled', ...over } } });
    renderScreen(<OrderView code={CODE} />);
  };

  it('annulée et encore payée : « Remboursement en cours », plus « Payée »', async () => {
    show({ paymentState: 'paid' });
    expect(await screen.findByText('Remboursement en cours')).toBeTruthy();
    expect(screen.getByText(/Votre paiement vous sera remboursé/)).toBeTruthy();
    expect(screen.queryByText('Payée')).toBeNull();
  });

  it('remboursement constaté par l’API : « Remboursée »', async () => {
    show({ paymentState: 'refunded' });
    expect(await screen.findByText('Remboursée')).toBeTruthy();
    expect(screen.queryByText(/en cours|sera remboursé/)).toBeNull();
  });

  it('annulée sans paiement : aucun remboursement annoncé', async () => {
    show({ paymentState: 'failed' });
    await screen.findByRole('button', { name: /Reçu PDF/ });
    expect(screen.queryByText(/rembours/i)).toBeNull();
  });
});

describe('Accès retiré pendant la consultation (contrôle F2, E1)', () => {
  it('commande refusée à la relecture : nom et adresse disparaissent', async () => {
    let refused = false;
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/supply/orders/${CODE}`]: () => (refused ? { status: 404, body: { code: 'NOT_FOUND', message: 'Commande introuvable.' } } : { body: order(false) }) });
    const { client } = renderScreen(<OrderView code={CODE} />);
    await screen.findByText(/1 rue X/);
    refused = true;
    await client.refetchQueries({ queryKey: ['supply-order'] });
    expect(await screen.findByText('Commande introuvable.')).toBeTruthy();
    expect(screen.queryByText(/1 rue X/)).toBeNull();
  });
});
