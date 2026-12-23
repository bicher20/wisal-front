// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { RequestPanel } from './request-panel';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }) }));
const ID = '44444444-4444-4444-8444-444444444444';
const PATH = `/api/transfer/listings/${ID}/finance`;

beforeEach(setupScreen);

describe('Financement d’une reprise : consentement partenaires (A01-13)', () => {
  it.each([
    ['non cochée par défaut', false],
    ['cochée', true],
  ])('case %s', async (_cas, consent) => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403 }, [`POST ${PATH}`]: { status: 201, body: { reference: 'F-1' } } });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    fireEvent.click(await screen.findByRole('button', { name: /Besoin d’un financement/ }));
    fireEvent.change(screen.getByLabelText(/^Apport personnel/), { target: { value: '300 000' } });
    const box = screen.getByRole('checkbox', { name: /banques et sociétés de leasing partenaires/ });
    expect((box as HTMLInputElement).checked).toBe(false);
    if (consent) fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: 'Être rappelé pour le financement' }));
    expect((await screen.findByRole('status')).textContent).toContain('F-1');
    expect(api.of('POST', PATH).map((c) => c.body)).toEqual([{ personalContribution: 300000, partnerConsent: consent }]);
  });
});

describe('Annonce de cession : demande déjà faite', () => {
  const show = (requests: { status?: number; body?: unknown }) => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': requests });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
  };
  const request = (status: string, listingId = ID) => ({ body: { items: [{ id: 'r1', listingId, status }] } });

  it.each([
    ['declined', 'Accès au dossier fermé', 'Non retenue'],
    ['requested', 'Demande déjà envoyée', 'En cours d’étude'],
    ['prequalified', 'Demande déjà envoyée', 'Transmise au cédant'],
  ])('%s : état réel et lien vers « Mes demandes », sans formulaire', async (status, title, label) => {
    show(request(status));
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Suivre mes demandes' }).getAttribute('href')).toBe('/espace/demandes');
    expect(screen.queryByText('Demander le dossier')).toBeNull();
  });

  it('aucune demande sur cette annonce : le formulaire', async () => {
    show(request('declined', 'autre'));
    expect(await screen.findByText('Demander le dossier')).toBeTruthy();
  });

  it('état inconnu (panne) : « indisponible », pas un formulaire à remplir pour rien', async () => {
    show({ status: 503, body: { code: 'UNAVAILABLE', message: 'x' } });
    expect(await screen.findByTestId('unavailable')).toBeTruthy();
    expect(screen.queryByText('Demander le dossier')).toBeNull();
  });
});
