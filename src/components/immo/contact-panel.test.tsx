// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ContactPanel } from './contact-panel';

const ID = '33333333-3333-4333-8333-333333333333';
const PATH = `/api/immo/listings/${ID}/contact`;
const panel = (contactMode: 'wisal' | 'direct') => <ContactPanel listingId={ID} slug="local-rabat" title="Local à Rabat" contactMode={contactMode} />;
const type = (name: string, value: string) => fireEvent.change(screen.getByLabelText(new RegExp(`^${name}`)), { target: { value } });

beforeEach(setupScreen);

describe('Demande sur une annonce, sans compte (A14-6)', () => {
  it('envoie exactement les champs attendus par l’API et confirme avec l’adresse saisie', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 }, [`POST ${PATH}`]: { status: 201, body: { id: 'x' } } });
    renderScreen(panel('wisal'));
    await screen.findByLabelText(/^Nom complet/);
    type('Nom complet', 'Test Wisal');
    type('Téléphone', '06 12 34 56 78');
    type('Email', 'visiteur@exemple.test');
    type('Message', 'Bonjour, je souhaite visiter ce local.');
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }));
    expect(await screen.findByText('Demande envoyée')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('visiteur@exemple.test');
    // Règle de l'API (contactSchema, objet strict) : partnerConsent faux tant que la case n'est pas cochée, piège à robots absent
    expect(api.of('POST', PATH).map((c) => c.body)).toEqual([
      { name: 'Test Wisal', phone: '06 12 34 56 78', email: 'visiteur@exemple.test', message: 'Bonjour, je souhaite visiter ce local.', partnerConsent: false, source: { landingPage: '/' } },
    ]);
  });

  it('refus de l’API : l’erreur est placée sous le champ et rien n’est confirmé', async () => {
    fakeApi({
      'GET /api/auth/me': { status: 401 },
      'POST /api/auth/refresh': { status: 401 },
      [`POST ${PATH}`]: { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Certains champs sont incorrects.', details: [{ path: ['phone'], message: 'Numéro marocain invalide.' }] } },
    });
    renderScreen(panel('wisal'));
    await screen.findByLabelText(/^Nom complet/);
    type('Nom complet', 'Test Wisal');
    type('Téléphone', '12');
    type('Email', 'visiteur@exemple.test');
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }));
    expect(await screen.findByText('Numéro marocain invalide.')).toBeTruthy();
    expect(screen.queryByText('Demande envoyée')).toBeNull();
  });
});

describe('Contact direct (A01-12) : la confirmation dit qui a reçu la demande', () => {
  it.each(['connecté', 'visiteur'])('%s', async (who) => {
    fakeApi({ 'GET /api/auth/me': who === 'connecté' ? { body: ME } : { status: 401 }, 'POST /api/auth/refresh': { status: 401 }, [`POST ${PATH}`]: { status: 201, body: { id: 'x' } } });
    renderScreen(panel('direct'));
    await screen.findByRole('button', { name: 'Envoyer ma demande' });
    if (who === 'visiteur') {
      type('Nom complet', 'Test Wisal');
      type('Téléphone', '06 12 34 56 78');
      type('Email', 'visiteur@exemple.test');
    }
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }));
    const status = await waitFor(() => screen.getByRole('status'));
    expect(status.textContent).toContain('L’équipe Wisal a reçu votre demande');
    expect(status.textContent).not.toContain('L’annonceur a reçu');
  });
});
