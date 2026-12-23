// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import SellerAccessRequests from './page';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
const PATH = '/api/transfer/my-listings/l1/access-requests/r1';
const request = { id: 'r1', listingId: 'l1', listingTitle: 'Cabinet', listingSlug: 'cabinet', status: 'approved', message: 'Bonjour', ndaVersion: '1', ndaAcceptedAt: '2026-07-01T10:00:00Z', createdAt: '2026-07-01T10:00:00Z', buyer: { firstName: 'A', lastName: 'B' } };

beforeEach(setupScreen);

describe('Fermer l’accès d’un repreneur (lot B1)', () => {
  it('demande une confirmation, puis envoie « revoke »', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/transfer/my-access-requests': { body: { items: [request] } }, [`POST ${PATH}`]: { body: { id: 'r1', status: 'declined' } } });
    renderScreen(<SellerAccessRequests />);
    fireEvent.click(await screen.findByRole('button', { name: 'Fermer l’accès' }));
    const dialog = await screen.findByRole('dialog');
    expect(api.of('POST', PATH)).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fermer l’accès' }));
    await waitFor(() => expect(api.of('POST', PATH).map((c) => c.body)).toEqual([{ decision: 'revoke' }]));
  });
});
