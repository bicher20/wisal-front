// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { RequestPanel } from './request-panel';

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
