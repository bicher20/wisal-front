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

describe('Rouvrir l’accès d’un repreneur (lot B1, reopenable)', () => {
  const list = (over: object) => ({ body: { items: [{ ...request, status: 'declined', ...over }] } });
  const open = (over: object, reply: { status?: number; body?: unknown } = {}) => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/transfer/my-access-requests': list(over), [`POST ${PATH}`]: reply });
    renderScreen(<SellerAccessRequests />);
    return api;
  };

  it('accès fermé par le cédant : bouton, puis envoi de « reopen »', async () => {
    const api = open({ reopenable: true }, { body: { id: 'r1', status: 'approved' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Rouvrir l’accès' }));
    await waitFor(() => expect(api.of('POST', PATH).map((c) => c.body)).toEqual([{ decision: 'reopen' }]));
  });

  it.each([{ reopenable: false }, {}])('refus, fermeture par l’équipe ou API précédente (%j) : pas de bouton', async (over) => {
    open(over);
    await screen.findByText('A B');
    expect(screen.queryByRole('button', { name: 'Rouvrir l’accès' })).toBeNull();
  });

  it('CLOSED_BY_TEAM entre-temps : la raison reste à l’écran et la liste est relue', async () => {
    const message = 'Cet accès a été fermé par l’équipe Wisal : contactez-nous pour le rouvrir.';
    const api = open({ reopenable: true }, { status: 403, body: { code: 'CLOSED_BY_TEAM', message } });
    fireEvent.click(await screen.findByRole('button', { name: 'Rouvrir l’accès' }));
    expect((await screen.findByRole('alert')).textContent).toContain(message);
    await waitFor(() => expect(api.of('GET', '/api/transfer/my-access-requests')).toHaveLength(2));
  });
});

describe('« Rouvrir l’accès » sur une cession archivée (contrôle F2, E7)', () => {
  it('LISTING_ARCHIVED : la raison donnée par l’API reste affichée sur la demande', async () => {
    const message = 'Cette annonce est retirée : remettez-la en ligne avant d’ouvrir l’accès au dossier.';
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/transfer/my-access-requests': { body: { items: [{ ...request, status: 'declined', reopenable: true }] } }, [`POST ${PATH}`]: { status: 409, body: { code: 'LISTING_ARCHIVED', message } } });
    renderScreen(<SellerAccessRequests />);
    fireEvent.click(await screen.findByRole('button', { name: 'Rouvrir l’accès' }));
    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });
});

describe('Repreneur qui ne partage pas son identité', () => {
  it('le dit, au lieu d’un cadre vide', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/transfer/my-access-requests': { body: { items: [{ ...request, message: null, identityShared: false, buyer: { firstName: 'Repreneur', lastName: '' } }] } } });
    renderScreen(<SellerAccessRequests />);
    expect(await screen.findByText(/n’a pas partagé son nom ni son message/)).toBeTruthy();
    expect([...document.querySelectorAll('li p')].filter((p) => !p.textContent!.trim())).toEqual([]);
  });
});
