// @vitest-environment jsdom
import { act, screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemandesLibres } from '@/components/cabinet/demandes-libres';
import { LabMessages, OrderDetailView } from '@/components/lab/order-detail';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import MyListings from './annonces/page';
import SellerAccessRequests from './cessions/demandes/page';
import Orders from './commandes/page';
import Requests from './demandes/page';
import Messages from './messages/page';
import { Thread } from './messages/[id]/thread';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'x1' }), useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);
const D = '2026-07-01T10:00:00.000Z';

/** Prochaine relecture automatique prévue, comme TanStack Query la calcule. */
function nextPoll(client: QueryClient, key: string) {
  const query = client.getQueryCache().find({ queryKey: [key], exact: false })!;
  const every = (query.observers[0]!.options as { refetchInterval?: unknown }).refetchInterval;
  return typeof every === 'function' ? every(query) : every;
}

describe('Refus : la relecture automatique s’arrête, le message ne clignote plus (contrôle F2, N1)', () => {
  const Lab = () => <LabMessages orderId="x1" canWrite={false} closed={false} otherName="Labo fictif" />;
  it.each<[string, ComponentType, string, string]>([
    ['conversation', Thread, '/api/chat/x1', 'conversation'],
    ['liste des conversations', Messages, '/api/chat', 'conversations'],
    ['bon de laboratoire', OrderDetailView, '/api/lab/orders/x1', 'lab-order'],
    ['messages du bon', Lab, '/api/lab/orders/x1/messages', 'lab-messages'],
  ])('%s', async (_nom, Screen, path, key) => {
    let status = 503;
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${path}`]: () => ({ status, body: { code: 'X', message: 'x' } }) });
    const { client } = renderScreen(<Screen />);
    await waitFor(() => expect(client.getQueryCache().find({ queryKey: [key], exact: false })?.state).toMatchObject({ status: 'error' }));
    // Une panne, elle, continue d'être relue
    expect(nextPoll(client, key)).toBeGreaterThan(0);
    status = 404;
    await act(() => client.refetchQueries({ queryKey: [key] }));
    expect(nextPoll(client, key)).toBe(false);
  });
});

describe('Listes : une panne garde la liste déjà lue, avec un avertissement discret', () => {
  const order = { code: 'S-UN', status: 'pending', paymentMethod: 'cod', paymentState: 'unpaid', totalCents: 1000, createdAt: D, itemsCount: 1 };
  const lead = { id: 'l1', reference: 'W-1', title: 'Demande fictive', rubric: 'immo', rubricLabel: 'Immobilier', type: 'contact', status: 'received', createdAt: D, subjectHref: null };
  const ad = { id: 'a1', slug: 'local', title: 'Local fictif', status: 'published', city: 'Rabat', district: null, transaction: 'rent', category: 'office', price: 1, priceUnit: 'month', photo: null, viewsCount: 0, contactsCount: 0, expiresAt: null, createdAt: D, updatedAt: D, rejectionReason: null, deletable: false, blockers: [] };
  const request = { id: 'r1', listingId: 'l1', listingTitle: 'Cabinet fictif', listingSlug: 'c', status: 'approved', message: 'Bonjour', ndaVersion: '1', ndaAcceptedAt: D, createdAt: D, buyer: { firstName: 'A', lastName: 'B' } };
  const project = { id: 'p1', reference: 'P-1', rubric: 'design', city: 'Ville fictive', status: 'received', createdAt: D, quotesCount: 0, quotes: 0, documents: 0 };

  it.each<[string, ComponentType, string, object, RegExp]>([
    ['commandes', Orders, '/api/supply/orders', order, /S-UN/],
    ['demandes', Requests, '/api/leads/mine', lead, /Demande fictive/],
    ['annonces', MyListings, '/api/immo/my-listings', ad, /Local fictif/],
    ['demandes d’accès au dossier', SellerAccessRequests, '/api/transfer/my-access-requests', request, /Cabinet fictif/],
    ['demandes d’aménagement et de travaux', () => <DemandesLibres avecProjets />, '/api/projects/mine', project, /Ville fictive/],
  ])('%s', async (_nom, Screen, path, item, text) => {
    let down = false;
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${path}`]: () => (down ? { status: 503, body: { code: 'X', message: 'x' } } : { body: { items: [item] } }) });
    const { client } = renderScreen(<Screen />);
    await screen.findAllByText(text);
    expect(screen.queryByTestId('non-actualise')).toBeNull();
    down = true;
    await act(async () => {
      await client.refetchQueries();
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    expect(await screen.findByTestId('non-actualise')).toBeTruthy();
    down = false;
    await act(() => client.refetchQueries());
    await waitFor(() => expect(screen.queryByTestId('non-actualise')).toBeNull());
  });
});
