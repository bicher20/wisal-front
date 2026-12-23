// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Requests from '@/app/espace/demandes/page';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { DataRoomView } from './data-room';
import { RequestPanel } from './request-panel';

const ID = '55555555-5555-4555-8555-555555555555';
vi.mock('next/navigation', () => ({ useParams: () => ({ id: '55555555-5555-4555-8555-555555555555' }), usePathname: () => '/transfer/dossier/x', useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));
beforeEach(setupScreen);

const documents = (status: number, body: unknown) => fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status, body } });
const SUSPENDED = { code: 'ROOM_SUSPENDED', message: 'Dossier suspendu : cette cession n’est pas en ligne pour le moment. Votre accès reprendra tout seul à sa remise en ligne.' };
const REFUSED = { code: 'FORBIDDEN', message: 'Accès au dossier réservé aux repreneurs approuvés.' };

describe('Repreneur : dossier suspendu (ROOM_SUSPENDED)', () => {
  it('dossier : « suspendu », et non « demande en cours d’étude »', async () => {
    documents(403, SUSPENDED);
    renderScreen(<DataRoomView />);
    expect(await screen.findByText('Dossier suspendu')).toBeTruthy();
    expect(screen.getByText(/Votre accès reprendra/)).toBeTruthy();
    expect(screen.queryByText(/en cours d’étude/)).toBeNull();
  });

  it('dossier refusé : le message habituel reste', async () => {
    documents(403, REFUSED);
    renderScreen(<DataRoomView />);
    expect(await screen.findByText('Dossier réservé aux repreneurs approuvés')).toBeTruthy();
    expect(screen.queryByText('Dossier suspendu')).toBeNull();
  });

  it('demande refusée ou accès fermé : dit que c’est fermé, et non « en cours d’étude »', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: REFUSED }, 'GET /api/transfer/my-requests': { body: { items: [{ id: 'r1', listingId: ID, status: 'declined' }] } } });
    renderScreen(<DataRoomView />);
    expect(await screen.findByText('Accès au dossier fermé')).toBeTruthy();
    expect(screen.queryByText(/en cours d’étude/)).toBeNull();
  });

  it('annonce : ne propose pas de refaire une demande', async () => {
    documents(403, SUSPENDED);
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    expect(await screen.findByText('Dossier suspendu')).toBeTruthy();
    expect(screen.queryByText('Demander le dossier')).toBeNull();
  });

  it('« Mes demandes » : accès suspendu signalé ; accès ouvert ou API précédente inchangés', async () => {
    const r = (id: string, over: object) => ({ id, listingId: ID, listingSlug: id, listingTitle: `Cabinet ${id}`, status: 'approved', ndaVersion: '1', createdAt: '2026-07-01T10:00:00.000Z', ...over });
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/leads/mine': { body: { items: [] } }, 'GET /api/transfer/my-requests': { body: { items: [r('un', { suspended: true }), r('deux', { suspended: false }), r('trois', {})] } } });
    renderScreen(<Requests />);
    expect(await screen.findAllByText('Dossier ouvert')).toHaveLength(2);
    expect(screen.getAllByText('Dossier suspendu')).toHaveLength(1);
    expect(screen.getAllByText(/Votre accès reprendra/)).toHaveLength(1);
  });
});
